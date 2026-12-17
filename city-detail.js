// 616 NYC | Street and roof details for the measured neighbourhoods.
// Coordinates in metres. Each edge gets a local frame, +X along, +Z out.
(() => {
  'use strict';
  const { T, C, rng, cv, tex, shared, toPts, area, Batch } = K;
  const { sin, cos, hypot, PI, min, max, floor } = Math;
  const V = (...v) => new T.Vector3(...v);
  const clamp = (x, a, b) => min(b,max(a,x));
  const pick = (a,r) => a[floor(r()*a.length)];
  const white = '#ffffff', iron = '#303637', silver = '#a5aaaa', slate = '#495259';
  const xy = (f,u,d=0) => [f.x+f.nz*u+f.nx*d, f.z-f.nx*u+f.nz*d];
  const angle = f => Math.atan2(f.nx,f.nz);
  const seed = (x,z) => rng(Math.imul(Math.round(x*10),73856093)^Math.imul(Math.round(z*10),19349663));

  // All batches are local to their parent so folding / cloning a block
  // carries its shops, cornices and rooftop equipment with it.
  function workshop(parent, title) {
    const groups = new Map(), shapes = new Map(), finishes = {
      paint: K.std(white,.79), metal: K.std(white,.42,.46),
      glass: K.std(white,.2,.35), lamp: new T.MeshBasicMaterial(),
      foliage: K.std(white,.96,0,{vertexColors:true})
    };
    function shape(name) {
      if (!shapes.has(name)) {
        let g;
        if (name==='box') g=new T.BoxGeometry();
        else if(name==='stripe') g=new T.PlaneGeometry().rotateX(-PI/2);
        else if(name==='curb') {
          // The sidewalk and road cover the back, ends and underside.
          g=new T.BoxGeometry();
          g.setIndex(Array.from(g.index.array.slice(12,18)).concat(Array.from(g.index.array.slice(24,30))));
          g.clearGroups();
        }
        else if(name==='cap') g=new T.ConeGeometry(1,1,14);
        else if(name==='tank') g=new T.CylinderGeometry(1,1,1,14);
        else if(name==='pipe') g=new T.CylinderGeometry(1,1,1,8);
        else if(name==='branch') g=new T.CylinderGeometry(.47,1,1,5,1,true);
        else {
          g=new T.IcosahedronGeometry(1,name==='spray'?1:0);
          const p=g.attributes.position, colors=[];
          for(let i=0;i<p.count;i++){
            const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
            const k=1+.13*sin(14*x+17*y+4*z);
            p.setXYZ(i,x*k,y*k,z*k);
            const c=.85+.27*y+.09*sin(12*x+z);
            colors.push(c,c,c*.94);
          }
          g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
        }
        shapes.set(name,g);
      }
      return shapes.get(name);
    }
    const M=new T.Matrix4(), e=new T.Euler(), q=new T.Quaternion(), up=V(0,1,0);
    let shadow=true;
    function stamp(kind,finish,color) {
      const key=kind+finish+shadow;
      if(!groups.has(key))groups.set(key,{kind,finish,shadow,list:[]});
      groups.get(key).list.push([M.clone(),C(color)]);
    }
    function part(col,x,y,z,w,h,d,ry=0,finish='paint',kind='box',rx=0,rz=0) {
      M.makeRotationFromEuler(e.set(rx,ry,rz,'YXZ')).scale(V(w,h,d)).setPosition(x,y,z);
      stamp(kind,finish,col);
    }
    function rod(col,a,b,r,kind='branch',finish='paint') {
      const pos=V(...a), end=V(...b), dir=end.clone().sub(pos), len=dir.length();
      if(!len)return;
      M.compose(pos.lerp(end,.5),q.setFromUnitVectors(up,dir.normalize()),V(r,len,r));
      stamp(kind,finish,col);
    }
    function local(f) {
      const ry=angle(f);
      return (col,u,y,d,w,h,b,finish,kind,rx,rz) => {
        const [x,z]=xy(f,u,d);
        part(col,x,y,z,w,h,b,ry,finish,kind,rx,rz);
      };
    }
    function finish() {
      for(const {kind,finish,shadow,list} of groups.values()) {
        const mesh=new T.InstancedMesh(shape(kind),finishes[finish],list.length);
        list.forEach(([mat,col],i)=>{ mesh.setMatrixAt(i,mat);mesh.setColorAt(i,col); });
        mesh.name='NYC '+title+' '+kind;
        mesh.castShadow=shadow && finish!=='lamp';
        mesh.receiveShadow=finish!=='lamp';
        parent.add(mesh);
      }
    }
    return {part,rod,local,finish,near:b=>{shadow=b;}};
  }

  // Scan only edges intersecting the query's 8 m horizontal strip. Roadbed
  // polygons are mostly holes (whole city blocks) in a single street mesh.
  function mask(polygons) {
    const rows=new Map();
    for(const polygon of polygons||[]) for(const flat of polygon){
      const ring=toPts(flat);
      ring.forEach(([x,z],i)=>{
        const [a,b]=ring[(i+1)%ring.length];
        if(z===b)return;
        const edge=[x,z,b,(a-x)/(b-z)];
        for(let j=floor(min(z,b)/8);j<=floor(max(z,b)/8);j++){
          if(!rows.has(j))rows.set(j,[]);
          rows.get(j).push(edge);
        }
      });
    }
    return (x,z)=>{
      const row=rows.get(floor(z/8)); if(!row)return false;
      let inside=false;
      for(let i=0;i<row.length;i++) {
        const a=row[i];
        if((z>a[1])!==(z>a[2]) && x<a[0]+(z-a[1])*a[3])inside=!inside;
      }
      return inside;
    };
  }
  const surveys=new WeakMap();
  function survey(D) {
    if(!surveys.has(D)) surveys.set(D,{
      road:mask(D.road), walk:mask(D.walk), park:mask(D.parks), built:mask(D.b?.map(b=>b.slice(2)))
    });
    return surveys.get(D);
  }

  // A soft strip on the pavement, densest directly under the wall.
  function contacts(parent) {
    const batch=new Batch();
    function edge(f,y,width) {
      const p=(u,d)=>{const [x,z]=xy(f,u,d);return [x,y,z];};
      batch.quad(p(0,0),p(0,width),p(f.len,width),p(f.len,0),[0,1,0],[[0,0],[0,1],[1,1],[1,0]]);
    }
    function finish() {
      if(!batch.i.length)return;
      if(!shade)shade=shared(tex(cv(16,64,g=>{
        const grad=g.createLinearGradient(0,64,0,0);
        grad.addColorStop(0,'rgba(15,12,10,.76)');grad.addColorStop(.22,'rgba(15,12,10,.33)');
        grad.addColorStop(1,'rgba(15,12,10,0)');g.fillStyle=grad;g.fillRect(0,0,16,64);
      })));
      shade.wrapT=T.ClampToEdgeWrapping;
      const m=batch.mesh(new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4}),false);
      m.name='NYC contact';parent.add(m);
    }
    return {edge,finish};
  }
  let shade, lettering;
  const signs = [
    ['DELI  •  GROCERY','#295543'],['SHOE REPAIR','#792f25'],['CLEANERS','#204869'],['CITY PHARMACY','#1d554e'],
    ['PIZZA  &  PASTA','#983328'],['BARBER SHOP','#342e2d'],['WINE & SPIRITS','#682633'],['COFFEE  HOUSE','#463428'],
    ['NEWS  &  TOBACCO','#203647'],['FINE FOODS','#25432f'],['BOOKS','#483732'],['BAKERY','#805637'],
    ['HARDWARE','#8b3a26'],['FLORIST','#345143'],['TAILOR','#2e3741'],['LUNCHEONETTE','#834f28']
  ];
  function signSheet() {
    if(!lettering) lettering=shared(tex(cv(512,1024,g=>{
      signs.forEach(([name,col],i)=>{
        const y=i*64;
        g.fillStyle=col;g.fillRect(0,y,512,64);
        g.fillStyle='#f5e3bd';g.textAlign='center';g.textBaseline='middle';
        g.font='bold 41px '+(i%3?'Georgia':'Arial');
        g.fillText(name,256,y+34,465);
        g.fillRect(9,y+5,494,1.5);g.fillRect(9,y+57,494,1.5);
      });
    })));
    return lettering;
  }

  function shop(A,labels,f,start,w,h,index,r,lit,store) {
    const B=A.local(f), u=start+w/2, col=store?signs[index][1]:pick([iron,'#635443','#575c58'],r);
    const y=.16, top=h-.09, head=top-.63, door=u+(r()<.5?-1:1)*w*.24;
    B(col,u,(y+top)/2,.055,w,top-y,.12);
    B('#293b45',u,(head+y)/2,.137,w-.36,head-y-.16,.065,'glass');
    B(col,u,.39,.2,w-.2,.43,.22);
    B(col,u,head-.4,.19,w,.07,.12);
    B(col,u,top,.22,w+.04,.18,.48,'metal');
    const n=max(2,Math.round(w/1.6));
    for(let i=0;i<=n;i++){
      const v=start+.1+(w-.2)*i/n;
      B(col,v,(head+y)/2,.21,i===0||i===n?.2:.06,head-y,.17);
    }
    B(iron,door,1.34,.31,1.15,2.36,.15);
    B('#47606b',door,1.49,.398,.94,1.83,.04,'glass');
    B('#cdb58a',door+.36,1.13,.46,.037,.46,.05,'metal');
    B('#bbb1a0',door,.207,.42,1.24,.095,.38);
    if(!store){
      B('#303b3e',u,head,.5,w*.68,.14,1.16,'metal');
      return;
    }
    const pt=(v,y)=>{const [x,z]=xy(f,v,.25);return [x,y,z];};
    const v=1-(index+1)/16;
    labels.quad(pt(start,head),pt(start+w,head),pt(start+w,top),pt(start,top),[f.nx,0,f.nz],
      [[0,v+.002],[1,v+.002],[1,v+.061],[0,v+.061]]);
    if(head>2.9 && r()<.61) {
      const striped=r()<.42;
      B(col,u,head-.22,.69,w-.25,.075,1.04,'paint','box',.35);
      B(col,u,head-.49,1.17,w-.25,.19,.08);
      if(striped) for(let j=0;j<9;j++){
        const v=u+(j-4)*(w-.25)/9;
        B('#e9dabe',v,head-.18,.705,(w-.25)/20,.009,1.04,'paint','box',.35);
        B('#e9dabe',v,head-.49,1.214,(w-.25)/20,.19,.01);
      }
    }
    const light=lit>.6;
    for(let j=0;j<3;j++){
      const v=start+w*(.2+.3*j);
      if(Math.abs(v-door)<.75)continue;
      B(light?'#ffd099':'#a39a86',v,head-.2,.18,.64,.07,.04,light?'lamp':'paint');
      B(pick(['#b28d5f','#6c473f','#b5b59c'],r),v,.86,.19,.53,.47,.045);
    }
  }


  // Reject sloping, tiny and concave support patches unless the entire
  // equipment footprint fits. Prefer a broad main roof to a lift overrun.
  function roofSeat({roofs,lot,rings},scale) {
    const candidates=[];
    if(roofs) for(const p of roofs) {
      const ring=[],y=p[2]*scale/10;
      for(let i=0;i<p.length;i+=3) {
        if(Math.abs(p[i+2]-p[2])>1){ring.length=0;break;}
        ring.push([p[i]/10,p[i+1]/10]);
      }
      if(ring.length>2 && y>6)candidates.push({ring,y});
    }
    else if(rings.length===1)candidates.push({ring:lot.ring,y:lot.h});
    let best;
    for(const {ring,y} of candidates) {
      if(Math.abs(area(ring))<16)continue;
      let left=Infinity,right=-Infinity,front=Infinity,back=-Infinity;
      for(const [x,z] of ring){
        left=min(left,x);right=max(right,x);front=min(front,z);back=max(back,z);
      }
      // Also try off-centre seats for L-shaped roofs and light courts.
      for(const u of [.5,.23,.77])for(const v of [.5,.23,.77]){
        const x=left+(right-left)*u,z=front+(back-front)*v;
        let inside=false, rad=Infinity;
        ring.forEach(([a,b],i)=>{
          const [c,d]=ring[(i+1)%ring.length],dx=c-a,dz=d-b;
          if((b>z)!==(d>z) && x<a+dx*(z-b)/dz)inside=!inside;
          const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1),0,1);
          rad=min(rad,hypot(x-a-t*dx,z-b-t*dz));
        });
        if(inside && rad>1.75 && (!best || rad>best.rad))best={x,z,y,rad};
      }
    }
    return best;
  }
  function rooftop(A,b,year,hk) {
    const r=seed(b.lot.x,b.lot.z), seat=roofSeat(b,hk);
    if(!seat)return;
    const {x,z,y,rad}=seat, {st}=b.lot;
    const face=b.skin.faces.reduce((a,f)=>a.len>f.len?a:f,{len:0,nx:0,nz:1});
    const B=A.local({...face,x,z});
    const tank=y>=19 && y<106 && rad>2.38 && !K.facade(st).s.cw && r()<.43;
    // Service rooms, planted trays, glazed monitors and scuttles occupy
    // different roofs. Keep each assembly within the measured clear radius.
    const choice=r();
    if(!tank && year>=2000 && rad>=4.2 && choice<.115){
      for(const d of [-1.45,1.45]){
        B('#787968',0,y+.105,d,5.7,.21,2.24);
        B('#536639',0,y+.235,d,5.47,.09,2.02);
        for(let i=-2;i<=2;i++)B(pick(['#77904c','#668347','#916b47','#88934e'],r),
          i*1.03,y+.34,d+.34*(i%2),.94,.13+r()*.22,1.29);
      }
    } else if(!tank && choice<.32 && rad>2.42) {
      const finish=K.facade(st).s.brick?'#805247':'#8f8c82';
      B(finish,0,y+1.28,0,3.36,2.56,2.75);
      B(iron,0,y+2.61,0,3.54,.15,2.94);
      B('#505b60',-.58,y+1.07,1.4,1.08,2.14,.08,'metal');
      B(silver,-.21,y+1,1.46,.055,.22,.06,'metal');
      for(let i=0;i<4;i++)B(iron,.86,y+1.45+i*.1,1.39,.6,.053,.09);
    } else if(!tank && choice<.53) {
      B(slate,0,y+.17,0,2.54,.34,1.91,'metal');
      for(const k of [-1,1]){
        B('#7091a0',0,y+.54,k*.46,2.4,.07,1.03,'glass','box',k*.4);
        for(let i=-2;i<=2;i++)B(iron,i*.6,y+.59,k*.46,.045,.067,1.06,'metal','box',k*.4);
      }
      B(silver,0,y+.785,0,2.53,.068,.071,'metal');
    } else if(tank) {
      const wood=pick(['#76543a','#886d56','#6b5544','#a08868'],r);
      for(const i of [-1,1]) {
        for(const j of [-1,1])B(iron,i*1.24,y+1.18,j*1.24,.18,2.36,.18,'metal');
        B(iron,0,y+2.33,i*1.24,3.7,.26,.2,'metal');
        B(iron,0,y+1.2,i*1.24,.09,3.25,.09,'metal','box',0,i*.84);
      }
      B(wood,0,y+4.48,0,1.99,4.08,1.99,'paint','tank');
      B(slate,0,y+7.14,0,2.23,1.34,2.23,'metal','cap');
      for(const h of [2.6,2.98,3.47,4.14,5.03,6.18])B(iron,0,y+h,0,2.03,.055,2.03,'metal','tank');
      if(b.dist<165){
        for(const i of [-1,1])B(silver,i*.24,y+3.5,2.1,.04,7,.04,'metal');
        for(let i=1;i<21;i++)B(silver,0,y+i*.33,2.1,.5,.035,.04,'metal');
      }
    } else if(year>=1960) {
      const zinc=pick(['#888885','#a3a49b','#676e73'],r);
      for(let i=0;i<(rad>6?2:1);i++){
        const u=i*3.75;
        B(iron,u,y+.11,0,2.8,.22,1.85);
        B(zinc,u,y+.73,0,2.65,1.06,1.7,'metal');
        for(const j of [-1,1]){
          B(iron,u+j*.63,y+1.285,0,.48,.065,.48,'metal','pipe');
          B(slate,u+j*.63,y+1.33,0,.17,.075,.17,'metal','pipe');
        }
        if(b.dist<150)for(let j=0;j<5;j++)B(iron,u,y+.4+j*.14,.86,2.12,.065,.035);
      }
      if(rad>3.9)B(zinc,0,y+.38,-2.06,.94,.66,2.9,'metal');
      if(rad>3.8){
        B(iron,-2.55,y+.13,.05,1.32,.26,1.77);
        B(silver,-2.55,y+.31,.05,1.39,.12,1.85,'metal');
        B(iron,-2.55,y+.41,.75,.36,.08,.07);
      }
    } else {
      B('#814c37',0,y+1,0,1.4,2,.9);B('#b7a794',0,y+2,0,1.6,.19,1.1);
    }
  }

  function fireEscape(B,mid,fh,high,r) {
    const col=pick(['#313533','#523a32','#393e42'],r);
    const levels=min(6,floor((high-.8)/fh)), run=2.16;
    for(let j=1;j<=levels;j++){
      const y=fh*j+.32;
      B(col,mid,y,.69,3.68,.096,1.33,'metal');
      B(col,mid,y+.98,1.33,3.69,.057,.054,'metal');
      B(col,mid,y+.3,1.33,3.69,.04,.043,'metal');
      for(let i=-8;i<=8;i++)B(col,mid+i*.224,y+.49,1.33,.024,.98,.029,'metal');
      for(const side of [-1,1]){
        B(col,mid+side*1.79,y+.98,.69,.054,.057,1.32,'metal');
        B(col,mid+side*1.72,y-.44,.64,.072,.08,1.53,'metal','box',-.59);
        if(j<levels) B(col,mid,y+fh/2,.69+side*.31,.08,hypot(run,fh),.076,'metal','box',0,Math.atan2(run,fh));
      }
      if(j<levels) for(let i=1;i<13;i++)B(col,mid+run*(.5-i/13),y+fh*i/13,.69,.19,.046,.62,'metal');
    }
  }

  // The original Times builder drops a six-metre placeholder over the
  // lower setback. Anchor only that specific object to the surveyed high
  // roof. A replacement scene with its own ball needs no intervention.
  function fitRoofBall(S,D,trim) {
    const [x,z]=K.ll(D,40.75629,-73.98647);
    const tower=trim.find(b=>b.roofs && hypot(b.lot.x-x,b.lot.z-z)<10 && b.lot.h>90);
    if(!tower)return;
    const peak=max(...tower.roofs.map(p=>p[2]));
    const seat=roofSeat({...tower,roofs:tower.roofs.filter(p=>p[2]===peak)},1);
    if(!seat)return;
    let checked=false;
    S.up(()=>{
      if(checked)return;
      checked=true;
      const ball=S.scene.children.find(m=>m.geometry?.type==='IcosahedronGeometry' &&
        m.geometry.parameters.radius===3 && m.geometry.parameters.detail===2 &&
        hypot(m.position.x-x,m.position.z-z)<.1 && Math.abs(m.position.y-tower.lot.h-8)<.1);
      if(!ball)return;
      const {x:bx,y:by,z:bz}=seat;
      ball.name='One Times Square • crystal ball';
      ball.scale.setScalar(1.8288/3);
      ball.position.set(bx,by+4,bz);
      ball.material.color.set('#91aeb7');ball.material.emissiveIntensity=.12;
      ball.material.roughness=.31;
      const mast=K.cyl(.127,.19,7,K.std('#66717a',.45,.52),10);
      mast.position.set(bx,by+3.5,bz);
      S.add(mast,K.box(2.5,.52,2.5,K.std(slate),bx,by+.26,bz));
      const label=S.labels.find(l=>l.t==='One Times Square');
      if(label)label.p.set(bx,by+9,bz);
    });
    return tower;
  }

  // buildings and streets in steps (generators; engine.js K.steps runs a frame's share at a time, lib.js passes
  // them on). The plain functions run them through at once: same work, same order, same random draws.
  function* buildingsParts(S,D,o,parent,trim) {
    if(!trim.length)return;
    const {road,walk,built}=survey(D), A=workshop(parent,'architecture'), labels=new Batch(), ao=contacts(parent);
    const year=o.year??S.year??2025, lit=o.lit??1;
    // Budget the folding district per copy. Spend the most on the closest bays.
    const folded=S.key==='sanctum';
    const ballRoof=S.key==='times' && D.c ? fitRoofBall(S,D,trim) : null;
    const westSide=S.key==='kitchen'||S.key==='josie';
    let relief=folded?1020:5400, fronts=folded?55:210, stairs=folded?3:westSide?38:19;
    const stairBudget=stairs;
    let parapets=folded?825:2500;
    trim.sort((a,b)=>a.dist-b.dist);
    let step=0;
    for(const b of trim){
      if(!(++step&7))yield;
      const {skin,lot,dist,rand:r}=b, {faces,floor:fh,variant}=skin;
      if(!faces.length)continue;
      const {s,panes}=b.trimLook||K.facade(lot.st,variant);
      const cap=s.cw?s.frame:pick(['#c4b69f','#a49a89','#867867','#b4aca2'],r);
      const cornice=s.brick && r()<.6?pick([iron,'#43534d','#52493f'],r):cap;
      A.near(dist<145);
      if(r()<(folded && dist>115?.35:.93) && lot.h>6 && b!==ballRoof)rooftop(A,b,year,o.hk||1);
      for(const f of faces) {
        const {len,high,low,bays}=f, mid=len/2, pitch=len/bays;
        if(high-low<1 || len<2.2)continue;
        const B=A.local(f);
        const test=(fn,d)=>fn(...xy(f,mid,d));
        const exposed=low<1.5 && !test(built,1.05);
        const street=exposed && (test(walk,1.6)||test(walk,3.8)||test(road,6)||test(road,10));
        if(low<.35 && exposed){
          ao.edge(f,test(walk,.7)?.167:.009,street?1.38:.8);
          B('#4b4844',mid,.33,.04,len,.47,.14);
        }
        if(parapets>0 && high>6 && len>3 && dist<232 && (low>2 || exposed || dist<90)){
          const rise=s.cw?.25:.43;
          B(s.base,mid,high+rise*.5,-.118,len,rise,.245);
          B(cap,mid,high+rise,-.114,len+.03,.088,.337,'metal');
          parapets--;
        }
        if(high>5 && len>3 && (street || dist<85 || low>4 && dist<190)){
          // Leave a short masonry parapet above the projecting cornice.
          const top=high-(s.cw?.04:.46);
          B(cornice,mid,top-.15,.05,len+.14,.25,.26);
          if(!s.cw && (street || dist<85)) {
            B(cap,mid,top-.46,.05,len,.16,.22);
            B(cornice,mid,top-.055,.079,len+.2,.11,.32);
            if(dist<80)for(let i=0;i<bays*2;i++)B(cornice,(i+.5)*pitch/2,top-.31,.105,.15,.32,.18);
          }
        }
        const useShop=street && len>4.1 && high>fh+.4 && fh>=2.9 && fronts>0;
        if(useShop) {
          const n=min(6,max(1,Math.round(len/(s.cw?11:7.4))));
          for(let i=0;i<n;i++) {
            const retail=r()<(s.cw?.39:.76) && year>1900;
            shop(A,labels,f,i*len/n,len/n-.035,min(fh,4.35),floor(r()*signs.length),r,lit,retail);
            fronts--;
          }
        }
        if(stairs>0 && street && dist<(westSide?168:104) && (s.brick || westSide&&!s.cw) &&
           lot.y<1946 && high>11 && high<30 && len>5.6 && len<34 && r()<(westSide?.84:.34)) {
          fireEscape(B,mid,fh,high,r); stairs--;
        }
        if(!street && (dist>83 || low<1 && !exposed))continue;
        if(s.cw || s.piers) {
          for(let i=0;i<bays && relief>0;i++,relief--){
            const bottom=useShop?fh:low;
            B(s.frame,i*pitch+.047,(high+bottom)/2,.055,s.piers?.23:.09,high-bottom,.16,'metal');
          }
        }
        const limit=dist<85?min(high,54):dist<155?min(high,24):min(high,11);
        for(let j=max(useShop?1:0,Math.ceil(low/fh)); (j+1)*fh<=limit+.01 && relief>0;j++){
          if(s.cw){
            B(s.frame,mid,j*fh+.025,.05,len,.12,.15,'metal'); relief--;continue;
          }
          for(let i=0;i<bays && relief>0;i++)for(const [u,v,w,h] of panes){
            const center=(i+u+w/2)*pitch, bottom=(j+1-v-h)*fh, width=w*pitch;
            B(cap,center,bottom-.04,.088,width+.27,.13,.27);
            relief--;
            if(dist<103){
              B(cap,center,bottom+h*fh+.07,.05,width+.24,.15,.19);
              if(dist<63){
                for(const k of [-1,1])B(s.frame,center+k*(width+.082)*.5,bottom+h*fh/2,.038,.088,h*fh,.115);
                if(year>1960 && r()<.081){
                  B('#afa99e',center,bottom+.15,.26,.72,.34,.53,'metal');
                  for(let l=0;l<3;l++)B(slate,center,bottom+.06+l*.08,.53,.58,.033,.02);
                }
              }
            }
          }
        }
      }
    }
    if(labels.i.length){
      const map=signSheet(),mesh=labels.mesh(K.std(white,.66,0,{map,emissive:white,emissiveMap:map,emissiveIntensity:lit*.45}),false);
      mesh.name='NYC shop signs';parent.add(mesh);
    }
    parent.userData.streetEscapes=stairBudget-stairs;
    yield;
    ao.finish(); A.finish();
  }
  function buildings(...a){const it=buildingsParts(...a);while(!it.next().done);}


  // Orient every boundary toward pavement, including the holes in roadbed
  // polygons. Join almost straight surveyed segments before matching curbs.
  function curbs(D) {
    const edges=[];
    for(const poly of D.road||[])poly.forEach((flat,hole)=>{
      const ring=toPts(flat);
      if((area(ring)<0)!==!!hole)ring.reverse();
      let prev;
      for(let i=0;i<ring.length;i++){
        let [x,z]=ring[i];
        const [a,b]=ring[(i+1)%ring.length];
        let len=hypot(a-x,b-z);
        if(len<.1)continue;
        // Shared-city tiles cut the roadbed where they meet: not a kerb line.
        if(D.seam?.(x,z,a,b)){prev=null;continue;}
        if(prev && (prev.nz*(a-x)-prev.nx*(b-z))/len>.9992 &&
          Math.abs(prev.nx*(a-prev.x)+prev.nz*(b-prev.z))<.38){
          x=prev.x;z=prev.z;len=hypot(a-x,b-z);edges.pop();
        }
        prev={x,z,len,nx:(z-b)/len,nz:(a-x)/len};
        edges.push(prev);
      }
    });
    return edges.filter(f=>{
      const t=clamp(f.z*f.nx-f.x*f.nz,0,f.len);
      return hypot(...xy(f,t))<365;
    });
  }

  function lanePaint(A,edges,survey,year,signals) {
    const {road,walk}=survey, chalk='#dedcd0';
    const crossings=[];
    for(let i=0;i<edges.length;i++){
      const f=edges[i];
      if(f.len<13)continue;
      const B=A.local(f);
      for(let j=i+1;j<edges.length;j++){
        const g=edges[j];
        if(g.len<13 || f.nx*g.nx+f.nz*g.nz>-.997)continue;
        const dx=g.x-f.x,dz=g.z-f.z;
        const end=dx*f.nz-dz*f.nx, start=end+g.len*(f.nx*g.nx+f.nz*g.nz);
        const lo=max(0,start),hi=min(f.len,end);
        if(hi-lo<12)continue;
        const slope=(g.nx*f.nz-g.nz*f.nx)/(f.nx*g.nx+f.nz*g.nz);
        const width=u=>dx*f.nx+dz*f.nz+(end-u)*slope;
        const mid=(lo+hi)/2, w=width(mid);
        if(w<6 || w>29 || hypot(...xy(f,mid,w/2))>345)continue;
        const paved=(u,d)=>road(...xy(f,u,d));
        if(!paved(mid,.65)||!paved(mid,w-.65)||!paved(mid,w/2)||
           paved(mid,-.85)||paved(mid,w+.85))continue;
        if(!walk(...xy(f,mid,-1)) && !walk(...xy(f,mid,w+1)))continue;
        // Never bridge a median, traffic island or another block.
        let clear=true;
        for(let d=1;d<w;d+=1)if(!paved(mid,d))clear=false;
        if(!clear)continue;
        const lanes=clamp(Math.round((w-4)/3.3),1,6);
        if(year>=1965)for(let k=1;k<lanes;k++)for(let u=lo+9;u<hi-8;u+=10.5){
          const d=2+(width(u)-4)*k/lanes;
          if(paved(u,d)&&paved(u-1.6,d)&&paved(u+1.6,d))
            B('#bab9b0',u,.062,d,3.05,.008,.116,'paint','stripe');
        }
        if(hi-lo>32 && hypot(...xy(f,mid))<210){
          const d=min(w*.5,3.2);
          B('#252729',mid,.065,d,.37,.025,.37,'metal','pipe');
          B('#555451',mid,.081,d,.31,.013,.31,'metal','pipe');
          for(let t=-2;t<=2;t++)B(iron,mid,.09,d+t*.092,.42,.008,.026);
        }
        if(hi-lo<19)continue;
        for(const side of [-1,1]){
          const edge=side===-1?lo:hi, u=edge-side*2.15, v=width(u);
          const [x,z]=xy(f,u,v/2);
          if(v<6 || v>29 || hypot(x,z)>292 || crossings.some(([a,b])=>hypot(a-x,b-z)<6))continue;
          // A straight continuation with no widening is just a survey seam.
          const beyond=edge+side*6;
          if(!paved(beyond,v*.5) || !(paved(beyond,-1.6)||paved(beyond,v+1.6)))continue;
          if(!walk(...xy(f,u,-1))||!walk(...xy(f,u,v+1)))continue;
          let safe=true;
          for(let d=.55;d<v-.42;d+=.53)if(!paved(u-1.54,d)||!paved(u+1.54,d))safe=false;
          if(!safe)continue;
          crossings.push([x,z]);
          if(year>=1975) {
            const n=floor(v/1.16);
            for(let k=0;k<n;k++)B(chalk,u,.068,(k+.5)*v/n,3.06,.009,.56,'paint','stripe');
            B(chalk,u-side*3.18,.067,v*.5,.37,.008,v-.6,'paint','stripe');
          } else for(const k of [-1,1]) B(chalk,u+1.5*k,.071,v*.5,.16,.008,v-.5,'paint','stripe');
          const pos=xy(f,u,-.74);
          if(year>=1960 && hypot(...pos)<252 && !signals.some(s=>hypot(s.x-pos[0],s.z-pos[1])<6))
            signals.push({...f,x:pos[0],z:pos[1],side});
        }
      }
    }
    return crossings.length;
  }

  function signal(A,f) {
    const B=A.local(f), dir=f.side;
    B(silver,0,3.39,0,.105,6.5,.105,'metal','pipe');
    B(iron,0,.43,0,.18,.55,.18,'metal','pipe');
    B(silver,0,6.5,2.31,.115,.12,4.8,'metal');
    B(silver,0,5.98,1.65,.074,.084,3.44,'metal','box',-.3);
    const amber='#dc9624';
    B(amber,0,5.79,4.46,.32,1.32,.49,'metal');
    B(iron,-dir*.17,5.79,4.46,.025,1.17,.395);
    const red=Math.abs(f.nx)>.7;
    for(let i=-1;i<=1;i++){
      const y=5.79+i*.375, on=red?i===1:i===-1;
      B(on?(red?'#ff3920':'#42f3ac'):'#252421',-dir*.198,y,4.46,.14,.052,.14,on?'lamp':'glass','pipe',0,PI/2);
      B(iron,-dir*.29,y+.16,4.46,.22,.04,.31);
    }
    B(amber,0,2.63,.32,.53,.56,.32);
    B(iron,0,2.63,.49,.47,.5,.04);
    B('#ff8e40',0,2.62,.52,.13,.2,.02,'lamp');
    for(let i=0;i<4;i++)B('#ff8e40',-.06+i*.037,2.74,.52,.024,.11,.02,'lamp');
    B('#1b5843',0,3.71,0,1.32,.27,.055);
    B('#e2e5d5',0,3.71,.034,.84,.038,.015);
  }

  // Two clipped halves of one soft footprint. Different elevations keep
  // the light on pavement either side of the curb without new point lights.
  function lightPools(parent) {
    const batch=new Batch();
    function add(f){
      for(const pavement of [true,false]){
        const y=pavement?.179:.078, lo=pavement?-3.8:.72, hi=pavement?.72:7.8;
        const point=(u,d)=>{const [x,z]=xy(f,u,d);return [x,y,z];};
        const t0=(lo+3.8)/11.6,t1=(hi+3.8)/11.6;
        batch.quad(point(-7,lo),point(-7,hi),point(7,hi),point(7,lo),[0,1,0],
          [[0,t0],[0,t1],[1,t1],[1,t0]]);
      }
    }
    function finish(){
      if(!batch.i.length)return;
      const mesh=batch.mesh(new T.MeshBasicMaterial({color:'#ffbb73',map:K.glowTex,
        transparent:true,opacity:.315,depthWrite:false,blending:T.AdditiveBlending,
        polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4}),false);
      mesh.name='NYC lamplight';parent.add(mesh);
    }
    return {add,finish};
  }

  function lamp(A,f,night,old) {
    const B=A.local(f), pole=old?iron:'#81878a', h=old?5.85:8.8;
    B(pole,0,h/2+.16,0,.087,h,.087,'metal','pipe');
    B(pole,0,.55,0,.15,.8,.15,'metal','pipe');
    B(pole,0,.22,0,.235,.15,.235,'metal','pipe');
    B(pole,0,h+.46,1.04,.105,.13,2.32,'metal','box',-.31);
    B(pole,0,h+.81,2.47,.1,.11,.87,'metal');
    if(!old) B(pole,0,h-.17,.97,.064,.07,2.7,'metal','box',-.71);
    B(pole,0,h+.72,2.93,.49,.22,old?.46:1.03,'metal');
    B(night?'#ffdf9f':'#dadcd5',0,h+.564,2.93,.41,old?.4:.115,old?.41:.8,night?'lamp':'glass');
  }

  function hydrant(A,f) {
    const B=A.local(f);
    for(const [y,r,h,col] of [[.25,.21,.16,iron],[.6,.153,.67,iron],[.9,.2,.086,iron],[.99,.17,.13,silver],[1.09,.12,.084,silver],[1.17,.047,.08,iron]])
      B(col,0,y,0,r,h,r,'metal','pipe');
    B(iron,0,.69,0,.095,.54,.095,'metal','pipe',0,PI/2);
    B(silver,0,.65,.17,.103,.21,.103,'metal','pipe',PI/2);
    B(iron,0,.65,.29,.048,.053,.048,'metal','pipe',PI/2);
  }


  // Genus-specific crown spread, vertical reach, foliage, bark and habit.
  const species = {
    platanus:[1.13,1,'#586f45','#a99b7d',6],
    gleditsia:[1.15,.81,'#7a8c50','#57483a',5],
    pyrus:[.69,1.12,'#45633c','#554842',5],
    quercus:[1.19,.92,'#405938','#493f36',7],
    acer:[.96,1,'#61784a','#655547',6],
    ginkgo:[.69,1.17,'#899451','#655d53',5],
    ulmus:[1.12,1.03,'#556e40','#544437',6],
    zelkova:[1.1,.92,'#516944','#665644',5],
    tilia:[.94,1.09,'#556c41','#4c4237',5],
    prunus:[.94,.76,'#697648','#4c3f3a',5],
    pinus:[.67,1.34,'#345941','#755643',5],
    picea:[.59,1.4,'#315748','#6b5343',5],
    unknown:[.91,.97,'#546d44','#584b40',5]
  };
  function tree(A,p,season) {
    const {x,z,dbh,genus,dist,ground}=p, r=seed(x,z), close=dist<110, near=dist<251;
    const [w,h,summer,bark,n]=species[genus]||species.unknown;
    const evergreen=genus==='pinus'||genus==='picea'||genus==='ilex';
    const bare=season==='winter' && !evergreen;
    const col=season==='fall' && !evergreen ?
      (genus==='ginkgo'?'#d6b633':pick(['#b39540','#a56132','#7b8539','#a84529'],r)):summer;
    const radius=dbh*.0127, span=clamp(.88+Math.pow(dbh,.75)*.36,1.22,6.45)*w;
    const trunk=ground+clamp(1.82+dbh*.092,1.97,5.35);
    const height=clamp(1.04+dbh*.262,1.53,10.46)*h*(.91+.18*r());
    A.near(dist<150);
    // At breast height the straight bole has the survey diameter.
    A.part(bark,x,(ground+trunk)/2,z,radius,trunk-ground,radius,0,'paint',near?'pipe':'branch');
    if(!near){
      if(!bare)A.part(col,x,trunk+height*.68,z,span,height*.93,span*.92,r()*6,'foliage','leaf');
      else for(let i=0;i<3;i++){
        const a=i*2.09;
        A.rod(bark,[x,trunk,z],[x+cos(a)*span*.72,trunk+height,z+sin(a)*span*.72],radius*.62);
      }
      return;
    }
    const rot=r()*6.28, sparse=genus==='gleditsia';
    const tip=[x,trunk+height*1.2,z];
    A.rod(bark,[x,trunk-.14,z],tip,radius*.79);
    const leaf=(a,b,c,size,v)=>{
      const k=.76+r()*.47;
      A.part(C(col).multiplyScalar(k),a,b,c,span*size,height*v,span*size*.9,r()*6.28,'foliage',close&&size>.32?'spray':'leaf',r()*.4-.2);
    };
    if(!bare)leaf(...tip,sparse?.38:.54,.51);
    for(let i=0;i<n;i++){
      const a=rot+i*6.283/n+r()*.46, reach=(.48+r()*.27)*span;
      const base=[x,trunk+height*.25*i/n,z];
      const mid=[x+cos(a)*reach*.56,trunk+height*(.23+r()*.31),z+sin(a)*reach*.56];
      const end=[x+cos(a)*reach,trunk+height*(.58+r()*.48),z+sin(a)*reach];
      if(close || bare){
        A.rod(bark,base,mid,radius*.59);
        A.rod(bark,mid,end,radius*.33);
      } else A.rod(bark,base,end,radius*.5);
      if(!bare)leaf(...end,sparse?.36:.49,.47+r()*.13);
      if(close || bare)for(const j of [-1,1]){
        const fork=[end[0]+span*.34*cos(a+j),end[1]+height*(.09+r()*.41),end[2]+span*.34*sin(a+j)];
        A.rod(bark,end,fork,radius*.16);
        if(bare){
          for(const k of [-1,1])A.rod(bark,fork,[fork[0]+cos(a+k)*span*.23,fork[1]+height*.31,fork[2]+sin(a+k)*span*.23],radius*.064);
        }else leaf(...fork,.22+r()*.09,.22+r()*.13);
      }
    }
  }

  function planting(A,D,edges,s,year,season,keep) {
    const trees=[],points=D.tr||[];
    for(let i=0;i<points.length;i+=4){
      const x=points[i]/10,z=points[i+1]/10,dist=hypot(x,z),dbh=clamp(points[i+2]||5,1,72);
      if(dist>635 || !keep(x,z) || s.built(x,z) || s.road(x,z))continue;
      if(year<1960 && (dbh<16 || seed(x,z)()>.25))continue;
      const walk=s.walk(x,z);
      const genus=D.trg?.[points[i+3]]?.toLowerCase()||'unknown';
      trees.push({x,z,dist,dbh,genus,walk,ground:walk?.16:s.park(x,z)?.045:0});
    }
    trees.sort((a,b)=>a.dist-b.dist);
    for(const p of trees) {
      tree(A,p,season);
      if(!p.walk || p.dist>250)continue;
      const {x,z}=p;
      let best=null,d=3;
      for(const f of edges){
        const u=(x-f.x)*f.nz-(z-f.z)*f.nx;
        if(u<0 || u>f.len)continue;
        const depth=(f.x-x)*f.nx+(f.z-z)*f.nz;
        if(depth>.25 && depth<d){best=f;d=depth;}
      }
      if(!best)continue;
      const frame={...best,x,z},B=A.local(frame);
      const width=min(1.43,d*1.81),len=p.dist<117?2.76:2.26;
      B('#493c2b',0,.177,0,len,.027,width);
      for(const side of [-1,1]){
        B(iron,0,.204,side*width/2,len,.068,.061);
        B(iron,side*len/2,.204,0,.061,.068,width);
        if(p.dist<148){
          // Three-sided tree guard, open to the curb.
          if(side===-1){
            B(iron,0,.54,-width*.48,len,.048,.045);
            B(iron,0,.33,-width*.48,len,.033,.036);
            for(let i=-3;i<=3;i++)B(iron,len*i/8,.36,-width*.48,.023,.36,.023);
          }
          if(p.dist<85)for(let i=-1;i<=1;i++)
            B(iron,side*len/2,.36,i*width*.232,.026,.37,.026);
          B(iron,side*len/2,.53,0,.035,.042,width);
          for(const k of [-1,1])B(iron,side*len/2,.368,k*width*.48,.045,.39,.045);
          if(season!=='winter')B('#596630',side*len*.32,.27,0,.35,.19,width*.4,'foliage','leaf');
        }
      }
    }
    return trees;
  }

  function* streetsParts(S,D,o,parts) {
    if(!D.tr?.length && !D.road?.length)return;
    const parent=new T.Group();parent.name='NYC street details';
    const s=survey(D),edges=curbs(D),year=o.year??S.year??2025;
    const A=workshop(parent,'streets'),signals=[];
    const season=o.season||S.season||(S.key==='rockefeller'?'winter':S.key==='bridge'?'fall':'summer');
    const night=(S.sunLight?.intensity??2)<1, pools=lightPools(parent);
    // Leave an apron for hand-modelled foreground sets. A builder may
    // supply explicit exclusion circles with S.streetCut or streets({cut}).
    const cut=o.cut||S.streetCut||[[0,0,S.key==='rebirth'?100:S.key==='expo'?245:9]];
    const keep=(x,z)=>!cut.some(([a,b,r])=>(a-x)**2+(b-z)**2<r*r);
    yield;
    const trees=planting(A,D,edges,s,year,season,keep);
    yield;
    A.near(false);
    const crossings=lanePaint(A,edges,s,year,signals);
    yield;
    const occupied=trees.filter(p=>p.dist<265);
    function free(x,z,r) {
      return keep(x,z) && s.walk(x,z) && !s.built(x,z) &&
        !occupied.some(p=>hypot(x-p.x,z-p.z)<r);
    }
    for(const f of signals)if(free(f.x,f.z,1.55)){
      A.near(hypot(f.x,f.z)<152);signal(A,f);occupied.push(f);
    }
    let step=0;
    for(const f of edges){
      if(!(++step&63))yield;
      const B=A.local(f),r=seed(f.x,f.z);
      A.near(false);
      for(let u=0;u<f.len;u+=5) {
        const len=min(5,f.len-u), t=u+len/2;
        if(hypot(...xy(f,t))>340 || !s.walk(...xy(f,t,-.54)) || !s.road(...xy(f,t,.45)))continue;
        B('#a8a69e',t,.111,-.057,len+.015,.148,.19,'paint','curb');
        B('#393938',t,.065,.09,len,.015,.105,'paint','stripe');
      }
      if(f.len<16)continue;
      for(let u=7+r()*9;u<f.len-3;u+=26+r()*8) {
        const [x,z]=xy(f,u,-.72);
        if(hypot(x,z)>252 || !free(x,z,2.2))continue;
        A.near(hypot(x,z)<142);
        const pt={...f,x,z};
        lamp(A,pt,night,year<1960);occupied.push(pt);
        if(night)pools.add(pt);
      }
      for(let u=4+r()*11;u<f.len-2;u+=63+r()*22){
        const [x,z]=xy(f,u,-.61);
        if(hypot(x,z)>239 || !free(x,z,1.65))continue;
        A.near(hypot(x,z)<138);
        hydrant(A,{...f,x,z}); occupied.push({x,z});
        B(iron,u+1,.071,.33,.93,.029,.52);
        for(let i=-4;i<=4;i++)B(slate,u+1+i*.094,.092,.33,.048,.023,.49);
      }
    }
    yield;
    pools.finish();A.finish();S.add(parent);
    parts.detail=parent;
    parent.userData={trees:trees.length,crossings,season};
  }
  function streets(...a){const it=streetsParts(...a);while(!it.next().done);}

  K.detail={buildings,streets,buildingsParts,streetsParts};
})();
