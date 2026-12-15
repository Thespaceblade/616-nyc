// Articulated diorama figures. Facing +Z, with the origin on the ground between the feet.
window.CH = (() => {
  const {T, std, cv, tex, rng} = K, pi=Math.PI, sides=[-1,1];
  const kinds=[
    'spiderman','spiderman-homecoming','spiderman-homemade','spiderman-ffh','spiderman-iron',
    'spiderman-integrated','spiderman-raimi','spiderman-tasm',
    'cap','cap-ww2','ironman','ironman-mk50','thor','thor-street','loki','loki-muzzled','loki-suit',
    'blackwidow','hulk','abomination','hawkeye','hawkeye-2021','katebishop','strange','wong',
    'docock','falcon','daredevil','bullseye','kingpin','sentry','void','shadow-burn','civilian'
  ];
  const materials=new Map(), geometries=new Map();
  function material(color,metal=0){
    if(typeof color!=='string') return color;
    const key=color+metal;
    if(!materials.has(key)) materials.set(key,std(color,.68-metal*.54,metal));
    return materials.get(key);
  }
  function shared(key,fn){
    if(!geometries.has(key)) geometries.set(key,fn());
    return geometries.get(key);
  }
  const black='#161922', white='#eee9dc', red='#b51c30', blue='#20468b', navy='#182c49',
    brown='#513227', gold=material('#e2aa48',.62), steel=material('#acbdc9',.55),
    gun=material('#3d454e',.5), lacquer=material('#c21c28',.53), light=K.emis('#b8faff',2.7);
  function mesh(g,geo,m,x=0,y=0,z=0){
    const o=new T.Mesh(geo,material(m));o.position.set(x,y,z);
    o.castShadow=o.receiveShadow=true;g.add(o);return o;
  }
  function ball(g,m,x,y,z,w,h,d){
    // Spend the triangles on silhouettes, not knuckles, clasps and rivets.
    const r=Math.max(w,h,d),n=r<.05?8:r<.115?10:r<.149?12:16;
    const o=mesh(g,shared('ball'+n,()=>new T.SphereGeometry(1,n,n*.75|0)),m,x,y,z);
    o.scale.set(w,h,d);return o;
  }
  function box(g,m,x,y,z,w,h,d,angle=0){
    const o=mesh(g,shared('box',()=>new T.BoxGeometry()),m,x,y,z);
    o.scale.set(w,h,d);o.rotation.z=angle;return o;
  }
  const vec=p=>new T.Vector3(...p);
  function bone(g,m,a,b,r,end=r){
    const v=vec(b).sub(vec(a)), ratio=end/r;
    const n=r<.03?6:r<.07?8:12;
    const o=mesh(g,shared('shaft'+n+'/'+ratio,()=>new T.CylinderGeometry(ratio,1,1,n)),m);
    o.position.copy(vec(a)).addScaledVector(v,.5);o.scale.set(r,v.length(),r);
    o.quaternion.setFromUnitVectors(vec([0,1,0]),v.normalize());return o;
  }
  function tube(g,m,r,points){
    return mesh(g,new T.TubeGeometry(K.curve(points),Math.min(18,points.length*3),r,r<.01?4:6),m);
  }
  function plate(g,m,pts,d=.012){
    const sh=new T.Shape(pts.map(p=>new T.Vector2(...p)));
    return mesh(g,new T.ExtrudeGeometry(sh,{depth:d,bevelSegments:1,bevelSize:.003,bevelThickness:.003}),m);
  }
  // A closed shell between rows of [height, left, right]. Both the outer
  // surface and its return edge follow the same cross-section.
  function shellPanel(parent,m,rows,surface,depth,s=1){
    const vertices=[],faces=[],uv=[],cols=8,n=rows.length*(cols+1);
    function quad(a,b,c,d){faces.push(a,b,c,a,c,d);}
    for(let side=0;side<2;side++)rows.forEach(([y,l,r],j)=>{
      for(let i=0;i<=cols;i++){
        const u=i/cols,x=l+(r-l)*u,k=vertices.length/3;
        vertices.push(x*s,y,surface(x,y,u,j)-depth*side);uv.push(u,j/(rows.length-1));
        if(i&&j){
          const a=k-cols-2,b=k-cols-1;
          if(side)quad(a,k-1,k,b);else quad(a,b,k,k-1);
        }
        if(side)continue;
        if(i&&!j)quad(k-1,k-1+n,k+n,k);
        if(i&&j===rows.length-1)quad(k-1,k,k+n,k-1+n);
        if(j&&i===0)quad(k-cols-1,k,k+n,k-cols-1+n);
        if(j&&i===cols)quad(k-cols-1,k-cols-1+n,k+n,k);
      }
    });
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(s*depth<0?faces.reverse():faces);geo.computeVertexNormals();
    return mesh(parent,geo,m);
  }
  // A neutral head built in horizontal sections. The cheek and brow project
  // beyond the eye socket while the chin narrows below the jaw hinge.
  function face(head,skin,monster,brute,masked){
    const jaw=monster?.104:.087;
    const rows=[[-.16,.043,.098],[-.136,jaw,.116],[-.092,jaw+.012,.133],
      [-.055,.105,.132],[-.023,.119,.136],[.003,.113,brute?.093:.116],
      [.032,.12,monster?.15:.136],[.081,.112,.119],[.119,.087,.086]];
    const contour=masked?rows.slice(0,4):rows;
    shellPanel(head,skin,contour.map(([y,w])=>[y,-w,w]),
      (x,y,u,i)=>contour[i][2]-(.052+Math.max(0,y)*.14)*Math.pow(Math.abs(u*2-1),2.4),.086);
    const shadow=brute?'#383927':monster?'#29301c':'#704834';
    if(!masked){
      for(const s of sides){
        ball(head,skin,s*.116,-.014,-.003,.021,.041,.023);
        ball(head,shadow,s*.053,.001,brute?.102:.12,.033,brute?.014:.006,.008).rotation.z=s*.1;
        ball(head,skin,s*.052,.029,.123,.06,monster?.024:.013,monster?.028:.017).rotation.z=s*.16;
      }
    }
    shellPanel(head,skin,[[-.067,-.017,.017],[-.054,-.023,.023],[-.04,-.016,.016],
      [masked?-.022:.024,-.012,.012]],(x,y,u,j)=>[.14,.158,.164,.14][j]-40*x*x,.029);
    ball(head,shadow,0,-.096,.133,.038,.003,.003);
  }
  function helmet(head,shell,mk50){
    // Each section has a different centre depth and cheek bevel. Recess
    // the luminous slits between the brow and the faceted cheekbones.
    const rows=[[-.14,.046,.115],[-.119,.061,.136],[-.095,.069,.138],
      [-.076,.074,.149],[-.041,.096,.161],[-.018,.111,.158],
      [.002,.113,.146],[.021,.111,.163],[.056,.105,.157],[.101,.084,.128]];
    const cheek=(x,z)=>z-2.02*x*x-.76*Math.max(0,Math.abs(x)-.049);
    shellPanel(head,gold,rows.map(([y,w])=>[y,-w,w]),(x,y,u,j)=>cheek(x,rows[j][2]),.036);
    shellPanel(head,shell,[[.057,-.036,.036],[.101,-.062,.062],[.135,-.068,.068],[.153,-.045,.045]],
      (x,y,u,j)=>[.161,.134,.098,.038][j]-3.5*x*x,.028);
    shellPanel(head,gun,[[-.098,-.063,.063],[-.087,-.045,.045]],x=>cheek(x,.149),.015);
    shellPanel(head,gold,[[-.134,-.041,.041],[-.114,-.058,.058],[-.099,-.045,.045]],
      (x,y,u,j)=>cheek(x,[.125,.145,.144][j]),.017);
    for(const s of sides){
      ball(head,gun,s*.12,-.006,.003,.023,.055,.056);
      ball(head,shell,s*.135,-.006,.003,.013,.044,.045);
      for(const [m,h,z] of [[gun,.016,.164],[light,mk50?.006:.008,.168]]){
        const eye=shellPanel(head,m,[[-h,.019,.065],[-h*.38,.012,.088],[h,.011,.096]],
          x=>cheek(x,z),.012,s);
        eye.rotation.z=s*.133;
      }
      shellPanel(head,shell,[[-.143,.033,.058],[-.116,.055,.086],[-.057,.076,.109],
        [-.019,.104,.125],[.051,.103,.122],[.104,.076,.093]],
        (x,y,u,j)=>[.115,.13,.132,.095,.09,.087][j]-.051*u,.054,s);
      tube(head,gun,.004,[[s*.089,-.026,.11],[s*.056,-.061,.144],[s*.06,-.091,.134]]);
      tube(head,shell,.018,[[s*.122,.017,.005],[s*.116,-.053,.037],
        [s*.077,-.117,.066],[s*.046,-.142,.092]]);
    }
  }
  function lens(head,s,scale,rim,glass){
    const outline=[[-.047,.041,.063],[-.036,.026,.082],[-.007,.012,.099],
      [.008,.018,.104],[.033,.062,.11],[.061,.105,.112]];
    for(const [m,k,offset] of rim?[[rim,1,.009],[glass,.74,.017]]:[[glass,1,.014]]){
      const rows=outline.map(([y,a,b])=>[y*k*scale+.008,
        Math.max(.006,.058+(a-.058)*k*scale),.058+(b-.058)*k*scale]);
      shellPanel(head,m,rows,(x,y)=>.136*Math.sqrt(Math.max(.06,1-(x/.133)**2-(y/.16)**2))+offset,.013,s);
    }
  }
  function group(g,x,y,z){
    const o=new T.Group();o.position.set(x,y,z);g.add(o);return o;
  }
  // Repeating textile relief. Keep the height field linear even when the dye is sRGB.
  function finish(color,type='knit'){
    const key=type+color;
    if(materials.has(key))return materials.get(key);
    const mail=type==='mail',nano=type==='nano',hide=type==='leather';
    const bump=shared('weave-'+type,()=>tex(cv(128,128,c=>{
      const random=rng(203);
      c.fillStyle='#444';c.fillRect(0,0,128,128);
      c.strokeStyle='#bbb';c.lineWidth=mail?2:1;
      if(hide){
        for(let i=0;i<1900;i++){
          c.fillStyle=random()<.5?'#777':'#aaa';c.fillRect(random()*128,random()*128,2,1);
        }
      }else for(let y=0;y<=128;y+=8)for(let x=-8;x<=128;x+=16){
        const u=x+(y%16?8:0);
        c.beginPath();
        if(mail)c.ellipse(u,y,6,4,0,0,pi*2);
        else {c.moveTo(u-8,y-3);c.lineTo(u,y+3);c.lineTo(u+8,y-3);}
        c.stroke();
      }
    }),false));
    bump.repeat.set(mail?4:7,mail?2:4);
    const m=std(color,mail?.34:hide?.43:nano?.25:.78,mail?.62:nano?.56:.035,
      {bumpMap:bump,bumpScale:mail?.008:hide?.0014:.002});
    materials.set(key,m);return m;
  }
  const hide=finish('#613b2b','leather'),onyx=finish('#15171c','leather');
  function hideSkin(brute){
    return shared(brute?'blonsky':'banner',()=>{
      const random=rng(125),bump=tex(cv(128,128,c=>{
        c.fillStyle='#777';c.fillRect(0,0,128,128);
        for(let i=0;i<1500;i++){
          c.fillStyle=random()<.5?'#555':'#aaa';
          c.fillRect(random()*128,random()*128,1+random()*2,1+random()*5);
        }
      }),false);
      return std(brute?'#777348':'#394827',.82,0,{bumpMap:bump,bumpScale:brute?.009:.004});
    });
  }
  function muscle(parent,m,a,b,r){
    const d=vec(b).sub(vec(a)),mid=vec(a).addScaledVector(d,.5);
    const o=ball(parent,m,...mid.toArray(),r,d.length()*.57,r*.9);
    o.quaternion.setFromUnitVectors(vec([0,1,0]),d.normalize());
  }
  const ivory='#c1ac76',tendon='#938452',moss='#545939';
  function buildMonster(trunk,head,skin,brute){
    const ridge=brute?tendon:'#42512d';
    for(const s of sides){
      // Trapezius and latissimus slope from the neck and shoulder into the waist.
      muscle(trunk,skin,[s*.028,.704,-.039],[s*.303,.487,-.065],brute?.11:.134);
      muscle(trunk,skin,[s*.273,.508,-.071],[s*.128,.173,-.088],.099);
      ball(trunk,skin,s*.135,.46,.139,.159,.102,.085).rotation.z=s*.126;
      muscle(trunk,ridge,[s*.027,.565,.164],[s*.236,.53,.137],.03);
      for(let j=0;j<3;j++)ball(trunk,j===1?skin:ridge,s*.064,.163+j*.078,.119,.071,.054,.047);
      if(!brute)continue;
      ball(head,moss,s*.057,-.002,.098,.044,.022,.016).rotation.z=s*.26;
      ball(head,'#221f12',s*.055,-.003,.115,.025,.008,.006);
      muscle(head,tendon,[s*.012,.026,.15],[s*.107,.053,.07],.022);
      muscle(head,tendon,[s*.101,-.026,.08],[s*.067,-.082,.117],.017);
      for(let j=0;j<4;j++){
        const h=.46-j*.059;
        tube(trunk,j%2?ivory:tendon,.014,[[s*.054,h,.218-j*.019],[s*.119,h-.053,.231-j*.027],
          [s*.206,h-.037,.166-j*.029],[s*.254,h+.029,.051]]);
      }
      for(let j=0;j<5;j++){
        const x=s*(.19+.042*j),y=.621-.016*j;
        ball(trunk,tendon,x,y,-.035,.062,.065,.059);
        bone(trunk,ivory,[x,y,-.035],[x+s*.068,y+.138-.017*j,-.145],.042,.002);
      }
    }
    if(brute){
      for(let j=0;j<10;j++){
        const y=.091+.064*j,z=-.112-.074*Math.sin(j*.33);
        ball(trunk,tendon,0,y,z,.065,.045,.071);
        bone(trunk,ivory,[0,y,z],[0,y+.093,z-.109-j*.009],.05,.004);
      }
    }else{
      for(let j=-3;j<=3;j++)ball(head,'#1d2117',j*.029,.119,.054,.042,.054,.062);
    }
  }
  function webbing(color,silver,metal){
    const key='web'+color+silver+metal;
    if(materials.has(key))return materials.get(key);
    const draw=(c,height)=>{
      c.fillStyle=height?'#111':color;c.fillRect(0,0,512,512);
      c.strokeStyle=height?'#fff':silver?'#c1bcc1':'#100e15';c.lineWidth=silver?4:3.6;
      for(let i=0;i<512;i+=64){
        c.beginPath();c.moveTo(i,0);c.lineTo(i,512);
        for(let j=-64;j<=512;j+=64){c.moveTo(i,j);c.quadraticCurveTo(i+32,j+24,i+64,j);}
        c.stroke();
      }
    };
    const m=std('#fff',metal?.25:.54,metal?.56:silver?.19:.04,{
      map:tex(cv(512,512,c=>draw(c,false))),bumpMap:tex(cv(512,512,c=>draw(c,true)),false),bumpScale:silver?.008:.006});
    materials.set(key,m);return m;
  }
  function star(g,x,y,z,r,m=white){
    const geo=shared('star',()=>{
      const sh=new T.Shape();
      for(let i=0;i<10;i++){
        const a=i*pi/5,d=i%2?.205:.5;
        sh[i?'lineTo':'moveTo'](d*Math.sin(a),d*Math.cos(a));
      }
      return new T.ExtrudeGeometry(sh,{depth:.024,bevelSize:.008,bevelThickness:.009,bevelSegments:1});
    });
    mesh(g,geo,m,x,y,z).scale.setScalar(r);
  }
  function section(g,m,a,b,lo,hi,r,end=r){
    const at=t=>vec(a).lerp(vec(b),t).toArray();
    return bone(g,m,at(lo),at(hi),r,end);
  }
  function spiderBadge(parent,m,y,z,size,back=false){
    const badge=group(parent,0,y,z);badge.scale.setScalar(size);
    if(back)badge.rotation.y=pi;
    ball(badge,m,0,-.013,0,.019,.038,.009);
    ball(badge,m,0,.025,0,.014,.015,.009);
    for(const s of sides)for(let i=0;i<4;i++){
      const sign=i<2?1:-1,k=i===0||i===3?1:.56;
      tube(badge,m,.007,[[0,.012-i*.004,0],[s*.05,sign*k*.04,-.005],
        [s*(.09-.024*k),sign*k*.079,-.014],[s*.084,sign*k*.104,-.021]]);
    }
  }
  function spiderWeb(head,trunk,seam,silver){
    // Radial seams start at the bridge of the nose. The concentric arcs
    // bow between spokes rather than meeting along the poles of the skull.
    const r=silver?.0027:.0021;
    const point=(a,b)=>[.128*Math.sin(b)*Math.cos(a),.16*Math.sin(b)*Math.sin(a),.137*Math.cos(b)];
    for(let j=0;j<12;j++){
      const a=j*pi/6;
      tube(head,seam,r,Array.from({length:15},(_,i)=>point(a,.046+i*.218)));
    }
    for(let j=1;j<=7;j++){
      const ring=shared('mask'+j+silver,()=>{
        const path=Array.from({length:48},(_,i)=>{
          const a=i*pi/24;
          return point(a,j*pi/8+.029*(Math.cos(12*a)-1));
        });
        return new T.TubeGeometry(K.curve(path,true),48,r,4,true);
      });
      mesh(head,ring,seam);
    }
    // Follow the red centre panel exactly, stopping at its blue/black insets.
    const rows=[[.103,.161,.38],[.166,.159,.414],[.233,.178,.398],[.296,.197,.38],
      [.361,.216,.591],[.42,.235,.81],[.482,.237,1.066],[.534,.237,1.29],
      [.577,.181,1.32],[.608,.138,1.28]];
    for(const side of sides){
      const at=([y,width,a],u,bow=0)=>{
        // Account for the steep taper above the collarbone.
        const radius=width+(y>.537?1.4:0)*bow;
        return [radius*Math.sin(a*u),y-bow,side*(radius*.70*Math.cos(a*u)+.002)];
      };
      for(const u of [-.68,0,.68])tube(trunk,seam,r,rows.map(row=>at(row,u)));
      for(const row of rows){
        const n=row[0]>.36?6:4;
        tube(trunk,seam,r,Array.from({length:n+1},(_,i)=>at(row,2*i/n-1,i%2?.008:0)));
      }
    }
  }
  function spiderLimbs(trunk){
    const limbs=[];
    for(const s of sides)for(const high of [true,false]){
      const socket=group(trunk,s*.097,high?.487:.295,-.146);
      const knee=group(socket,s*(high?.556:.749),high?.638:.184,-.334);
      const tip=group(knee,s*(high?.522:.291),high?-.253:-.705,.279);
      for(const [parent,end,r] of [[socket,knee,.053],[knee,tip,.042]]){
        const to=end.position.toArray();
        bone(parent,gun,[0,0,0],to,r*.81,r*.72);
        section(parent,gold,[0,0,0],to,.12,.89,r,r*.87);
        ball(parent,lacquer,0,0,0,r*1.29,r*1.29,r*1.29);
        ball(parent,light,s*r*1.22,0,0,.009,.021,.021);
      }
      bone(tip,gold,[0,0,0],[s*.068,-.251,.177],.039,.002);
      limbs.push({socket,knee,tip,s});
    }
    return limbs;
  }
  function flightWing(trunk,s){
    // Local Y points along the spine. The raised spars, overlapping flight
    // feathers and dark underside all rotate into flight with the torso.
    const wing=pivot(trunk,[s*.13,.49,-.195]),g=wing.bind;
    const alloy=material('#c6cfd1',.47),carbon=material('#283645',.39);
    const z=x=>-.18-.48*Math.min(1,x/1.07)+.15*Math.max(0,x-1.07);
    function panel(m,pts,offset,depth){
      const blade=plate(g,m,pts.map(([x,y])=>[s*x,y]),depth);
      const p=blade.geometry.attributes.position;
      for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+offset+z(Math.abs(p.getX(i))));
      blade.geometry.computeVertexNormals();
    }
    // Separated outer tips read as individual overlapping metal vanes.
    for(let i=0;i<9;i++){
      const u=i/8,x=1.35-u*.95,y=.86-u*.49;
      const tipX=2.27-.54*u-.87*u*u,tipY=.54-1.44*u+.36*u*u;
      const pts=[[x-.18,y-.12],[x,y],[tipX-.13,tipY+.017],[tipX,tipY],
        [tipX-.13,tipY-.115],[x-.15,y-.282]];
      panel(i%3===2?steel:alloy,pts,.009*i,.039);
      if(i%3!==1)panel(carbon,[[x,y-.069],[tipX-.258,tipY+.05],[tipX-.31,tipY-.008],[x-.034,y-.129]],.009*i-.014,.018);
    }
    panel(carbon,[[.085,.524],[1.084,.965],[1.37,.884],[1.07,.48],[.62,.193],[.15,.179]],-.06,.108);
    panel(steel,[[.49,.43],[1.073,.818],[1.626,.584],[1.103,.187],[.85,.085]],-.105,.061);
    panel(alloy,[[.09,.545],[1.066,1.014],[1.181,.904],[.695,.596],[.132,.455]],-.094,.134);
    panel(alloy,[[1.061,1.012],[1.389,.985],[2.283,.55],[1.318,.783],[1.098,.816]],-.087,.106);
    panel(lacquer,[[.198,.408],[1.015,.777],[.921,.652],[.308,.345]],-.085,.018);
    for(const [x,y,r] of [[.37,.64,.086],[1.083,.905,.106]]){
      ball(g,gun,s*x,y,z(x)-.059,r,r,.071);
      ball(g,steel,s*x,y,z(x)-.104,r*.73,r*.73,.038);
    }
    return wing.joint;
  }
  function monogram(trunk){
    // Two overlapping raised D outlines, curved to match the chest shell.
    const oxblood=material('#842638',.12);
    for(const s of sides){
      const x=s*.029-.034,y=.407-s*.014;
      const pt=(dx,dy)=>[x+dx,y+dy,.201-1.92*(x+dx)**2];
      bone(trunk,oxblood,pt(.005,0),pt(.005,.103),.009);
      tube(trunk,oxblood,.009,[pt(-.015,.103),pt(.038,.103),pt(.067,.085),pt(.067,.023),pt(.038,0),pt(-.015,0)]);
    }
  }
  // A scorched silhouette and a fine spray of ash in the same texture.
  function burn(g,R){
    if(!materials.has('burn')){
      const map=tex(cv(512,1024,c=>{
        c.strokeStyle=c.fillStyle='#07070a';c.lineCap='round';c.lineJoin='round';
        c.shadowBlur=22;c.shadowColor='#191820';
        function line(w,...p){c.lineWidth=w;c.beginPath();for(const [x,y] of p)c.lineTo(x,y);c.stroke();}
        line(110,[254,118],[254,143]);line(66,[254,145],[250,240]);
        line(159,[250,274],[249,492]);line(89,[174,258],[328,258]);
        line(61,[169,257],[121,381],[48,452]);line(56,[332,252],[416,198],[455,92]);
        line(79,[210,492],[173,690],[118,926]);line(83,[288,492],[336,691],[357,938]);
        c.shadowBlur=0;
        for(let i=0;i<3100;i++){c.globalAlpha=R()*.58;c.fillRect(256+(R()-R())*258,58+R()*912,1+R()*3,1+R()*4);}
      }));
      materials.set('burn',new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
    }
    const decal=mesh(g,new T.PlaneGeometry(1.04,2.08),materials.get('burn'),0,.009,0);
    decal.rotation.x=-pi/2;decal.castShadow=false;
  }
  function darkness(S,g,R){
    const ink=new T.MeshBasicMaterial({color:'#030306'});
    // A bundle of narrowing ribbons with independent curls and split ends.
    const curls=[];
    for(let j=0;j<27;j++){
      const s=j%2?1:-1, h=.34+R()*1.16,reach=.27+R()*.91, rise=R()*.96-.46;
      const path=K.curve([[s*.09,h,0],[s*.31,h-.09,-.13],[s*reach*.66,h+rise*.4,-.34],
        [s*reach,h+rise,-.22],[s*(reach+.09),h+rise+.11,-.11]]);
      const geo=new T.TubeGeometry(path,22,.029+R()*.034,6),p=geo.attributes.position;
      for(let i=0;i<p.count;i++){
        const t=Math.floor(i/7)/22,center=path.getPointAt(t);
        const v=new T.Vector3().fromBufferAttribute(p,i).lerp(center,t);
        p.setXYZ(i,v.x,Math.max(.01,v.y),v.z);
      }
      const curl=group(g,s*.09,h,0);
      mesh(curl,geo,ink,-s*.09,-h,0);curls.push(curl);
    }
    const fog=new T.SpriteMaterial({map:K.smokeTex,color:'#050409',transparent:true,opacity:.61,depthWrite:false});
    const clouds=Array.from({length:42},(_,i)=>{
      const o=new T.Sprite(fog),a=R()*pi*2,r=R()*(i<14?1.02:.56),k=.46+R()*.94;
      o.scale.set(k,k*.9,1);g.add(o);
      return {o,x:Math.sin(a)*r,z:Math.cos(a)*r-.16,y:i<14?.04:R()*1.73,a};
    });
    S.up?.(t=>{
      for(const {o,x,z,y,a} of clouds)o.position.set(x+.12*Math.sin(t*.65+a),y+.09*Math.sin(t*.86+a*3),z+.08*Math.cos(t+a));
      curls.forEach((o,i)=>{o.rotation.y=.18*Math.sin(t+i);o.rotation.z=.114*Math.cos(t*1.17+i);});
    });
    for(const {o,x,y,z} of clouds)o.position.set(x,y,z);
  }
  // Model both sections in bind space. Moving a pivot carries its costume,
  // without scaling the armor or stretching a painted sleeve.
  function pivot(parent,p){
    const joint=group(parent,...p);
    const bind=group(joint,-p[0],-p[1],-p[2]);
    return {joint,bind};
  }
  function armRig(parent,a,e,w,s){
    const shoulder=vec(a),u=vec(e).sub(shoulder).normalize(),v=vec(w).sub(vec(e)).normalize();
    // Use exactly the same link lengths in bind space and when solving a reach.
    const humerus=.32,radius=.302;
    vec(a).addScaledVector(u,humerus).toArray(e);
    vec(e).addScaledVector(v,radius).toArray(w);
    // Expo discovers hands among the torso's direct groups. Keep the other
    // pivots one level deeper even when the elbow swings outside the wrist.
    const joints=group(parent,0,0,0);
    const upper=pivot(joints,a),lower=pivot(joints,e),hand=group(parent,...w);
    const dir=new T.Vector3(),bend=new T.Vector3(),axis=new T.Vector3();
    // Two rigid links. The elbow pole stays outside the rib cage as the wrist crosses it.
    function reach(x,y,z,poleX=s,poleY=-1,poleZ=-.48){
      dir.set(x,y,z).sub(shoulder);
      const d=Math.min(humerus+radius-.001,Math.max(.045,dir.length()));
      dir.normalize();
      bend.set(poleX,poleY,poleZ);
      bend.addScaledVector(dir,-bend.dot(dir)).normalize();
      const along=(d*d+humerus*humerus-radius*radius)/(2*d);
      lower.joint.position.copy(shoulder).addScaledVector(dir,along)
        .addScaledVector(bend,Math.sqrt(Math.max(0,humerus*humerus-along*along)));
      hand.position.copy(shoulder).addScaledVector(dir,d);
      upper.joint.quaternion.setFromUnitVectors(u,axis.subVectors(lower.joint.position,shoulder).normalize());
      lower.joint.quaternion.setFromUnitVectors(v,axis.subVectors(hand.position,lower.joint.position).normalize());
    }
    return {upper:upper.bind,fore:lower.bind,shoulder:upper.joint,elbow:lower.joint,hand,reach};
  }
  // A continuous contour from joint to joint. The widest part of the calf
  // and forearm sits just below the bend, then tapers towards the cuff.
  const profiles={
    thigh:[[0,.092],[.2,.106],[.38,.11],[.65,.099],[.9,.079],[1,.076]],
    calf:[[0,.073],[.16,.079],[.32,.085],[.49,.082],[.78,.059],[1,.052]],
    biceps:[[0,.088],[.25,.093],[.52,.097],[.73,.087],[1,.067]],
    forearm:[[0,.068],[.17,.081],[.33,.081],[.66,.066],[1,.047]]
  };
  function limb(parent,m,a,b,part,bulk=1){
    const geo=shared(part,()=>new T.LatheGeometry(profiles[part].map(([y,r])=>new T.Vector2(r,y)),16));
    const o=mesh(parent,geo,m,...a),dir=vec(b).sub(vec(a));
    o.scale.set(bulk,dir.length(),bulk);
    o.quaternion.setFromUnitVectors(vec([0,1,0]),dir.normalize());
    return o;
  }
  function greave(parent,m,a,b,r,turn){
    // Rotate from -Y so that the ridge stays on the front as the knee bends.
    const delta=vec(b).sub(vec(a)),length=delta.length(),mount=group(parent,...a);
    mount.quaternion.setFromUnitVectors(vec([0,-1,0]),delta.normalize());
    mount.rotateY(turn);
    const guard=shellPanel(mount,m,[[-.93,-.24,.24],[-.71,-.56,.56],[-.41,-.76,.76],
      [-.22,-.86,.86],[-.13,-.58,.58]],(x,y)=>1.18+.36*y-.53*x*x,.25);
    guard.scale.set(r,length,r);
  }
  function jet(S,leg,ankle,s){
    const plume=group(leg,ankle[0],ankle[1]-.09,ankle[2]+.049);
    bone(plume,light,[0,0,0],[0,-.34,0],.044,.002);
    const haze=K.glow({add:o=>plume.add(o)},'#73deff',.46,0,-.09,0,.72);
    S.up?.(t=>{plume.scale.y=1+.21*Math.sin(t*21+s);haze.material.opacity=.6+.15*Math.sin(t*32+s);});
  }
  // Local effects stay inside the figure. A scene can supply a moving Object3D
  // as an endpoint, a figure-local Vector3, or handle all the lines itself.
  function tether(root,hand,index,welding,target){
    const start=new T.Vector3(),end=new T.Vector3(),dir=new T.Vector3(),up=new T.Vector3(0,1,0);
    const radius=welding?.012:.007;
    const line=mesh(root,shared('tether',()=>new T.CylinderGeometry(1,1,1,8)),
      welding?light:shared('silk',()=>new T.MeshBasicMaterial({color:'#edf6ff'})));
    line.name=welding?'weld-beam':'web-'+index;line.castShadow=line.receiveShadow=false;
    const tip=group(hand,0,0,welding?.074:0);
    const flare=welding&&K.glow({add:o=>root.add(o)},'#ff9e3c',.32,0,0,0,.84);
    return ()=>{
      root.worldToLocal(tip.getWorldPosition(start));
      if(target.isObject3D)root.worldToLocal(target.getWorldPosition(end));
      else end.copy(target);
      dir.subVectors(end,start);
      const len=dir.length();
      line.visible=len>.001;
      line.position.lerpVectors(start,end,.5);
      line.scale.set(radius,Math.max(.001,len),radius);
      line.quaternion.setFromUnitVectors(up,dir.normalize());
      if(flare)flare.position.copy(end);
    };
  }
  const pulse=(t,center,width)=>Math.exp(-(((t-center)/width)**2));
  function figure(S,kind,x,z,{ry=0,y=0,scale=1,pose='stand',phase=0,carry=false,armor='',outfit='',
    externalArms=false,spiderLegs=false,targets=[]}={}){
    if(!kinds.includes(kind))throw new RangeError('Unknown figure '+kind);
    const root=new T.Group();root.name=kind;root.position.set(x,y,z);root.rotation.y=ry;S.add(root);
    const R=rng(Math.round(x*937+z*7919)+123), pick=a=>a[Math.floor(R()*a.length)];
    const is=(...names)=>names.includes(kind), monster=is('hulk','abomination'), king=is('kingpin'),
      voided=is('void'), spidey=kind.startsWith('spiderman'), iron=is('ironman','ironman-mk50'), cap=is('cap','cap-ww2'),
      archer=is('hawkeye','hawkeye-2021','katebishop'), woman=is('blackwidow','katebishop')||outfit==='mj', ww=is('cap-ww2');
    const mk50=is('ironman-mk50'),lokian=is('loki','loki-muzzled'),bound=is('loki-muzzled'),
      coatSuit=is('loki-suit','thor-street'),brute=is('abomination'),sam=is('falcon'),
      homemade=is('spiderman-homemade'),raimi=is('spiderman-raimi'),ironSpider=is('spiderman-iron'),
      integrated=is('spiderman-integrated'),tasm=is('spiderman-tasm'),ffh=is('spiderman-ffh');
    root.scale.setScalar(scale*(brute?1.62:monster?1.41:king?1.14:voided?1.23:woman?.94:1));
    if(is('shadow-burn')){burn(root,R);return root;}
    const g=group(root,0,0,0);
    g.scale.x=brute?1.09:monster?1.22:king?1.24:woman?.81:voided?.85:spidey?.825:.875;
    g.scale.z=monster?1.19:king?1.24:spidey?.86:.92;
    const skin=voided?'#020204':monster?hideSkin(brute):is('falcon')?'#774835':
      is('civilian')?pick(['#d6956e','#704634','#bf805d','#e7b990']):is('wong')?'#bd805f':'#dba27e';
    const scarlet=raimi?'#93182a':ironSpider?'#ae1723':tasm?'#ee2038':'#d51b2c';
    const web=homemade?finish('#b92132'):spidey?webbing(scarlet,raimi,ironSpider):red;
    const spiderBase=finish(ffh?'#101114':ironSpider?'#11223b':raimi?'#152855':
      homemade?'#235490':tasm?'#175cc2':integrated?'#18396c':'#164595',ironSpider?'nano':'knit');
    const ferrySuit=is('ironman')&&(armor==='xlvi'||!armor&&pose==='weld');
    const shell=ferrySuit?material('#ce2030',.36):mk50?finish('#901327','nano'):lacquer;
    const suit=spidey?web:iron?shell:lokian?finish('#0e382d','leather'):coatSuit?onyx:({
      cap:finish('#245ca8'),'cap-ww2':finish('#1a3351','leather'),hulk:skin,abomination:skin,
      thor:material('#272a31',.41),blackwidow:onyx,hawkeye:finish('#332038','leather'),
      'hawkeye-2021':finish('#161421'),katebishop:finish('#763da0'),
      strange:finish('#152e4a'),wong:finish('#622d31'),docock:finish('#354434','leather'),falcon:finish('#f2eee9'),
      daredevil:finish('#4b0f1c'),bullseye:finish('#0d0f12'),kingpin:'#f3eee2',sentry:finish('#101f3a'),void:skin,
      civilian:outfit?finish(({mj:'#282b39',student:'#747b89',casual:'#e4e0d8',tailored:'#323541',crew:'#be6e1f',uniform:'#645e48'})[outfit]||'#39353c'):pick(['#ac5237','#c59949','#58848b','#43556f','#927593','#383b40'])
    })[kind];
    const legs=is('hulk')?finish('#392745'):spidey?spiderBase:is('sentry','falcon')?navy:
      is('thor-street')?finish('#314057'):is('strange')?'#494951':is('wong')?'#382226':
      lokian||archer||is('thor','docock','civilian')?black:suit;
    const boot=monster||voided?skin:iron?shell:cap?(ww?hide:finish('#a72435','leather')):spidey?web:
      is('thor-street')?brown:is('sentry')?navy:onyx;
    const gloves=monster||voided||coatSuit||lokian||is('civilian','kingpin','strange','wong','thor','docock','sentry')?skin:boot;
    const crouch=pose==='crouch',run=pose==='run',fight=pose==='fight',fly=pose==='fly';
    const pull=pose==='web-pull',swing=pose==='swing',passenger=pose==='cling',fall=pose==='fall',
      casting=pose==='cast',weld=pose==='weld',hover=pose==='hover',punch=pose==='punch',
      throwing=pose==='throw',arching=pose==='shoot-bow',hold=pose==='hold',braced=fight||casting||punch||throwing||arching;
    const hip=crouch?.57:run?.88:braced?.851:.94;
    const trunk=group(g,0,hip,0);trunk.rotation.x=crouch?.51:run?.26:swing?-.27:passenger?-.13:braced?.095:weld?.12:0;
    if(brute)trunk.rotation.x+=.33;
    const wide=mk50?.226:monster?.302:king?.264:woman?.215:.236;
    const profile=[[.108,-.08],[king?.212:.169,.01],[king?.242:.153,.15],[wide,.43],[wide,.537],[.134,.61],[.07,.634]]
      .map(([r,y])=>new T.Vector2(r,y));
    // The torso and mask have their own raised radial pattern. Reserve the
    // tiled relief for small panels so the two web patterns never overlap.
    const fabric=spidey&&!homemade?finish(scarlet,ironSpider?'nano':'knit'):suit;
    const torso=mesh(trunk,new T.LatheGeometry(profile,24),fabric);torso.scale.z=king?.85:iron?.78:.70;
    trunk.scale.y=1.012;
    ball(trunk,legs,0,.006,0,.177,.118,.126);
    if(!monster&&!voided&&!spidey&&!iron&&!coatSuit&&!is('civilian','kingpin')){
      ball(trunk,cap?hide:is('blackwidow')?steel:is('strange','wong')?hide:black,0,.071,0,.177,.049,.128);
      box(trunk,is('loki','sentry','wong')?gold:steel,0,.072,.129,.077,.058,.019);
    }
    const hands=[],arms=[],hips=[],knees=[],feet=[];
    let volley,thrown,drape;
    const wings=[],tentacles=[];
    const waldoes=ironSpider&&spiderLegs?spiderLimbs(trunk):[];
    for(const s of sides){
      const thigh=[s*.096,0,0],knee=[s*(crouch?.3:braced?.211:monster?.17:.13),-hip*.46,crouch?.28:braced?s*.1+.11:.048],
        ankle=[s*(braced?.312:crouch?.32:monster?.22:.145),-hip+.092,braced?s*.218:crouch?s*.113-.064:0];
      if(swing||fall||passenger){
        knee.splice(0,3,s*.208,s<0?-.09:-.34,s<0?.372:.207);
        ankle.splice(0,3,s*.263,s<0?-.42:-.637,s<0?.118:-.09);
      }else if(pull||hover||weld){
        knee.splice(0,3,s*(pull?.285:.174),s<0?-.318:-.39,s<0?.23:.087);
        ankle.splice(0,3,s*(pull?.417:.196),s<0?-.64:-.775,s<0?-.024:-.07);
      }
      // Expo attaches its sole markers to the original 90 cm leg frames.
      const frame=group(g,0,hip-.04,0);
      const hipJoint=pivot(group(frame,0,.04,0),thigh),upperLeg=hipJoint.bind;
      const shin=pivot(upperLeg,knee),leg=shin.bind,foot=pivot(leg,ankle);
      foot.joint.scale.set(monster?.92:.84,1,monster?.94:.85);
      hips.push(hipJoint.joint);knees.push(shin.joint);feet.push(foot.joint);
      limb(upperLeg,legs,thigh,knee,'thigh',monster?1.14:homemade?1.065:1);
      ball(leg,monster?skin:legs,...knee,.083,.087,.084);
      limb(leg,monster?skin:legs,knee,ankle,'calf',monster?1.15:homemade?1.12:1);
      if(brute){
        const [x,y,z]=knee;
        muscle(upperLeg,tendon,[s*.121,-.067,.075],[x,y+.045,z+.057],.057);
        muscle(upperLeg,moss,[s*.167,-.04,-.008],[x+s*.041,y,z+.017],.071);
        ball(leg,tendon,x,y,z+.061,.078,.076,.055);
        bone(leg,ivory,[x,y,z+.087],[x+s*.023,y+.037,z+.178],.045,.002);
        muscle(leg,moss,[x,y-.051,z-.057],[ankle[0],ankle[1],ankle[2]-.01],.061);
      }
      if(!monster&&!homemade&&!voided&&!king&&!is('civilian','loki-suit','docock')){
        section(leg,boot,knee,ankle,ww?.11:.31,.56,.09,.086);
        section(leg,boot,knee,ankle,.56,1,.086,.061);
      }
      ball(leg,boot,...ankle,.061,.064,.066);
      if(iron){
        section(upperLeg,gold,thigh,knee,.21,mk50?.46:.71,.117,.112);
        greave(upperLeg,shell,thigh,knee,.121,s*(mk50?.12:.58));
        greave(leg,shell,knee,ankle,.103,-s*.18);
        section(upperLeg,shell,thigh,knee,.69,.83,.114,.098);
        section(upperLeg,gun,thigh,knee,.82,.96,.096,.09);
        if(weld||hover||fly)jet(S,foot.bind,ankle,s);
        section(leg,gold,knee,ankle,.22,mk50?.39:.62,.097,.093);
        section(leg,shell,knee,ankle,mk50?.39:.62,.94,.094,.075);
        ball(leg,shell,knee[0],knee[1],knee[2]+.048,.089,.105,.058);
        ball(foot.bind,light,ankle[0],ankle[1]-.093,ankle[2]+.049,.047,.006,.077);
        for(let i=0;i<(mk50?3:2);i++)section(leg,gun,knee,ankle,.63+i*.108,.647+i*.108,.097-i*.004);
      }
      if(spidey&&!homemade)section(leg,ironSpider||integrated?gold:onyx,knee,ankle,.29,.334,.092);
      if(is('sentry'))section(leg,gold,knee,ankle,.29,.41,.092);
      if(homemade){
        section(leg,spiderBase,knee,ankle,.76,.931,.081,.072);
        section(leg,web,knee,ankle,.915,1,.071);
        ball(foot.bind,white,ankle[0],ankle[1]-.075,ankle[2]+.051,.076,.017,.142);
      }
      if(cap)section(leg,boot,knee,ankle,ww?.09:.27,ww?.17:.36,.093);
      if(is('daredevil','bullseye'))ball(leg,onyx,knee[0],knee[1],knee[2]+.043,.078,.098,.06);
      ball(foot.bind,boot,ankle[0],ankle[1]-.029,ankle[2]+.052,.076,.063,.143);
      if(!monster&&!voided)ball(foot.bind,homemade?white:iron?gun:boot,ankle[0],ankle[1]-.069,ankle[2]+.049,.079,.023,.147);
      if(is('hulk')){
        section(upperLeg,legs,thigh,knee,.76,1,.115,.1);
        for(let i=0;i<13;i++){
          const u=i*2*pi/13,x=knee[0]+.089*Math.cos(u),z=knee[2]+.089*Math.sin(u);
          bone(upperLeg,legs,[x,knee[1]+.044,z],[x,knee[1]-.019-R()*.099,z],.029,.003);
        }
      }
      const a=[s*wide,.518,0],e=[s*(monster?.409:.304),.235,.04],w=[s*(monster?.425:.342),-.014,.11];
      if(fly){
        if(sam){e.splice(0,3,s*.469,.303,.025);w.splice(0,3,s*.555,.031,.112);}
        else if(iron&&s<0){e.splice(0,3,s*.374,.25,.037);w.splice(0,3,s*.49,-.023,.082);}
        else {e.splice(0,3,s*.27,.81,.04);w.splice(0,3,s*.26,1.09,.045);}
      }
      if(hover||weld){e.splice(0,3,s*.38,.248,-.03);w.splice(0,3,s*.5,-.015,.036);}
      if(voided){e[0]=s*.36;w[0]=s*.46;}
      if(bound){w.splice(0,3,s*.077,.115,.33);e.splice(0,3,s*.242,.25,.083);}
      if(hold&&(bound||s>0)){e.splice(0,3,s*.234,.237,.132);w.splice(0,3,s*.077,.295,.395);}
      if(passenger){e.splice(0,3,s*.26,.576,.24);w.splice(0,3,s*.1,.495,.48);}
      if(swing&&carry&&s<0){e.splice(0,3,-.362,.255,.103);w.splice(0,3,-.348,.217,.4);}
      const arm=armRig(trunk,a,e,w,s),{upper,fore,hand}=arm;
      arms.push(arm);hands.push(hand);
      const bulky=monster?1.34:woman?.85:spidey?.89:.96;
      ball(trunk,suit,...a,.108*bulky,.108*bulky,.121*bulky);
      const sleeve=is('thor')?finish('#929399','mail'):spidey?spiderBase:is('hawkeye')?skin:suit;
      limb(upper,sleeve,a,e,'biceps',bulky);
      if(iron){
        ball(upper,shell,...a,.127,.118,.143);
        section(upper,gun,a,e,.76,.98,.08);
        section(fore,shell,e,w,.41,.94,.091,.068);
      }
      ball(fore,sleeve,...e,.068*bulky,.071*bulky,.067*bulky);
      limb(fore,sam?navy:homemade?spiderBase:cap||iron||spidey?boot:is('thor')?gun:is('hawkeye')?skin:suit,e,w,'forearm',bulky);
      if(iron){
        section(upper,gold,a,e,.31,mk50?.48:.77,.108,.099);
        section(fore,gold,e,w,.14,.42,.09,.094);
        for(let j=0;j<(mk50?4:2);j++)section(fore,gun,e,w,.44+j*.117,.46+j*.117,.094-j*.005);
      }
      if(spidey){
        if(ffh||ironSpider)section(upper,web,a,e,.2,ffh?.73:.6,.097,.091);
        if(ironSpider)section(upper,gold,a,e,.582,.647,.095);
        section(fore,integrated||ironSpider?gold:black,e,w,.016,.066,.083);
        if(homemade){
          section(fore,web,e,w,.487,1,.091,.069);
          section(fore,onyx,e,w,.63,.84,.089);
          section(fore,steel,e,w,.697,.76,.092);
        }else if(!raimi&&!tasm){
          section(upper,ironSpider||integrated?gold:black,a,e,.39,.455,.101);
          section(fore,ironSpider?gold:black,e,w,.73,.849,.069,.064);
          const emitter=vec(e).lerp(vec(w),.8);
          ball(fore,gun,emitter.x,emitter.y,emitter.z+.055,.037,.025,.024);
        }
      }
      if(cap&&!ww){
        section(upper,white,a,e,.33,.86,.108,.095);
        section(fore,suit,e,w,0,.26,.078,.088);
      }
      if(is('daredevil','bullseye')){
        section(upper,onyx,a,e,.23,.47,.103);
        section(fore,onyx,e,w,.49,.93,.081,.059);
        if(is('daredevil')){
          section(upper,black,a,e,.69,.765,.09,.084);
          section(upperLeg,onyx,thigh,knee,.15,.245,.115);
        }
      }
      if(is('blackwidow')){
        section(fore,gun,e,w,.52,.94,.071);
        for(let i=0;i<5;i++)section(fore,steel,e,w,.55+i*.08,.578+i*.08,.073);
      }
      if(is('strange'))for(let j=0;j<4;j++)section(fore,hide,e,w,.28+j*.16,.41+j*.16,.078-j*.004);
      if(monster){
        muscle(upper,brute?tendon:skin,[a[0],a[1]-.019,.074],[e[0],e[1]+.03,e[2]+.047],.092);
        muscle(upper,brute?moss:skin,[a[0],a[1],-.077],[e[0],e[1],e[2]-.069],.083);
        muscle(fore,brute?tendon:skin,[e[0]+s*.043,e[1],e[2]+.066],[w[0],w[1],w[2]+.046],.056);
        if(brute)bone(fore,ivory,e,[e[0]+s*.133,e[1]-.084,e[2]-.172],.068,.003);
      }
      if(is('sentry'))for(const t of [.38,.85])section(fore,gold,e,w,t,t+.1,.081-.021*t);
      if(sam){
        section(upper,navy,a,e,.26,.69,.105,.098);
        section(upper,red,a,e,.64,.74,.102);
        section(fore,suit,e,w,.82,.96,.067,.059);
      }
      if(is('blackwidow','daredevil','bullseye')){
        box(trunk,onyx,s*.173,.073,.013,.055,.096,.106);
        section(upperLeg,onyx,thigh,knee,.42,.52,.115);
      }
      if(is('hawkeye')&&s<0)section(fore,onyx,e,w,.06,.9,.082,.062);
      if(bound)section(fore,steel,e,w,.73,1,.078);
      // The sleeve, cuff and trim share one taper. Never scale the joint
      // frame itself, as that would also move the wrist attachment.
      const taper=monster?1:iron?.92:.85;
      for(const o of fore.children)if(o.geometry?.type!=='SphereGeometry'){
        o.scale.x*=taper;o.scale.z*=taper;
      }
      const open=casting||iron&&(hover||weld||fly)||fall;
      const palm=group(hand,0,0,0);
      palm.scale.setScalar(monster?.91:iron?.86:.81);
      ball(palm,gloves,0,0,0,.066*bulky,.077*bulky,(open?.046:.073)*bulky);
      ball(palm,gloves,-s*.047*bulky,-.004,.04,.03*bulky,.049*bulky,.032*bulky).rotation.z=-s*.53;
      if(open)for(let i=0;i<4;i++){
        const dx=(i-1.5)*.028;
        bone(palm,gloves,[dx,.031,0],[dx*1.54,.153-.014*Math.abs(i-1),.02],.018,.012);
      }
      if(!open&&(monster||punch||swing||pull))for(let i=0;i<4;i++)
        ball(palm,gloves,(i-1.5)*.03*bulky,.013*bulky,.055*bulky,.02*bulky,.043*bulky,.026*bulky);
      if(iron&&(hover||weld&&s<0||fly))hand.rotation.x=pi/2;
      if(iron&&weld&&s>0)K.glow({add:o=>hand.add(o)},'#c1fbff',.31,0,0,.082,.79);
      if(casting){
        const color=is('wong')?'#ffaf42':'#ff8227';
        const disc=K.spell({add:o=>hand.add(o),up:f=>S.up?.(f)},0,.028,.137,.401,
          {col:color,spin:s*(is('wong')?.84:1.24)});
        const rim=mesh(disc,shared('spell-rim',()=>new T.TorusGeometry(.38,.006,6,60)),K.emis(color,2.7));
        rim.castShadow=false;
      }
    }
    if(bound)bone(trunk,gun,[-.125,hold?.278:.145,hold?.33:.284],[.125,hold?.278:.145,hold?.33:.284],.021);
    bone(trunk,spidey||iron||voided||is('bullseye','daredevil')?suit:skin,
      [0,.562,0],[0,brute?.707:.756,brute?.156:.003],monster?.116:.077,monster?.069:.06);
    if(!monster)for(const s of sides)muscle(trunk,suit,[s*.035,.622,-.015],[s*wide,.517,-.011],.055);
    const head=group(trunk,0,brute?.724:.792,brute?.171:monster?.064:.018);head.rotation.x=fly?-1.15:casting?-.36:-trunk.rotation.x*.75;
    if(sam&&fly){head.rotation.x=-1.56;head.position.z=-.064;}
    head.scale.set(monster?.61:king?.665:.765,monster?.65:.731,monster?.652:.76);
    const mask=cap||iron||spidey||is('daredevil','bullseye');
    if(mask||voided)ball(head,mask?fabric:skin,0,0,0,.127,.159,.136);
    else ball(head,skin,0,.021,-.03,.123,.139,.13);
    if(!spidey&&!iron&&!voided&&!is('bullseye'))face(head,skin,monster,brute,mask);
    if(brute)for(const s of sides)bone(head,skin,[s*.097,0,0],[s*.181,.091,-.083],.055,.001);
    if(is('bullseye')){
      for(const s of sides)ball(head,'#282b31',s*.05,.002,.126,.046,.017,.01).rotation.z=s*.19;
      for(const r of [.017,.031])
        mesh(head,shared('mark'+r,()=>new T.TorusGeometry(r,.004,5,24)),gun,0,.074,.12).rotation.x=-.49;
    }
    const hair=woman||lokian||coatSuit||is('strange','docock','hulk','hawkeye','hawkeye-2021','civilian','sentry','thor');
    if(hair){
      const color=voided?skin:is('blackwidow')?'#863824':is('sentry','thor','thor-street')?'#d0a560':outfit==='mj'?'#301c19':outfit==='casual'?'#af8049':is('civilian','hawkeye','hawkeye-2021')?brown:'#211e22';
      ball(head,color,0,.079,-.022,.137,.097,.142);
      for(const s of sides)ball(head,is('strange')?steel:color,s*.104,.021,-.041,.035,.097,.092);
      const thorHair=is('thor','thor-street');
      if(thorHair){
        for(let i=-4;i<=4;i++){
          const u=i/4,tip=-.417+.061*Math.abs(u)+.019*Math.sin(i*4);
          tube(head,i%2?'#b28851':color,.043,[[.076*u,.129,-.062],[.114*u,.068,-.119],
            [.136*u,-.085,-.137],[.17*u,-.239,-.118],[.19*u,tip,-.166]]);
        }
        for(const s of sides){
          tube(head,color,.032,[[s*.081,.13,.037],[s*.128,.043,.033],[s*.131,-.086,.035],
            [s*.17,-.196,.06],[s*.146,-.299,.112],[s*.173,-.388,.122]]);
          tube(head,'#946337',.01,[[s*.1,-.067,.056],[s*.085,-.122,.086],[s*.036,-.15,.108],[0,-.158,.104]]);
        }
      }else if(lokian||coatSuit||is('sentry','blackwidow')||outfit==='mj')for(let i=-3;i<=3;i++)
        ball(head,color,i*.037,-.073,-.096,.053,.215-Math.abs(i)*.012,.067).rotation.z=i*.086;
      if(is('katebishop')){
        ball(head,color,0,-.013,-.094,.132,.119,.091);
        tube(head,color,.047,[[0,.04,-.144],[.073,.023,-.22],[.136,-.144,-.21],[.172,-.29,-.15]]);
      }
      if(is('blackwidow'))for(const s of sides)for(let i=0;i<3;i++)
        tube(head,color,.026,[[s*.069,.131,i*.03-.044],[s*.134,.053,i*.036-.06],
          [s*.118,-.057,i*.031-.057],[s*.166,-.16,i*.041-.068],[s*.145,-.227,i*.039-.07]]);
      if(is('thor','thor-street','sentry')||lokian||is('loki-suit'))for(const s of sides){
        tube(head,color,.036,[[s*.042,.139,.012],[s*.124,.066,.041],[s*.137,-.048,.018],
          [s*.156,-.17,-.005],[s*.147,-.25,.011]]);
      }
      if(is('strange'))plate(head,color,[[-.05,-.094],[0,-.113],[.05,-.094],[.028,-.142],[0,-.163],[-.028,-.142]]).position.z=.103;
    }
    // Opaque masks and eyewear sit on top of the face.
    if(mask||is('falcon','docock'))for(const s of sides){
      if(spidey){
        if(homemade){
          if(s<0)ball(head,black,0,0,0,.134,.035,.142);
          ball(head,onyx,s*.062,.013,.122,.07,.062,.045);
          ball(head,material('#1b2633',.36),s*.063,.013,.151,.053,.048,.022);
          tube(head,steel,.004,[[s*.03,.031,.165],[s*.058,.049,.166],[s*.08,.043,.165]]);
        }else{
          lens(head,s,tasm?1.23:raimi?1.06:1.127,tasm?null:ironSpider?gold:'#08090e',raimi?steel:ironSpider?light:'#fcfffe');
        }
      }else{
        if(iron||is('bullseye'))continue;
        if(sam||is('docock'))ball(head,gun,s*.055,.005,.118,.064,.044,.023);
        if(cap)ball(head,navy,s*.052,.003,.118,.055,.031,.022).rotation.z=s*.17;
        ball(head,sam||is('daredevil')?red:is('docock')?black:skin,s*.052,0,.133,.043,.021,.014).rotation.z=s*.17;
      }
    }
    if(cap||sam){
      for(let i=-3;i<=3;i++){
        const x=i*.044;
        shellPanel(trunk,i%2?white:red,[[.11,x-.022,x+.022],[.21,x-.022,x+.022],
          [.305-Math.abs(i)*.006,x-.022,x+.022]],(x,y)=>.107+.156*y-2.48*x*x,.018);
      }
      star(trunk,0,.467,.166,.201,sam?blue:white);
      for(const s of sides){
        if(cap){
          tube(trunk,ww?hide:navy,.019,[[s*.148,.542,-.126],[s*.124,.36,-.136],[s*.05,.178,-.118]]);
          if(!ww)tube(trunk,white,.013,[[s*.094,.56,.148],[s*.164,.571,.098],[s*.209,.564,.066]]);
          box(head,white,s*.017,.082,ww?.159:.124,.013,.055,.012,s*.43);
          box(trunk,ww?hide:white,s*.17,.521,.111,.126,.033,.028,s*.37);
          if(!ww)for(let j=0;j<3;j++)box(head,white,s*.122,.052-j*.012,-.009,.012,.009,.082-j*.013).rotation.x=.4;
          if(ww){
            if(s===1)ball(head,navy,0,.08,0,.156,.111,.159);
            box(trunk,hide,s*.122,.366,.142,.046,.536,.045,-s*.214);
            box(trunk,steel,s*.114,.318,.169,.052,.045,.014);
          }
          for(let i=0;i<(ww?3:2);i++){
            box(trunk,hide,s*(.087+i*.042),.065,.116-i*.033,.054,.085,.046);
            ball(trunk,gun,s*(.087+i*.042),.075,.142-i*.033,.007,.007,.005);
          }
        }else{
          tube(head,white,.021,[[s*.105,-.103,.067],[s*.124,.011,-.007],[s*.089,.1,-.09],[0,.119,-.096]]);
          shellPanel(trunk,navy,[[.271,.113,.14],[.326,.025,.168],[.497,.193,.207]],
            x=>.174-1.94*x*x,.029,s);
          box(trunk,red,s*.124,.352,.159,.198,.022,.015,s*.66);
          box(head,white,s*.11,-.044,.069,.027,.145,.033,s*.28);
        }
      }
      if(cap)box(head,white,0,.076,ww?.16:.126,.039,.011,.013);
      const shield=sam&&fly?group(trunk,0,.324,-.293):group(hands[1],.073,.073,.121);
      shield.rotation.y=sam&&fly?pi:.38;
      if(throwing)thrown=shield;
      [lacquer,steel,lacquer,material('#183d83',.4)].forEach((m,i)=>{
        const rings=shared('disc'+i,()=>{
          const end=.345-i*.061,start=i===3?0:end-.061;
          const arc=Array.from({length:6},(_,j)=>{
            const r=start+(end-start)*j/5;
            return new T.Vector2(r,.081-.65*r*r);
          });
          const back=arc.slice().reverse().map(p=>new T.Vector2(p.x,p.y-.024));
          return new T.LatheGeometry([...arc,...back,arc[0]].reverse(),56);
        });
        mesh(shield,rings,m).rotation.x=pi/2;
      });
      star(shield,0,0,.081,.303);
    }
    if(iron){
      helmet(head,shell,mk50);
      ball(trunk,gun,0,.579,0,.162,.061,.14);
      // Expo treats outlying groups directly under the torso as hand markers.
      const shoulders=!mk50&&!ferrySuit?group(trunk,0,.592,-.046):null;
      for(const s of sides){
        const count=mk50?5:3;
        for(let i=0;i<count;i++){
          const h=.22/count,y=.108+i*h;
          shellPanel(trunk,shell,[[y,.004,.094],[y+h*.45,.004,.132],[y+h,.002,.129]],
            (x,y)=>.117+y*.197-x*x*2,.039,s);
        }
        ball(trunk,shell,s*.096,.442,-.129,.124,.15,.072).rotation.z=-s*.28;
        tube(trunk,gun,.018,[[s*.018,.324,-.16],[s*.117,.426,-.2],[s*.193,.535,-.16]]);
        if(!mk50){
          const flap=plate(trunk,shell,[[0,0],[s*.129,.031],[s*.145,.248],[s*.024,.177]],.023);
          flap.position.set(s*.045,.359,-.164);flap.rotation.x=fly?-1:weld||hover?-.69:-.31;
          if(shoulders){
            // Closed shoulder cowling in the bulkier Mark VII silhouette.
            const pod=group(shoulders,s*.207,0,0);
            pod.rotation.set(-.18,0,-s*.21);
            box(pod,gun,0,0,0,.147,.075,.208);
            shellPanel(pod,shell,[[-.029,-.082,.082],[.034,-.079,.079],[.061,-.058,.058]],
              x=>.123-1.8*x*x,.235);
            box(pod,gold,0,.012,.123,.106,.009,.009);
          }
        }
        shellPanel(trunk,shell,[[.331,.043,.082],[.38,.027,.172],[.459,.036,wide],
          [.53,.022,wide],[.562,.047,.196],[.59,.102,.171]],
          (x,y)=>.204-2.3*x*x-1.9*(y-.47)**2,.046,s);
        tube(trunk,mk50?gold:gun,.012,[[s*.064,.396,.19],[s*.161,.458,.151],[s*.215,.534,.102]]);
        tube(trunk,gold,.018,[[s*.101,.16,.123],[s*.144,.27,.122],[s*.166,.368,.099]]);
        if(mk50){
          for(const d of [0,.014]){
            tube(trunk,d?gun:gold,.005,[[s*.066,.509+d,.197],[s*.123,.542+d,.162],
              [s*.179,.537+d,.133],[s*.226,.554+d,.113]]);
            tube(trunk,d?gun:gold,.004,[[s*.045,.358+d,.182],[s*.082,.335+d,.162],
              [s*.118,.288+d,.142],[s*.169,.217+d,.04]]);
          }
          tube(trunk,gold,.006,[[s*.035,.559,-.148],[s*.136,.508,-.192],[s*.193,.396,-.158]]);
        }
        if(ferrySuit){
          tube(trunk,steel,.014,[[s*.055,.535,.199],[s*.144,.563,.149],[s*.195,.552,.107]]);
          ball(trunk,light,s*.153,.478,.157,.013,.013,.009);
          ball(trunk,light,s*.113,.274,.148,.009,.013,.009);
          ball(trunk,light,s*.117,.469,-.199,.015,.015,.009);
        }
      }
      if(mk50){
        for(const [r,m,z] of [[1,gun,.182],[.84,light,.199]]){
          const reactor=plate(trunk,m,[[-.08,.044],[-.057,.062],[.057,.062],[.08,.044],[.019,-.064],[-.019,-.064]]);
          reactor.position.set(0,.45,z);reactor.scale.setScalar(r);
        }
      }else{
        ball(trunk,steel,0,.45,.193,.082,.082,.024);
        ball(trunk,light,0,.45,.211,.064,.064,.016);
      }
      for(const h of hands){
        ball(h,gun,0,0,.05,.049,.049,.018);
        ball(h,light,0,0,.065,.035,.035,.011);
      }
    }
    if(monster)buildMonster(trunk,head,skin,brute);
    if(lokian||coatSuit||is('thor','strange','wong','docock')){
      const coat=coatSuit||is('wong','docock'),length=coat?1.04:1.39;
      const cloth=new T.PlaneGeometry(1,1,28,16),p=cloth.attributes.position;
      const billow=p.clone();
      for(let i=0;i<p.count;i++){
        const u=p.getX(i),v=.5-p.getY(i);
        const sweep=is('strange')?.29*v*v:0;
        const x=u*(.48+v*(coat?.18:.59))+sweep;
        const y=.585-v*length*(crouch?.69:run||braced?.91:1)+.055*Math.sin(u*9)*v;
        const z=-.105-v*(run||fly?.71:.267)+.044*Math.cos(u*34+v*2)+u*u*.26-sweep*.48;
        const breeze=v*v*(coat?.043:.145);
        p.setXYZ(i,x,y,z);
        billow.setXYZ(i,x+breeze*.55,y+breeze*(.48+.33*Math.sin(13*u)),z-breeze*(1+.45*Math.cos(12*u)));
      }
      cloth.morphAttributes.position=[billow];
      cloth.computeVertexNormals();
      const cape=material(is('strange','thor')?'#971427':lokian?'#0b4937':suit).clone();
      cape.side=T.DoubleSide;drape=mesh(trunk,cloth,cape);
      for(const s of sides){
        if(coat||lokian||is('strange'))shellPanel(trunk,suit,
          [[is('docock')?-.52:-.304,.072,.238],[-.164,.051,.211],[.104,.043,.171]],
          (x,y)=>.164-2.15*x*x-.088*y,.023,s);
        if(is('strange')){
          plate(trunk,cape,[[s*.056,.554],[s*.217,.834],[s*.25,.743],[s*.205,.493],[s*.118,.481]],.05).position.z=-.016;
          tube(trunk,cape,.044,[[s*.18,.665,0],[s*.202,.586,.073],[s*.114,.538,.148]]);
          ball(trunk,gold,s*.113,.535,.184,.038,.029,.013);
        }
        if(is('thor')){
          tube(trunk,cape,.048,[[s*.16,.53,-.124],[s*.19,.622,-.05],[s*.176,.595,.069],[s*.143,.53,.13]]);
          for(let i=0;i<3;i++){
            const x=s*(.095+i*.024),y=.219+i*.149;
            ball(trunk,gun,x,y,.119,.069,.069,.033);
            ball(trunk,steel,x,y,.145,.056,.056,.019);
          }
        }
        if(lokian){
          if(!bound){
            if(s===1)ball(head,gold,0,.104,0,.139,.085,.145);
            tube(head,gold,.027,[[s*.063,.098,.112],[s*.132,.22,.21],[s*.127,.362,.098],[s*.093,.405,-.048]]);
            bone(head,gold,[s*.093,.405,-.048],[s*.06,.437,-.139],.027,.001);
            box(head,gold,s*.108,.04,.092,.036,.18,.032,s*.19);
          }
          shellPanel(trunk,onyx,[[.093,.026,.17],[.35,.068,.194],[.558,.112,.205],[.59,.123,.15]],
            (x,y)=>.133+.087*y-1.89*x*x,.032,s);
          shellPanel(trunk,gold,[[.15,.025,.045],[.412,.089,.134],[.538,.13,.205],[.575,.141,.164]],
            (x,y)=>.15+.092*y-1.89*x*x,.024,s);
          if(!bound){
            for(let i=0;i<3;i++){
              const y=.29+i*.074;
              shellPanel(trunk,gold,[[y,.014,.036],[y+.044,.009,.111+i*.009],
                [y+.087,.07,.132+i*.012],[y+.107,.104,.12+i*.012]],
                x=>.171+i*.015-1.78*x*x,.029,s);
            }
            tube(trunk,gold,.015,[[s*.008,.532,.18],[s*.069,.546,.177],
              [s*.121,.588,.128],[s*.176,.593,.082]]);
          }
          ball(trunk,gold,s*.234,.58,0,.122,.047,.14);
        }
        if(coatSuit||is('docock')){
          const lining=is('thor-street')?'#64686b':black;
          if(s===1)shellPanel(trunk,lining,[[.099,-.072,.072],[.36,-.101,.101],[.58,-.116,.116]],
            (x,y)=>.134+.073*y-1.83*x*x,.026);
          shellPanel(trunk,is('docock')?'#506049':'#292c32',
            [[.173,0,.018],[.427,.058,.16],[.473,.072,.136],[.497,.078,.195],[.604,.093,.108]],
            (x,y)=>.152+.076*y-1.78*x*x,.032,s);
        }
      }
      if(bound){
        ball(head,gun,0,-.078,.106,.112,.067,.049);
        for(let i=-3;i<=3;i++)box(head,steel,i*.024,-.074,.154-i*i*.0017,.01,.081,.012);
        for(const s of sides)bone(head,steel,[s*.086,-.071,.123],[s*.119,.048,.029],.012);
      }
      if(is('thor')){
        const hammer=group(hands[0],-.04,0,.047);
        if(throwing)thrown=hammer;
        hammer.rotation.z=.29;
        bone(hammer,hide,[0,-.132,0],[0,.326,0],.024);
        for(let i=0;i<9;i++)section(hammer,steel,[0,-.12,0],[0,.29,0],i/10,i/10+.022,.025);
        plate(hammer,steel,[[-.154,.279],[-.129,.254],[.129,.254],[.154,.279],[.154,.401],[.129,.426],[-.129,.426],[-.154,.401]],.155).position.z=-.078;
        for(const s of sides)box(hammer,gun,s*.12,.34,0,.012,.17,.164);
      }else if(is('thor-street')){
        const umbrella=group(hands[0],0,0,0);
        umbrella.scale.y=.94;
        tube(umbrella,hide,.015,[[0,0,0],[0,.12,0],[-.054,.164,0],[-.095,.107,0]]);
        bone(umbrella,black,[0,0,0],[-.06,-.84,0],.011);
        bone(umbrella,'#262936',[0,-.079,0],[-.057,-.766,0],.082,.014);
        section(umbrella,onyx,[0,-.079,0],[-.057,-.766,0],.27,.32,.068);
      }
      if(is('strange','wong')){
        const mystic=is('strange');
        for(const s of sides){
          shellPanel(trunk,mystic?'#254b66':'#442728',
            [[.109,-.059,.035],[.376,.038,.132],[.572,.096,.181]],
            (x,y)=>.136+.094*y-1.55*x*x,.034,s);
          tube(trunk,mystic?'#456179':'#a25c3d',.009,[[s*-.036,.13,.155],[s*.05,.374,.176],[s*.114,.568,.176]]);
        }
        for(let i=0;i<3;i++)box(trunk,mystic?hide:'#b87a47',0,.092+i*.037,.154,.35,.036,.028,i%2?.062:-.072);
        if(mystic){
          for(const s of sides)bone(trunk,gold,[s*.112,.536,.191],[0,.412,.201],.005);
          ball(trunk,gold,0,.413,.188,.066,.049,.021);
          ball(trunk,'#50aa68',0,.413,.209,.024,.024,.014);
        }else box(trunk,'#995c3c',.079,-.038,.169,.093,.311,.027,-.15);
      }
    }
    if(is('sentry')){
      for(const s of sides){
        tube(trunk,gold,.016,[[s*.055,.56,.124],[s*.154,.52,.137],[s*.239,.558,.097]]);
        box(trunk,gold,s*.085,.102,.118,.176,.046,.033,s*.16);
      }
      ball(trunk,gold,0,.102,.142,.048,.048,.014);
      if(fly){
        const halo=new T.Sprite(new T.SpriteMaterial({map:K.glowTex,color:'#ffbc47',blending:T.AdditiveBlending,transparent:true,opacity:.68,depthWrite:false}));
        halo.scale.set(3.3,3.3,1);halo.position.y=.98;g.add(halo);
      }
    }
    if(archer){
      const bow=group(hands[0],0,0,0);bow.rotation.y=arching?0:1.04;
      bow.rotation.z=arching?0:-.19;
      const purple=is('katebishop')?'#a15cc8':'#613478';
      tube(bow,is('katebishop')?purple:black,.019,[[0,-.68,-.16],[0,-.603,-.206],[0,-.43,.047],[0,0,0],[0,.43,.047],[0,.603,-.206],[0,.68,-.16]]);
      for(const s of sides){
        box(trunk,is('hawkeye-2021')?purple:onyx,s*.113,.381,.132,.049,.386,.026,-s*.37);
        if(!is('hawkeye'))box(trunk,purple,s*.129,.515,.139,.193,.046,.019,s*.46);
      }
      box(trunk,gun,0,.384,.163,.012,.388,.013);
      if(arching){
        const string=new T.BufferGeometry();
        const p=new T.Float32BufferAttribute(new Float32Array(9),3);
        string.setAttribute('position',p);
        p.setXYZ(0,0,-.68,-.16);p.setXYZ(2,0,.68,-.16);
        const line=new T.Line(string,new T.LineBasicMaterial({color:white}));
        line.frustumCulled=false;bow.add(line);
        const flash=group(bow,0,0,0),flare=K.emis(purple,3);
        bone(flash,steel,[0,0,0],[0,0,.75],.009);
        ball(flash,flare,0,0,.75,.033,.033,.072);
        volley=u=>{
          const f=Math.max(0,(u-.65)/.35),a=hands[1].position,b=hands[0].position;
          const z=a.z-b.z;
          p.setXYZ(1,a.x-b.x,a.y-b.y,z);p.needsUpdate=true;
          flash.position.set(a.x-b.x,a.y-b.y,z);
          flash.rotation.set(Math.atan2(a.y-b.y,-z),Math.atan2(b.x-a.x,-z),0);
          if(f>0){
            flash.position.set(.29,.04+Math.sin(f*pi)*1.52,-.439+f*9);
            flash.rotation.set(-.48*Math.cos(f*pi),-.58,0);
            flash.position.x-=f*5.9;
          }
          flash.visible=u>.07&&f<.98;
        };
      }else bone(bow,white,[0,-.68,-.16],[0,.68,-.16],.003);
      bone(bow,black,[0,-.096,0],[0,.096,0],.031);
      bone(trunk,black,[-.132,.11,-.17],[.219,.656,-.17],.076);
      for(let i=0;i<5;i++)bone(trunk,'#814287',[.17+i*.02,.61,-.168],[.271+i*.021,.791,-.168],.009);
      box(trunk,black,0,.339,.149,.049,.62,.03,.53);
    }
    if(is('blackwidow','daredevil','bullseye')){
      for(const s of sides){
        box(trunk,black,s*.134,.345,.116,.044,.481,.038,-s*.306);
        if(is('daredevil'))bone(head,suit,[s*.079,.096,.066],[s*.093,.19,.087],.032,.001);
      }
      if(is('blackwidow')){
        tube(trunk,steel,.005,[[0,.57,.123],[0,.496,.166],[0,.41,.166],[0,.248,.132],[0,.09,.123]]);
        ball(trunk,steel,0,.074,.144,.044,.044,.011);
        ball(trunk,gun,0,.074,.155,.032,.032,.008);
        for(const s of sides)plate(trunk,red,[[-.018,s*.021],[.018,s*.021],[0,0]],.004).position.set(0,.074,.162);
      }
      if(is('daredevil'))monogram(trunk);
      if(is('daredevil'))for(const s of sides){
        muscle(trunk,onyx,[s*.15,.362,.067],[s*.132,.144,.072],.042);
        shellPanel(trunk,onyx,[[.366,.061,.074],[.413,.021,.19],[.491,.005,.181],[.562,.153,.169]],
          (x,y)=>.185-1.98*x*x-1.32*(y-.458)**2,.033,s);
        for(let i=0;i<3;i++){
          const y=.321-i*.062;
          shellPanel(trunk,suit,[[y-.028,.008,.097],[y+.003,.006,.137],[y+.036,.007,.14]],
            x=>.172-.01*i-2.3*x*x,.034,s);
        }
        const hand=hands[s>0?1:0];
        bone(hand,'#4d141b',[0,-.19,-.073],[s*.12,.281,.095],.022);
      }
      if(is('bullseye')){
        for(let i=0;i<4;i++)box(trunk,onyx,0,.236+i*.076,.148,.317,.063,.041);
        // Single stylised prop silhouette slung across the back.
        const prop=group(trunk,0,.319,-.219);prop.rotation.z=-.82;
        plate(prop,gun,[[-.092,-.61],[.067,-.61],[.035,-.361],[.047,-.17],[.056,.16],[.018,.38],
          [.014,.663],[-.015,.663],[-.02,.361],[-.051,.166],[-.052,-.265],[-.026,-.406]],.049);
        box(prop,black,-.071,.042,.025,.072,.103,.047);
        bone(prop,black,[-.118,-.14,.026],[-.118,.226,.026],.038);
      }
    }
    if(is('kingpin','civilian')){
      if(!outfit||outfit==='tailored'||outfit==='uniform')for(const s of sides)
        tube(trunk,king?white:black,.019,[[s*.009,.267,king?.217:.139],[s*.078,.439,king?.219:.167],[s*.131,.566,king?.169:.128]]);
      if(king){
        const cane=hands[1];
        bone(cane,onyx,[0,0,0],[.033,-hip-cane.position.y+.008,.036],.014);
        ball(cane,steel,0,.029,.034,.041,.038,.043);
        shellPanel(trunk,black,[[.249,-.006,.006],[.487,-.093,.093],[.59,-.12,.12]],
          (x,y)=>.232-1.86*x*x-1.64*(y-.422)**2,.047);
        for(const s of sides){
          shellPanel(trunk,white,[[.206,0,.017],[.474,.07,.169],[.503,.077,.137],[.524,.086,.194],[.61,.105,.13]],
            (x,y)=>.247-1.88*x*x-1.54*(y-.422)**2,.035,s);
          ball(trunk,white,s*.041,.552,.211,.045,.026,.022).rotation.z=s*.24;
        }
        for(const h of [.138,.212])ball(trunk,black,0,h,.211,.012,.015,.008);
        box(trunk,black,.166,.433,.185,.067,.023,.016,.09).rotation.y=.66;
      }
    }
    if(spidey){
      if(homemade){
        // Folded hood, drawcords and pouch pocket.
        ball(trunk,web,0,.566,-.121,.258,.144,.158);
        for(const s of sides){
          tube(trunk,web,.055,[[s*.151,.63,-.117],[s*.155,.597,.03],[s*.074,.534,.152]]);
          bone(trunk,white,[s*.062,.545,.175],[s*.085,.364,.176],.004);
        }
        plate(trunk,web,[[-.152,.118],[-.097,.224],[.097,.224],[.152,.118],[.141,.062],[-.141,.062]]).position.z=.132;
        ball(trunk,web,0,.132,0,.184,.124,.135);
      }else{
        spiderWeb(head,trunk,raimi?steel:material('#110f16'),raimi);
        // Curve each textile insert around the ribs, following the lathe profile.
        for(const s of sides){
          const rows=[[.088,.162,.42],[.17,.159,.47],[.293,.195,.39],[.398,.227,.78],[.481,.236,1.12],[.526,.236,1.37]];
          const points=[],indices=[],seams=[[],[]],uv=[];
          rows.forEach(([y,r,a],j)=>{
            for(let i=0;i<=12;i++){
              const angle=s*(a+(pi-2*a)*i/12),v=[(r+.006)*Math.sin(angle),y,(r+.006)*.708*Math.cos(angle)];
              points.push(...v);uv.push(i/12,j/5);
              if(i===0||i===12)seams[i/12].push(v);
              const k=j*13+i;
              if(i&&j)indices.push(k-14,k-1,k,k-14,k,k-13);
            }
          });
          const geo=new T.BufferGeometry();
          geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
          geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
          if(s>0)indices.reverse();
          geo.setIndex(indices);geo.computeVertexNormals();
          mesh(trunk,geo,spiderBase);
          for(const seam of seams){
            tube(trunk,integrated?black:ironSpider?gold:raimi?steel:black,integrated?.012:.006,seam);
            if(integrated)tube(trunk,gold,.006,seam.map(([x,y,z])=>[x,y,z+Math.sign(z)*.01]));
          }
          if(ironSpider||integrated)tube(trunk,gold,.013,[[s*.047,.434,.172],[s*.147,.532,.134],[s*.258,.574,.089]]);
        }
        ball(trunk,web,0,.056,0,.18,.042,.132);
      }
      const size=homemade?.82:ffh||tasm||ironSpider?1.19:integrated?1.04:raimi?.96:.81;
      if(integrated)spiderBadge(trunk,gold,.452,.175,size*1.14);
      spiderBadge(trunk,ironSpider?gold:black,.452,integrated?.184:.175,size);
      if(!homemade){
        shellPanel(trunk,spiderBase,[[.248,-.081,.081],[.379,-.136,.136],[.49,-.168,.168],[.55,-.127,.127]],
          (x,y)=>-.182+1.24*x*x+1.1*(y-.462)**2,-.022);
        spiderBadge(trunk,ffh?white:ironSpider||integrated?gold:raimi||tasm?red:'#080912',.429,-.188,raimi?1.32:1.17,true);
      }
    }
    if(sam){
      ball(trunk,gun,0,.418,-.16,.203,.21,.107);
      for(const s of sides)wings.push(flightWing(trunk,s));
    }
    if(is('docock')){
      box(trunk,gun,0,.335,-.16,.27,.41,.124);
      for(const s of sides)box(trunk,hide,s*.14,.363,.119,.033,.49,.028,-s*.21);
    }
    if(is('docock')&&!externalArms)for(const s of sides)for(const up of sides){
      const socket=pivot(trunk,[s*.084,.31,-.12]),arm=socket.bind;
      tentacles.push(socket.joint);
      const lift=crouch&&up<0?.28:0;
      const path=K.curve([[s*.084,.31,-.12],[s*.451,.331,-.391],[s*.937,lift+.332+up*.64,-.192],
        [s*1.13,lift+.335+up*.63,.407],[s*.828,lift+.29+up*.458,.741]]);
      mesh(arm,new T.TubeGeometry(path,40,.047,8),gun);
      for(let j=0;j<25;j++)bone(arm,j%4?steel:gold,path.getPointAt(j/25).toArray(),path.getPointAt((j+.68)/25).toArray(),.066);
      ball(arm,K.emis('#ff4d0b',2.5),...path.getPoint(1).toArray(),.081,.081,.081);
      for(let i=0;i<3;i++){
        const a=i*pi*2/3,tip=path.getPoint(1),mid=tip.clone().add(vec([.135*Math.sin(a),.135*Math.cos(a),.118]));
        bone(arm,gun,tip.toArray(),mid.toArray(),.044);
        ball(arm,gold,...mid.toArray(),.048,.048,.048);
        bone(arm,steel,mid.toArray(),tip.add(vec([.04*Math.sin(a),.04*Math.cos(a),.258])).toArray(),.043,.002);
      }
    }
    if(voided){
      const ink=new T.MeshBasicMaterial({color:'#020205'});
      g.traverse(o=>{if(o.isMesh)o.material=ink;});
      ball(head,ink,0,.034,-.039,.184,.222,.19);
      ball(head,new T.MeshBasicMaterial({color:'#000000'}),0,-.008,.106,.128,.163,.062);
      for(const s of sides)tube(head,ink,.055,[[0,.21,.033],[s*.133,.115,.078],[s*.154,-.059,.074],[s*.203,-.193,0]]);
      darkness(S,g,R);
    }
    if(fly){
      g.rotation.x=pi/2;g.position.z=-hip;g.position.y=is('docock')?1.65:.96;
    }
    // Pose animation lives below the root. Scenes can independently move a ride or
    // snap an effect to a joint after this update. Time is in seconds, including t=0.
    const rig={hands,head,trunk,body:g,legs:hips,knees,feet,arms,wings,tentacles,spiderLegs:waldoes};
    Object.defineProperty(root,'rig',{value:rig});
    const links=[];
    for(let i=0;i<2;i++){
      hands[i].name=i?'hand-positive-x':'hand-negative-x';
      if(targets[i])links.push(tether(root,hands[i],i,weld,targets[i]));
    }
    const grip=thrown?.position.clone(),angle=thrown?.rotation.clone();
    const inverse=new T.Quaternion();
    const lean=trunk.rotation.x,look=head.rotation.x;
    const animate=t=>{
      // External suit builders can bake the pose into merged meshes. Their
      // attachment markers must stay at the baked pose after that point.
      if(!torso.parent)return;
      t+=phase;
      const breath=Math.sin(t*2.2),sway=Math.sin(t*1.52),beat=T.MathUtils.euclideanModulo(t,2.4);
      const hit=pulse(beat,.68,.19),recoil=pulse(beat,1.96,.22);
      trunk.rotation.x=lean+.022*breath;
      head.rotation.x=look+.04*Math.sin(t*1.8);
      head.rotation.y=.16*sway;
      if(drape)drape.morphTargetInfluences[0]=.5+.3*sway+.2*breath;
      waldoes.forEach(({socket,knee,tip,s},i)=>{
        const wave=Math.sin(t*2+i*1.27);
        socket.rotation.y=s*.14*wave;knee.rotation.z=s*(.11*wave-.05);
        tip.rotation.x=.18*Math.sin(t*2.3+i);
      });
      wings.forEach((wing,i)=>{
        const s=i?1:-1;
        wing.rotation.y=s*(.032+.039*breath);
        wing.rotation.x=.047*sway;
        wing.rotation.z=s*(.012+.033*breath);
      });
      tentacles.forEach((o,i)=>{
        o.rotation.y=.2*Math.sin(1.55*t+i*2);
        o.rotation.z=.12*Math.cos(t*2+i*1.6);
      });
      if(pull){
        const strain=.5+.5*Math.cos(t*3.4),strainY=.02*Math.sin(t*15);
        trunk.rotation.z=.065*sway+.013*Math.sin(17*t);
        trunk.rotation.x=.17+strain*.18;
        head.rotation.x=-.23+strain*.34;
        head.rotation.y=.46*sway;
        for(const s of sides){
          arms[+(s>0)].reach(s*(.836-.104*strain),.55+.065*strain+s*strainY,.095,s,-.7,-1);
          hips[+(s>0)].rotation.z=s*(.06+.07*strain);
          knees[+(s>0)].rotation.x=.14*strain;
        }
      }else if(swing||passenger||fall){
        const arc=Math.sin(1.75*t);
        hips[0].rotation.x=.31*arc;hips[1].rotation.x=-.22*arc;
        knees[0].rotation.x=.26-.19*arc;knees[1].rotation.x=.22+.19*arc;
        feet[1].rotation.x=.46;
        trunk.rotation.z=.09*sway;head.rotation.x=look-.13*breath;
        if(swing){
          // Bank below the raised wrist. The scene owns translation along the long arc.
          g.rotation.x=.28*arc;
          g.position.set(0,1.9*(1-Math.cos(g.rotation.x)),-1.9*Math.sin(g.rotation.x));
          arms[1].reach(.31+.072*arc,1.111,.117+.065*sway,1,0,-1);
          if(!carry)arms[0].reach(-.64,.32+.23*breath,-.273,0,-1,-1);
        }
        if(fall){
          g.rotation.set(-.6+.23*sway,.14*breath,.37*arc);
          g.position.set(.32*arc,.2-.1*sway,.48);
          for(const s of sides)arms[+(s>0)].reach(s*.63,.69+s*.25*breath,.22);
        }
      }else if(weld||hover){
        g.position.y=.21+.054*breath;
        hips[0].rotation.x=.09*sway;hips[1].rotation.x=-.05*sway;
        knees[0].rotation.x=.19+.09*breath;
        feet[0].rotation.x=-.2-.09*breath-.09*sway;
        feet[1].rotation.x=.05*sway;
        if(weld){
          arms[1].reach(.255+.07*sway,.45+.072*breath,.58,1,-1,0);
          head.rotation.x=.15-.075*breath;
        }else{
          for(const s of sides)arms[+(s>0)].reach(s*(.51+.07*breath),.008,-.077+.067*sway);
        }
      }else if(casting){
        trunk.rotation.y=.19*sway;
        for(const s of sides){
          const h=arms[+(s>0)];
          h.reach(s*(.433+.08*breath),.5+.14*Math.sin(2.4*t+s*1.6),.48+s*.08*sway);
          h.hand.rotation.set(-.27+.12*breath,s*.25,.24*sway);
        }
      }else if(throwing){
        const sign=is('thor')?-1:1,wind=pulse(beat,.44,.18),release=pulse(beat,.87,.21);
        const follow=pulse(beat,1.29,.32),catching=pulse(beat,1.99,.18);
        trunk.rotation.y=sign*(.74*wind-.54*release-.82*follow);
        trunk.rotation.x=lean-.17*wind+.21*release;
        head.rotation.y=-.85*trunk.rotation.y;
        arms[+(sign>0)].reach(sign*(.42+.24*wind-.36*follow),.37+.46*wind+.2*release-.18*follow,
          .212-.46*wind+.36*release+.22*catching,sign,.6,-1);
        arms[+(sign<0)].reach(-sign*(.43+.12*release),.31+.22*wind,.19+.31*wind-.42*release);
        if(thrown){
          const f=T.MathUtils.clamp((beat-.86)/1.1,0,1),arc=Math.sin(pi*f);
          thrown.position.copy(grip);
          thrown.rotation.copy(angle);
          if(f>0&&f<1){
            // Convert a looping flight offset back into the wrist's frame.
            // At each end the offset and extra rotation return to zero.
            thrown.position.set(sign*.77*Math.sin(2*pi*f),.61*arc,3.3*arc)
              .applyQuaternion(inverse.copy(trunk.quaternion).invert()).add(grip);
            if(cap){thrown.rotation.x=arc*1.49;thrown.rotation.z=8*pi*f;}
            else thrown.rotation.x=6*pi*f;
          }
        }
      }else if(punch){
        const load=pulse(beat,.32,.18);
        trunk.rotation.y=.55*load-.74*hit+.34*recoil;
        trunk.rotation.x=lean+.17*hit-.27*recoil;
        head.rotation.y=-trunk.rotation.y*.78;
        arms[1].reach(.29+.18*load+.064*hit,.49+.16*load+.08*hit,.24-.44*load+.37*hit,1,-.32,-1);
        arms[0].reach(-.185-.23*hit,.55-.2*hit,.32-.32*hit);
      }else if(arching){
        const u=T.MathUtils.euclideanModulo(t,2.6)/2.6,draw=T.MathUtils.smoothstep(u,.06,.55)*(1-T.MathUtils.smoothstep(u,.65,.72));
        arms[0].reach(-.21,.57,.609,-1,-.4,0);
        arms[1].reach(-.21+.29*draw,.57+.04*draw,.42-.25*draw,1,-.29,-.26);
        trunk.rotation.x=-.11+.1*Math.sin(2*pi*u);
        if(volley)volley(u);
      }else if(run){
        let reach=0;
        for(const s of sides){
          const i=+(s>0),step=s*Math.sin(7*t),lift=Math.max(0,s*Math.cos(7*t));
          const a=-.61*step-.2*lift,b=1.07*lift*lift+.13;
          hips[i].rotation.x=a;knees[i].rotation.x=b;feet[i].rotation.x=-a-b+.37*lift;
          const drop=hip*.46*Math.cos(a)+.048*Math.sin(a)+(hip*.54-.092)*Math.cos(a+b)-.048*Math.sin(a+b);
          reach=Math.max(reach,drop+.092);
          arms[i].reach(s*.31,.25-.13*step,-.43*step+.08,s,-1,-1);
        }
        g.position.y=reach-hip+.15*Math.sin(7*t)**2;
      }else if(crouch){
        trunk.rotation.x=lean+.15*sway;
        arms[0].reach(-.37,.026-.12*sway,.39);
        arms[1].reach(.42,.27+.155*sway,-.32);
        head.rotation.y=.5*breath;
      }else if(fight&&!bound){
        trunk.rotation.y=.28*sway;
        arms[0].reach(-.206,.5+.09*sway,.42+.096*breath);
        arms[1].reach(.24,.42-.06*sway,.38-.085*breath);
      }else if(fly){
        hips[0].rotation.x=.084*breath;hips[1].rotation.x=-.071*breath;
        feet[0].rotation.x=feet[1].rotation.x=iron?0:.68;
        head.rotation.x=look+.067*sway;
      }else if(pose==='watch'){
        head.rotation.y=.76*Math.sin(1.18*t);
        head.rotation.x=-.28+.21*breath;
      }else if(pose==='gesture'){
        arms[1].reach(.29,.28+.16*breath,.406+.065*sway);
        head.rotation.y=.36*sway;
      }
      for(const update of links)update();
    };
    if(pose!=='stand'||voided||tentacles.length||waldoes.length||links.length){animate(0);S.up?.(animate);}
    return root;
  }
  return {figure,kinds};
})();
