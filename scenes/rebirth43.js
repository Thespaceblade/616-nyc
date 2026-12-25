// 616 NYC • Red Hook, 1943. A sectional model, in metres.
// Wharf coordinates: +x inland, +z along the bulkhead, y=0 at street level.
// The film puts the antique shop on an ordinary Brooklyn shopping street and
// ends the chase at Pier 13 after a ride through several blocks. Here the shop
// stands two avenues in from the bulkhead and its street runs down to the pier.
(() => {
  'use strict';
  const { T, std, rng, cv, tex, C } = K;
  const { base, cam, P } = SC._h;
  const PI = Math.PI, half = PI / 2, sides = [-1, 1];
  const V = (...p) => new T.Vector3(...p);
  const iron = '#292e2d', tar = '#393737', limestone = '#b69c7b', bone = '#edd9ad',
    brass = '#c78a42', oak = '#895331', paint = '#174941', red = '#882d21', zinc = '#839195';
  const white = '#ffffff';
  // FORE is the hand-built rectangle (tools/build_rebirth.py clears it). The
  // model sits ZS along the bulkhead so that its streets meet the real ones.
  const FORE=[-13,-165,196.5,156], ZS=2.5;
  const AVE=[63.7,134.1], BX=[[1.3,55.7],[71.7,126.1],[142.1,196.5]],
    BZ=[[-150.4,-86.6],[-71.4,-7.6],[7.6,71.4],[86.6,150.2]];
  // The excavation in the avenue beside the shop, down to the laboratory floor.
  const PIT={x0:126.1,x1:138.6,z0:-27.6,z1:-7.6,y:-8.3};
  const LOT={x0:142.1,x1:176.5,z0:-39.6,z1:-7.6};

  // One draw per geometry/finish, including rotated subassemblies (cars,
  // ships, shopfronts). Don't instance the distant city into the shadow pass.
  function workshop(S, origin, order = 0, shadow = !order) {
    let parent = origin;
    const groups = new Map(), cache = new Map();
    const cube = new T.BoxGeometry(), drum = new T.CylinderGeometry(1, 1, 1, 12),
      egg = new T.SphereGeometry(1, 16, 10), cone = new T.CylinderGeometry(.05, 1, 1, 16);
    const matte = std(white, .84), metal = std(white, .35, .65),
      glass = std(white, .19, .35, {envMapIntensity: .8}), enamel = std(white, .3, .23);
    const lit = new T.MeshBasicMaterial({color: white});
    const matrix = (x,y,z,w,h,d,a,b,c) => new T.Matrix4().makeRotationFromEuler(
      new T.Euler(a,b,c,'YXZ')).scale(V(w,h,d)).setPosition(x,y,z);
    function at(x,y,z,ry,fn, rx=0,rz=0) {
      const prev = parent;
      parent = parent.clone().multiply(matrix(x,y,z,1,1,1,rx,ry,rz));
      fn();
      parent = prev;
    }
    function part(g,m,col,tr) {
      const k = g.id + '/' + m.id;
      if (!groups.has(k)) groups.set(k, {g,m,list:[]});
      groups.get(k).list.push([parent.clone().multiply(tr), C(col)]);
    }
    function box(col,x,y,z,w,h,d,m=matte,rx=0,ry=0,rz=0) {
      part(cube,m,col,matrix(x,y,z,w,h,d,rx,ry,rz));
    }
    function cyl(col,x,y,z,r,h,m=matte,rx=0,rz=0,g=drum) {
      part(g,m,col,matrix(x,y,z,r,h,r,rx,0,rz));
    }
    function oval(col,x,y,z,w,h,d,m=matte) {
      part(egg,m,col,matrix(x,y,z,w,h,d,0,0,0));
    }
    function rod(col,a,b,r,m=matte) {
      const A=V(...a), B=V(...b), u=B.clone().sub(A);
      const q=new T.Quaternion().setFromUnitVectors(V(0,1,0),u.clone().normalize());
      part(drum,m,col,new T.Matrix4().compose(A.lerp(B,.5),q,V(r,u.length(),r)));
    }
    let ship;
    function hull(col,y,h,r){
      if(!ship){
        const plan=new T.Shape();
        plan.moveTo(-6.5,-27);
        plan.lineTo(-6.5,27);
        plan.bezierCurveTo(-6.5,40,-4.9,43,0,43);
        plan.bezierCurveTo(4.9,43,6.5,40,6.5,27);
        plan.lineTo(6.5,-27);
        plan.bezierCurveTo(6.5,-35,3.2,-41,0,-44);
        plan.bezierCurveTo(-3.2,-41,-6.5,-35,-6.5,-27);
        ship=new T.ExtrudeGeometry(plan,{depth:1,bevelEnabled:false,curveSegments:10});
        ship.translate(0,0,-.5).rotateX(-half);
      }
      part(ship,metal,col,matrix(0,y,0,r,h,1,0,0,0));
    }
    function sign(str,x,y,z,w,h,bg,ink=bone,face='Georgia',trim=true) {
      const k=[str,bg,ink,face,trim].join('|');
      if (!cache.has(k)) {
        const W=512, H=Math.max(64,Math.round(512*h/w));
        const map=tex(cv(W,H,g=>{
          if (bg) {
            g.fillStyle=bg; g.fillRect(0,0,W,H);
            if (trim) { g.strokeStyle=ink; g.lineWidth=2; g.strokeRect(6,6,W-12,H-12); }
          }
          g.font='bold '+Math.floor(H*.71)+'px '+face;
          g.fillStyle=ink; g.textAlign='center'; g.textBaseline='middle';
          g.fillText(str,W/2,H*.54,W*.91);
        }));
        cache.set(k,std(white,.64,0,{map,alphaTest:.4,emissiveMap:map,emissive:'#29221b'}));
      }
      box(white,x,y,z,w,h,.014,cache.get(k));
    }
    function finish() {
      for(const {g,m,list} of groups.values()){
        const mesh=new T.InstancedMesh(g,m,list.length);
        list.forEach(([a,b],i)=>{ mesh.setMatrixAt(i,a); mesh.setColorAt(i,b); });
        mesh.castShadow = shadow && m!==lit;
        mesh.receiveShadow = shadow;
        mesh.renderOrder=order;
        S.add(mesh);
      }
    }
    return {at,box,cyl,rod,oval,hull,sign,finish,metal,glass,enamel,lit,cone};
  }

  // Tileable fired brick and worn Belgian blocks with recessed mortar.
  function masonry(stone) {
    const R=rng(stone?12:7);
    const map=tex(cv(512,512,g=>{
      g.fillStyle=stone?'#4a4541':'#efdfcc'; g.fillRect(0,0,512,512);
      const h=stone?32:16, w=64, gap=stone?2.6:1.5;
      for(let i=0;i<512/h;i++) for(let j=-1;j<512/w;j++) {
        const x=(j+.5*(i%2))*w, y=i*h;
        const l=stone?36+R()*19:61+R()*29;
        g.fillStyle='hsl('+(stone?30+R()*15:12+R()*12)+','+(stone?7:16)+'%,'+l+'%)';
        const k=stone?4:1;
        g.beginPath(); g.moveTo(x+k,y); g.lineTo(x+w-gap-k,y); g.lineTo(x+w-gap,y+k);
        g.lineTo(x+w-gap,y+h-gap-k); g.lineTo(x+w-gap-k,y+h-gap);
        g.lineTo(x+k,y+h-gap); g.lineTo(x,y+h-gap-k); g.lineTo(x,y+k); g.fill();
        g.fillStyle='rgba(255,245,215,.22)'; g.fillRect(x+k,y,w-k*2,1);
        g.fillStyle='rgba(40,30,25,.3)'; g.fillRect(x+k,y+h-gap-1.5,w-k*2,1.5);
      }
      for(let i=0;i<29000;i++){
        g.fillStyle=i%2?'#120a0312':'#fffbe815';
        g.fillRect(R()*512,R()*512,R()*3+1,R()*2+1);
      }
    }));
    return std(white,stone?.76:.91,0,{map,bumpMap:map,bumpScale:stone?.028:.018});
  }

  async function district(S,D,origin) {
    // The blocks around the wharf come from this scene's own file. Everything beyond them, the
    // Brooklyn waterfront, Governors Island and the 1943 Lower Manhattan skyline with the towers
    // since demolished, is the shared city filtered to the year (city.js, streamed in by base()).
    const near=D.b;
    const sun = V(-.48,.84,.62).transformDirection(origin).toArray();
    P.rebirth43 = {...P.day, sky:{...P.day.sky,sun,near:70,far:5900,top:'#3977a4',fog:'#b7c7cf'},
      li:{...P.day.li,dir:sun,sun:2.25,hemi:1.03,sunCol:'#ffe4bb'},exp:.93};
    await SC._h.pause();
    // Nothing from the survey stands inside the model, and the shared street
    // furniture stops at its edge.
    const c=Math.cos(D.angle), s=Math.sin(D.angle);
    const inside=(x,z)=>{
      const u=x*c+z*s, v=z*c-x*s;
      return u>FORE[0]-1 && u<FORE[2] && v>FORE[1] && v<FORE[3];
    };
    S.streetCut=[];
    for(let u=5;u<FORE[2];u+=36)for(let v=FORE[1]+14;v<FORE[3]+10;v+=36)
      S.streetCut.push([u*c-v*s,u*s+v*c,27]);
    const B=await SC._h.baseA(S,{...D,b:near.concat(D.infill,D.fill||[])},'rebirth43',{
      land:{land:'#716860',water:'#164851',rep:470,wy:-1.46},shadow:92,
      at:V(58,4,-8).applyMatrix4(origin).toArray(),lit:.06,filter:(x,z)=>!inside(x,z)});
    B.parts[0].group.traverse(o=>{o.castShadow=false;});
  }

  // Brickwork uses metre-scale UVs even when the plot widths change.
  function block(S,A,origin) {
    const {at,box,cyl,rod,sign,metal,glass,cone}=A, R=rng(1943);
    const brick=masonry(false), stock=['#a95435','#854536','#c28455','#783d30','#a36147','#bf6847'];
    const panes=['#213336','#48606a','#262425','#38484a','#403e37'];
    const pick=a=>a[Math.floor(R()*a.length)];
    const felt=[tar,'#4a4743','#5b564f','#68625a','#45403c','#575049'];
    const maps=new Map(), tints={};
    function walls(x,z,w,h,d,col) {
      const id=[w,h,d].join('/');
      if(!maps.has(id)){
        const g=new T.BoxGeometry(w,h,d), uv=g.attributes.uv;
        for(let j=0;j<24;j++) {
          const side=j<8, roof=j>=8&&j<16;
          uv.setXY(j,uv.getX(j)*(side?d:w)/2.55,uv.getY(j)*(roof?d:h)/2.9);
        }
        maps.set(id,g);
      }
      const m=tints[col] || (tints[col]=std(col,.94,0,
        {map:brick.map,bumpMap:brick.map,bumpScale:.018}));
      const body=new T.Mesh(maps.get(id),m);
      body.position.set(x,h/2,z); body.applyMatrix4(origin);
      body.castShadow=body.receiveShadow=true; S.add(body);
    }
    function escape(x,floors) {
      for(let f=0;f<floors;f++){
        const y=4.6+3.24*f, s=f%2?1:-1;
        box(iron,x,y,.81,4.45,.14,1.45,metal);
        for(const a of sides){
          box(iron,x,y+.98,.79+a*.69,4.48,.06,.065,metal);
          box(iron,x+a*2.19,y+.98,.8,.06,.06,1.4,metal);
          rod(iron,[x+a*2,y-.98,.12],[x+a*2,y,1.46],.055);
        }
        for(let j=0;j<=18;j++)box(iron,x-2.18+j*.242,y+.5,1.49,.036,1,.036);
        if(f+1<floors){
          for(const z of [.42,1.12]) {
            for(const dy of [0,.81])rod(iron,[x-s*1.55,y+dy,z],[x+s*1.55,y+dy+3.24,z],.048);
          }
          for(let j=0;j<13;j++)box(iron,x+s*(j-6)*.24,y+j*.25+.11,.77,.26,.054,.8);
        }
      }
      for(const a of sides)box(iron,x-1.64+a*.28,3.35,1.52,.05,3.15,.05);
      for(let j=0;j<11;j++)box(iron,x-1.64,1.8+j*.28,1.52,.6,.04,.05);
    }
    function facade(w,floors,detail,loft=false) {
      const bays=Math.round(w/(loft?3.6:2.62)), pitch=w/bays;
      for(let i=0;i<bays;i++){
        const x=(i+.5)*pitch-w/2, ww=loft?pitch*.79:1.26;
        if(loft)box('#834833',x-pitch/2,2+floors*1.62,.09,.36,4+floors*3.24,.25);
        for(let j=0;j<floors;j++){
          const y=5.84+3.24*j;
          box(iron,x,y,.048,ww+.16,2.13,.11);
          box(pick(panes),x,y,.11,ww,1.98,.045,glass);
          box(limestone,x,y-1.1,.15,ww+.37,.16,.37);
          box(loft?tar:limestone,x,y+1.13,.11,ww+.36,.22,.23);
          if(!detail)continue;
          const trim=loft?iron:'#bca781';
          for(let q=1;q<(loft?5:2);q++)
            box(trim,x-ww/2+ww*q/(loft?5:2),y,.157,.047,2,.055);
          for(const dy of loft?[-.49,0,.49]:[0])box(trim,x,y+dy,.16,ww,.056,.058);
          if(!loft&&R()<.46) {
            const h=.15+R()*.85;
            box(pick(['#bcb193','#67614f','#988a6f']),x,y+.99-h/2,.143,ww-.07,h,.013);
          }
        }
      }
      const top=4.32+3.24*floors;
      for(const [dy,d,h] of [[-.65,.25,.16],[-.24,.52,.31],[.04,.76,.16]])
        box(tar,0,top+dy,d/2,w+.08,h,d);
      if(detail)for(let i=.25;i<w;i+=.48)box('#615445',i-w/2,top-.45,.21,.17,.45,.36);
    }
    function tank(x,y,z){
      for(const i of sides)for(const j of sides) {
        box(iron,x+i*1.43,y+1.45,z+j*1.43,.18,3,.18);
        rod(iron,[x+i*1.43,y,z+j*1.43],[x-i*1.43,y+2.8,z+j*1.43],.067);
      }
      cyl('#795139',x,y+5,z,2.22,4.32);
      for(let j=0;j<7;j++)cyl(iron,x,y+3.03+j*.65,z,2.245,.063,metal);
      cyl('#515655',x,y+7.85,z,2.6,1.52,metal,0,0,cone);
    }
    function shop(w,no) {
      const [shopName,sub,bg]=[
        ['ANTIQUES','CLOCKS  •  SILVER',paint],['GROCERY','FRUIT & VEGETABLES','#822e23'],
        ['BARBER','SHAVE  15¢','#263846'],['DRUGS','PRESCRIPTIONS','#395340'],
        ['LUNCHEONETTE','COFFEE  5¢','#823924'],['TAILOR','ALTERATIONS','#474135'],
        ['BRIDAL','GOWNS & VEILS','#6f5a63'],['BICYCLES','REPAIRS','#2f4a5a'],
        ['BAKERY','BREAD  •  PIES','#7b5a2c'],['HARDWARE','PAINTS & TOOLS','#3b4034'],
        ['SHOE REPAIR','WHILE YOU WAIT','#5a3327']
      ][no%11];
      box(bg,0,2.19,.13,w-.24,4.12,.31);
      const pane=(w-2.4)/2;
      for(const s of sides){
        const x=s*(pane/2+.89);
        box('#1c2b29',x,1.96,.31,pane,2.61,.07,glass);
        for(const a of sides)box(brass,x+a*pane*.5,1.92,.38,.072,2.76,.068,metal);
        box(brass,x,2.83,.39,pane,.065,.06,metal);
        box('#876842',x,.64,.41,pane+.14,.12,.29);
        sign(s<0?shopName:sub,x,2.33,.41,pane*.9,.48,null,'#ffda87');
        if(!no){
          // Clock faces, cases and lamps in the dark display recesses.
          for(let j=-1;j<2;j++){
            const u=x+j*1.22;
            if(j===s){
              cyl(brass,u,1.1,.45,.043,.93,metal);
              cyl(brass,u,.74,.45,.27,.098,metal);
              cyl('#ffbd65',u,1.58,.48,.38,.56,A.lit,0,0,cone);
              continue;
            }
            box(oak,u,1.11,.39,.59,.93,.19);
            cyl(brass,u,1.52,.5,.34,.1,metal,half);
            cyl(bone,u,1.52,.56,.274,.03,undefined,half);
            box(iron,u,1.61,.58,.03,.2,.03);
            box(iron,u+.068,1.52,.58,.14,.03,.03);
            cyl(brass,u,.91,.51,.10,.03,metal,half);
          }
        }
      }
      box('#171916',0,1.81,.29,1.44,3.31,.22);
      box(oak,0,1.69,.43,1.23,2.95,.16);
      box('#243437',0,2.01,.528,.96,1.92,.055,glass);
      box(brass,.46,1.34,.59,.07,.38,.08,metal);
      box(limestone,0,.2,.62,1.95,.19,.78);
      for(const s of sides){
        const x=s*(w*.5-.25);
        box(bg,x,2.2,.37,.41,4.1,.49);
        for(const y of [.42,3.33,4.05])box(brass,x,y,.38,.59,.13,.65,metal);
      }
      box(tar,0,4.23,.39,w,.17,1);
      sign(no?shopName:'S.  ROSE   •   ANTIQUES',0,3.76,.56,w-.87,.84,bg);
      if(no){
        const n=Math.ceil(w/.48);
        for(let i=0;i<n;i++){
          const x=(i+.5)*w/n-w/2, col=i%2?bone:bg;
          box(col,x,3.01,1.02,w/n+.006,.064,1.58,undefined,.38);
          box(col,x,2.6,1.74,w/n,.26,.055);
        }
      }else{
        box(iron,.88,3.47,1.41,.067,.068,2.1);
        at(.88,2.91,1.89,-half,()=>sign('OPEN',0,0,0,1.07,.71,paint));
      }
    }
    function ground(w) {
      // Stoop, door and parlour windows where there is no shop.
      const bays=Math.round(w/2.62), pitch=w/bays, door=bays>>1;
      for(let i=0;i<bays;i++){
        const x=(i+.5)*pitch-w/2;
        if(i===door){
          box(limestone,x,.3,.5,1.7,.6,1);
          box(limestone,x,.12,1.2,1.7,.24,.45);
          box('#3a2a20',x,1.92,.06,1.1,2.6,.12);
          box(limestone,x,3.34,.1,1.5,.22,.3);
        }else{
          box(iron,x,2.5,.048,1.42,2.05,.11);
          box(pick(panes),x,2.5,.11,1.26,1.9,.045,glass);
          box(limestone,x,1.43,.15,1.63,.16,.37);
          box(limestone,x,3.6,.11,1.62,.22,.23);
        }
      }
      box(limestone,0,.42,.05,w,.84,.12);
    }
    function bays(w) {
      // Loading doors with slatted shutters.
      const n=Math.max(1,Math.round(w/9));
      for(let k=0;k<n;k++){
        const u=(k+.5)*w/n-w/2;
        box(iron,u,1.94,.07,5,3.88,.17);
        for(let j=1;j<10;j++)box('#615445',u,j*.39,.19,5,.057,.11);
      }
    }
    // One building: fx,fz is the middle of its street front, ry turns the
    // front (local +z) to face the street.
    function building(fx,fz,ry,w,d,floors,o={}) {
      const h=4.32+3.24*floors, nx=Math.round(Math.sin(ry)), nz=Math.round(Math.cos(ry));
      walls(fx-nx*d/2,fz-nz*d/2,nz?w-.035:d,h,nz?d:w-.035,o.col||pick(stock));
      at(fx,0,fz,ry,()=>{
        facade(w,floors,o.detail,o.loft);
        if(o.shop!=null)shop(w,o.shop); else if(o.loft)bays(w); else ground(w);
        box(pick(felt),0,h+.02,-d/2,w,.15,d);
        for(const z of [-.12,.12-d])box('#5d4034',0,h+.3,z,w,.5,.24);
        if(!o.low)box('#734436',-w/2+.63,h+.87,-d*.75,1.04,2,1.36);
        if(o.left)at(-w/2,0,-d/2,-half,()=>facade(d,floors,o.detail,o.loft));
        if(o.right)at(w/2,0,-d/2,half,()=>facade(d,floors,o.detail,o.loft));
        if(o.back)at(0,0,-d,PI,()=>facade(w,floors,false,o.loft));
        if(o.escape!=null)escape(o.escape,floors);
        if(o.tank)tank(0,h,-d*.4);
        if(o.more)o.more(h);
      });
    }
    // A small, pleated 48-star flag on the corner fire escape.
    const flagMap=tex(cv(380,200,g=>{
      for(let j=0;j<13;j++){
        g.fillStyle=j%2?'#fff1ce':'#ae2f29'; g.fillRect(0,j*200/13,380,16);
      }
      g.fillStyle='#162f50'; g.fillRect(0,0,152,108);
      g.fillStyle='#fff1ce';
      for(let i=0;i<8;i++)for(let j=0;j<6;j++){
        g.beginPath();
        for(let k=0;k<10;k++){
          const a=k*PI/5,r=k%2?2.1:5.5;
          g.lineTo(9.5+i*19+r*Math.sin(a),9+j*18-r*Math.cos(a));
        }
        g.fill();
      }
    }));
    const cloth=new T.PlaneGeometry(2.89,1.52,32,8), pos=cloth.attributes.position;
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i), y=pos.getY(i), t=(x+1.445)/2.89;
      pos.setXYZ(i,x,y-.22*Math.sin(t*PI),.094*Math.sin(x*9+y*.57));
    }
    cloth.computeVertexNormals();
    const flag=new T.Mesh(cloth,std(white,.91,0,{map:flagMap,side:T.DoubleSide}));
    flag.position.set(PIT.x0-8,8.03,-5.97);flag.applyMatrix4(origin);
    flag.castShadow=flag.receiveShadow=true;S.add(flag);

    // Three short blocks between the bulkhead and the first real avenue, in
    // four rows. Each block: a row on either street, backs to a shared yard,
    // and a stable or store closing the yard on each avenue.
    const plots=[[13,9,8,12,12.4],[9,12.4,13,8,12],[12,8,12.4,9,13]];
    let serial=0, trade=0;
    function row(c,r,south) {
      const [x0,x1]=BX[c], [z0,z1]=BZ[r], z=south?z1:z0, ry=south?0:PI;
      const main=south?r===1:r===2, loft=!main&&(c===0||(r+c)%3===0);
      const park=main&&south&&c===2;
      const lots=park?[LOT.x1-LOT.x0,10,10]:loft?[27.2,27.2]:plots[serial++%3];
      let x=x0;
      lots.forEach((w,i)=>{
        const west=i===0, east=i===lots.length-1, start=x; x+=w;
        const hero=main&&south&&c===1&&east;
        // The lot across the avenue is a car park: the row starts beyond it.
        if(park&&west)return;
        const open=park&&i===1;
        // One-storey taxpayer shops on the corner the camera looks over.
        const low=main&&!south&&c===2&&i<3;
        const floors=hero||park?3:low?0:loft?2+Math.floor(R()*3):[3,4,3,4,4,3][serial++%6];
        const o={loft,detail:main,back:true,low:low||park,
          [south?'left':'right']:west||open,[south?'right':'left']:east,
          shop:hero?0:main?1+trade++%10:loft?null:R()<.3?1+trade++%10:null,
          escape:hero?1.48:main&&!low&&!park&&i%3!==2?0:null,tank:!low&&!park&&!hero&&R()<.22};
        if(hero){
          o.col=stock[0]; o.right=false;
          o.more=()=>at(w/2,0,-10,half,()=>{
            facade(20,floors,true);
            sign('ANTIQUES',-4,2.42,.176,7.12,1.29,paint);
          });
        }
        building(start+w/2,z,ry,w,20,floors,o);
      });
    }
    for(let c=0;c<3;c++)for(let r=0;r<4;r++){
      const [x0,x1]=BX[c], [z0,z1]=BZ[r];
      box('#4e4a45',(x0+x1)/2,.03,(z0+z1)/2,x1-x0,.05,z1-z0);
      row(c,r,true); row(c,r,false);
      const lot=c===2&&r===1, mid=(z0+z1)/2, gap=z1-z0-40;
      for(const s of sides){
        const f=1+Math.floor(R()*3);
        if(lot&&s<0){
          building(x0,(z0+20+LOT.z0)/2,-half,LOT.z0-z0-20,16,2,{loft:true,back:true,right:true});
          continue;
        }
        building(s<0?x0:x1,mid,s*half,gap,16,f,{loft:true,back:true,tank:R()<.2});
      }
    }
    // The car park behind its chain-link fence, with the attendant's hut.
    const mesh=std(white,.5,.6,{alphaTest:.5,side:T.DoubleSide,map:tex(cv(128,128,g=>{
      g.strokeStyle='#cfd3d1'; g.lineWidth=2.2;
      for(let i=-128;i<256;i+=16){
        g.beginPath(); g.moveTo(i,0); g.lineTo(i+128,128); g.stroke();
        g.beginPath(); g.moveTo(i,128); g.lineTo(i+128,0); g.stroke();
      }
    }))});
    mesh.map.repeat.set(3,2.4);
    box('#57534d',(LOT.x0+LOT.x1)/2,.045,(LOT.z0+LOT.z1)/2,LOT.x1-LOT.x0,.05,LOT.z1-LOT.z0);
    function fence(xa,za,xb,zb) {
      const len=Math.hypot(xb-xa,zb-za), n=Math.round(len/3), ry=Math.atan2(xb-xa,zb-za)-half;
      for(let i=0;i<=n;i++){
        const x=xa+(xb-xa)*i/n, z=za+(zb-za)*i/n;
        cyl(zinc,x,1.2,z,.045,2.4,metal);
        if(i<n){
          const u=xa+(xb-xa)*(i+.5)/n, v=za+(zb-za)*(i+.5)/n;
          box(white,u,1.23,v,len/n,2.3,.012,mesh,0,ry);
          box(zinc,u,2.38,v,len/n,.045,.045,metal,0,ry);
        }
      }
    }
    fence(LOT.x0+.4,LOT.z0+.4,LOT.x0+.4,LOT.z1-.4);
    fence(LOT.x0+.4,LOT.z1-.4,LOT.x1-9,LOT.z1-.4);
    fence(LOT.x1-4,LOT.z1-.4,LOT.x1-.4,LOT.z1-.4);
    at(LOT.x1-10.6,0,LOT.z1-3,0,()=>{
      box('#6f7d6a',0,1.3,0,2.3,2.6,2.3);
      box(tar,0,2.68,.1,2.8,.14,2.9);
      box('#22373b',0,1.75,1.16,1.5,.9,.04,glass);
      sign('PARKING  25¢',0,3.1,1.2,2.7,.52,'#22302c');
    });
  }

  function laboratory(S,origin) {
    // A real excavation, as in an architect's sectional model: the avenue
    // beside the shop is cut away down to the laboratory floor and the cut
    // runs through the shop's gable, so the chamber shows in section under
    // the building. The ground and harbour planes have no hole, so stencil
    // the opening where it is actually visible, clear depth there and draw
    // the pit after the street pass. Anything in front still hides it.
    const {x0,x1,z0,z1,y}=PIT, cx=(x0+x1)/2, cz=(z0+z1)/2, w=x1-x0, d=z1-z0, base=y-.12;
    const opening=new T.PlaneGeometry(w,d).rotateX(-half);
    const pass=(order,material)=>{
      const m=new T.Mesh(opening,material);
      m.position.set(cx,.05,cz); m.applyMatrix4(origin); m.renderOrder=order; S.add(m);
    };
    const stencil=(ref,fn,op,o)=>({colorWrite:false,stencilWrite:true,stencilRef:ref,
      stencilFunc:fn,stencilZPass:op,...o});
    pass(1,new T.MeshBasicMaterial(stencil(1,T.AlwaysStencilFunc,T.ReplaceStencilOp,{depthWrite:false})));
    pass(2,new T.ShaderMaterial(stencil(1,T.EqualStencilFunc,T.KeepStencilOp,{
      depthFunc:T.AlwaysDepth,
      vertexShader:`void main(){
        vec4 p=modelViewMatrix*vec4(position,1.0);
        gl_Position=projectionMatrix*vec4(p.xyz*(800.0/max(0.001,-p.z)),1.0);
      }`,
      fragmentShader:'void main(){gl_FragColor=vec4(0.0);}'})));
    pass(5,new T.MeshBasicMaterial(stencil(0,T.AlwaysStencilFunc,T.ReplaceStencilOp,
      {depthWrite:false,depthTest:false})));
    const A=workshop(S,origin,3,true),{at,box,cyl,oval,rod,sign,metal,lit,glass}=A;
    const tile='#82948c', steel='#506068', blue='#83eeff', cut='#e6d8bb', slate='#2c2f31';
    // Strata, street surface to till, on every cut face.
    const beds=[[0,-.22,'#4c4946'],[-.22,-.6,'#a89a80'],[-.6,-1.8,'#6b5a49'],[-1.8,-4.3,'#8a6a45'],
      [-4.3,-6.7,'#5f4937'],[-6.7,y-.5,'#47423d']];
    const deep=y-.5, mass=(x,z,sx,sz)=>box('#57514b',x,(deep-.03)/2,z,sx,-.03-deep,sz);
    mass(cx,z0-2,w+8,4); mass(cx,z1+2,w+8,4); mass(x1+2,cz,4,d);
    const half8=8.6, zc=cz;
    for(const s of sides)mass(x0-5.6,zc+s*(half8+d/2)/2,11.2,d/2-half8);
    for(const [top,bottom,col] of beds){
      const m=(top+bottom)/2, t=top-bottom;
      box(col,cx,m,z0+.03,w,t,.06); box(col,cx,m,z1-.03,w,t,.06); box(col,x1-.03,m,cz,.06,t,d);
      for(const s of sides)box(col,x0+.02,m,zc+s*(half8+d/2)/2,.06,t,d/2-half8);
    }
    // Mains cut flush with the section: brick sewer, water and gas.
    for(const [z,k] of [[z0+.07,1],[z1-.07,-1]]){
      cyl('#8a4a35',134.1,-3.5,z,.95,.1,undefined,half);
      cyl('#16130f',134.1,-3.5,z+k*.02,.72,.1,undefined,half);
      cyl(iron,130.6,-1.35,z,.2,.12,metal,half);
      cyl('#16130f',130.6,-1.35,z+k*.02,.15,.12,undefined,half);
      cyl(zinc,136.9,-1.05,z,.09,.12,metal,half);
    }
    cyl('#7a4a36',x1-.07,-2.2,cz+4,.16,.1,undefined,0,half);
    // Pit floor: the model's slate base, squared off at two metres.
    box(slate,cx,y-.25,cz,w,.5,d);
    for(let u=2;u<w;u+=2)box('#6c6a62',x0+u,y+.004,cz,.03,.012,d);
    for(let v=2;v<d;v+=2)box('#6c6a62',cx,y+.004,z0+v,w,.012,.03);
    // Brass edging and the kerb stones left standing at the lip.
    box(brass,cx,.07,z0-.05,w+.2,.07,.1,metal); box(brass,cx,.07,z1+.05,w+.2,.07,.1,metal);
    box(brass,x1+.05,.07,cz,.1,.07,d,metal);
    // The chamber's concrete box, in section: walls, footing and the shop
    // floor above on steel joists. Cut concrete is left pale.
    for(const s of sides){
      box('#8d8a80',x0-5.35,base+3.6,zc+s*8.3,10.7,8.4,.6);
      box(cut,x0+.02,base+3.56,zc+s*8.3,.05,8.32,.6);
    }
    box('#8d8a80',x0-10.4,base+3.6,zc,.6,8.4,17.2);
    box('#8d8a80',x0-5.3,-.37,zc,10.6,.66,17.2);
    box(cut,x0+.02,-.2,zc,.05,.36,17.2);
    box('#b0a48c',x0+.02,-.54,zc,.05,.32,17.2);
    for(let j=-8;j<=8;j++)box(iron,x0+.035,-.54,zc+j,.05,.3,.16,metal);
    box(cut,x0+.02,y-.31,zc,.05,.38,17.2);
    at(x0-.02,base,zc,half,()=>{
      box('#524f45',0,0,-5,16,.24,10);
      box('#243034',0,7.56,-5,16,.32,10);
      box(tile,0,3.8,-9.91,16,7.6,.28);
      for(let i=-7;i<=7;i++)box('#b3b8ad',i,.126,-5,.024,.02,10);
      for(let j=1;j<10;j++)box('#b3b8ad',0,.126,-j,16,.02,.024);
      for(const s of sides){
        box(steel,7.94*s,3.75,-5,.22,7.58,10);
        box('#182630',s*7.72,3.75,-.16,.36,7.6,.36,metal);
        for(let i=0;i<4;i++){
          cyl(i%2?brass:steel,7.14*s,2.49,-2.7-i*1.26,.21,5,metal);
          for(const y of [.8,3,4.55])cyl(iron,7.14*s,y,-2.7-i*1.26,.27,.11);
        }
        // Flanking generator banks and instrument desks.
        for(let i=0;i<3;i++){
          const x=s*(4.2+i*.94);
          box(steel,x,1.49,-6.1,.88,2.78,1,metal);
          for(let j=0;j<6;j++)box(iron,x,1.45+j*.14,-5.57,.71,.06,.07);
          cyl(bone,x,2.49,-5.55,.21,.09,lit,half);
          box(red,x,2.49,-5.49,.03,.29,.05,undefined,0,0,.52);
        }
        box('#34484a',s*4.84,.74,-2.37,3.52,1.22,1.04);
        box(zinc,s*4.84,1.48,-2.4,3.62,.17,1.18,metal,.27);
        for(let j=0;j<14;j++)
          cyl(j%3?'#ffc14e':'#eb5642',s*(3.39+j*.22),1.57,-2.21,.06,.075,lit);
        for(let i=0;i<2;i++){
          const x=s*(2.55+i*3.8);
          box(iron,x,6.84,-4.4,2.74,.23,.86);
          box('#fff3c9',x,6.72,-4.4,2.57,.09,.74,lit);
          rod(steel,[x,6.89,-4.4],[x,7.51,-4.4],.036);
        }
      }
      // Cantilevered viewing gallery, glazed observation booth and railings.
      box(steel,0,3.55,-8.01,15.7,.42,3.8);
      box('#1d343b',0,5.46,-8.42,15.5,3.18,1.7,glass);
      for(let i=-7;i<=7;i++) {
        box('#607c7a',i,5.53,-7.51,.1,3.2,.14,metal);
        box(iron,i,4.24,-6.17,.05,1.1,.06);
        box('#dfc18d',i,6.63,-7.49,.79,.093,.05,lit);
      }
      for(const y of [4.25,4.78])box(brass,0,y,-6.17,15.7,.062,.07,metal);
      sign('S. S. R.    •    OBSERVATION',0,5.99,-7.37,5.8,.66,'#223438');
      for(const y of [.23,7.44])box('#1d2b31',0,y,-.14,15.8,.26,.28);
      // Ribbed steel pressure vessel on a circular dais. The two shells
      // part around the luminous core, fed by converging copper conductors.
      for(const [y,r,h,col] of [[.24,2.36,.26,steel],[.47,1.92,.23,zinc],[.68,1.5,.23,iron]])
        cyl(col,0,y,-2.98,r,h,metal);
      at(0,.8,-2.97,0,()=>{
        oval(zinc,0,1.92,0,1.08,2.23,.8,metal);
        oval('#17272e',0,1.93,.26,.91,2.04,.78,metal);
        oval(blue,0,1.92,.49,.51,1.74,.65,lit);
        for(const s of sides){
          oval('#91a3a5',s*.73,1.85,.71,.4,1.84,.48,metal);
          box(brass,s*.63,1.93,1.14,.088,2.78,.105,metal);
          cyl(steel,s*1.31,1.98,.03,.2,3.1,metal);
          for(let j=0;j<5;j++) {
            const y=.96+j*.49;
            cyl(j===2?brass:zinc,s*1.31,y,.03,.28,.16,metal);
            rod(steel,[s*.87,y,.68],[s*1.39,y,.04],.116,metal);
          }
          rod(brass,[s*1.3,3.5,0],[s*.4,4.19,0],.11,metal);
          for(const j of [0,1]){
            const x=s*(2.16+j*.37);
            rod(oak,[s*1.28,1+j,.02],[x,-.45,-.55],.085,metal);
            rod(oak,[x,-.45,-.55],[s*5,-.58,-2],.08,metal);
          }
        }
      },-.14);
      // An overturned stool and a spill of papers by the apparatus.
      at(-3.42,.54,-1.08,.63,()=>{
        cyl(oak,0,0,0,.42,.16,metal,half);
        for(const x of [-.26,.26])for(const y of [-.24,.24])
          rod(steel,[x,y,0],[x*1.2,y*1.31,-.85],.039,metal);
      });
      for(let i=0;i<6;i++)box(bone,2.76+.49*i,.147,-.77+Math.sin(i)*.34,.28,.01,.37,undefined,0,i);
      // Empty vial socket on the specimen tray.
      box(bone,4.05,1.3,-1.65,1.08,.09,.52);
      for(let i=0;i<5;i++){
        const x=3.65+i*.2;
        cyl(iron,x,1.364,-1.63,.076,.049);
        if(i!==4)cyl('#547b8a',x,1.49,-1.63,.06,.24,glass);
      }
    });
    A.finish();
    for(const [lx,ly,lz,color,intensity] of [[0,3.66,-.4,'#67d9ff',9],[-4.65,4.66,-3.35,'#ffba6d',5],
      [4.65,4.66,-3.35,'#ffba6d',5]]) {
      const light=new T.PointLight(color,intensity,8,1.45);
      light.position.copy(V(x0+lz,base+ly,zc-lx).applyMatrix4(origin)); S.add(light);
      if(!lx)S.up(t=>{light.intensity=9+.6*Math.sin(t*3);});
    }
  }

  function streets(S,A,origin) {
    const {at,box,cyl,oval,rod,cone,metal,lit,sign}=A;
    const cobble=masonry(true);
    const wide=FORE[2]-FORE[0], long=FORE[3]-FORE[1];
    const road=new T.Mesh(new T.PlaneGeometry(wide,long),cobble);
    cobble.map.repeat.set(wide/3.04,long/3.04);
    road.rotation.x=-half; road.position.set((FORE[0]+FORE[2])/2,.034,(FORE[1]+FORE[3])/2-ZS);
    road.applyMatrix4(origin);
    road.receiveShadow=true; S.add(road);
    // Rings and slotted covers in the cartway.
    function cover(x,z){
      cyl('#494746',x,.052,z,.47,.03,metal);
      cyl(iron,x,.07,z,.409,.02);
      for(let j=-3;j<=3;j++)box('#5a5b54',x,.083,z+j*.092,.68-Math.abs(j)*.063,.011,.037,metal);
    }
    for(let i=-6;i<=6;i++)cover(-5.53,14+i*23);
    for(const x of [22,48,88,112,160,184])for(const z of [-158,-79,0,79])cover(x,z+.8);
    for(const x of AVE)for(const z of [-120,-52,44,112])cover(x-.6,z);
    // Two pairs of recessed rails, with steel lips and a dark flangeway.
    for(const track of [-7.27,-3.66])for(const s of sides){
      const x=track+s*.718;
      box(iron,x,.05,-7,.185,.045,long);
      box(zinc,x+s*.044,.083,-7,.078,.029,long,metal);
    }
    for(let j=-64;j<=58;j++){
      const z=2.6*j;
      box('#938471',-11.48,.118,z,2.85,.17,2.58);
      box('#b09e86',-10.01,.146,z,.25,.206,2.58);
    }
    // Flagged pavements round every block, kerb stones on the street side.
    function flags(xa,xb,za,zb,kerb) {
      const along=xb-xa>zb-za, len=along?xb-xa:zb-za, n=Math.max(1,Math.round(len/2.6)), p=len/n;
      for(let i=0;i<n;i++){
        const t=(i+.5)*p, x=along?xa+t:(xa+xb)/2, z=along?(za+zb)/2:za+t;
        box(i%2?'#a49c8a':'#a29a87',x,.119,z,along?p-.02:xb-xa,.18,along?zb-za:p-.02);
        if(kerb==='n')box('#ccbaa0',x,.12,za-.12,p,.205,.28);
        if(kerb==='s')box('#ccbaa0',x,.12,zb+.12,p,.205,.28);
        if(kerb==='w')box('#b8ab99',xa-.1,.126,z,.24,.218,p);
        if(kerb==='e')box('#b8ab99',xb+.1,.126,z,.24,.218,p);
      }
    }
    BX.forEach(([x0,x1],c)=>BZ.forEach(([z0,z1],r)=>{
      const west=c?3.5:2.22, east=c<2?3.5:0;
      flags(x0-west,x1+east,z0-3.15,z0,'n');
      flags(x0-west,x1+east,z1,z1+3.15,'s');
      flags(x0-west,x0,z0,z1,'w');
      // The pavement beside the shop went with the excavation.
      if(east)flags(x1,x1+east,z0,c===1&&r===1?PIT.z0:z1,'e');
    }));
    function lamp(x,z) {
      cyl(iron,x,2.51,z,.083,4.85,metal);
      for(const [y,r,h] of [[.33,.29,.27],[.79,.17,.69],[1.17,.22,.12],[4.43,.17,.17],[4.64,.32,.15],[5.36,.43,.1]])
        cyl(iron,x,y,z,r,h,metal);
      cyl('#ecd5a4',x,5.02,z,.265,.61,lit);
      cyl(iron,x,5.57,z,.43,.36,metal,0,0,cone);
      oval(iron,x,5.78,z,.075,.11,.075);
      for(const s of sides)for(const a of sides)rod(iron,[x+s*.14,4.68,z+a*.14],[x+s*.27,5.31,z+a*.27],.028);
    }
    for(let i=-6;i<=6;i++)lamp(-10.56,i*23-6.7);
    for(const [x0,x1] of BX)for(const z of [-158,-79,0,79]){
      lamp(x0+3.2,z-4.91); lamp(x1-3.2,z+4.91);
      if(!z)lamp((x0+x1)/2,z-4.91);
    }
    for(const x of AVE)for(const [z0,z1] of BZ)lamp(x+5,(z0+z1)/2+9);
    // Sag the paired telephone lines between insulators.
    const wires=[];
    const poles=[-146,-120,-96,-62,-36,-10,12,38,62,96,120,146];
    poles.forEach((z,j)=>{
      const span=poles[j+1]-z;
      cyl('#654029',-.65,4.97,z,.135,9.83);
      for(const y of [8.56,9.45]){
        box(oak,-.65,y,z,3.38,.156,.18);
        for(const dx of [-1.46,-.86,.86,1.46]){
          const x=dx-.65;
          cyl('#466961',x,y+.17,z,.092,.27);
          if(span)for(let k=0;k<12;k++){
            const p=u=>[x,y+.26-2.42*u*(1-u),z+u*span];
            wires.push([...p(k/12),...p((k+1)/12)]);
          }
        }
      }
      box(oak,-4.28,7.34,z,7.5,.098,.098);
      for(const x of [-7.27,-3.66])if(span)wires.push([x,7.24,z,x,7.24,z+span]);
    });
    const wire=K.lines(S,wires,'#251d19',.88,false); wire.applyMatrix4(origin);
    at(-.62,0,-10,0,()=>sign('PIER  13',0,3.25,.23,1.91,.47,paint));
    // Storm drains, cast-iron hydrants and mooring hardware.
    function hydrant(x,z){
      cyl(red,x,.66,z,.163,.87,metal);
      oval(red,x,1.09,z,.198,.166,.198,metal);
      cyl(iron,x,.74,z,.102,.56,metal,0,half);
    }
    for(const [x0,x1] of BX)for(const z of [-158,-79,0,79])hydrant(x1-8,z-4.95);
    for(let j=-7;j<7;j++){
      const z=j*18+4.7;
      box(iron,-9.54,.057,z,.49,.033,.87);
      for(let i=-4;i<=4;i++)box('#5f625e',-9.54,.077,z+i*.086,.49,.02,.024);
      cyl(red,-10.64,.66,z,.163,.87,metal);
      oval(red,-10.64,1.09,z,.198,.166,.198,metal);
      cyl(iron,-10.64,.74,z,.102,.56,metal,0,half);
    }
  }

  function traffic(A) {
    const {at,box,oval,cyl,metal,enamel,glass,sign}=A;
    function wheel(x,y,z){
      cyl('#151719',x,y,z,.416,.245,undefined,0,half);
      cyl(bone,x,y,z,.313,.26,undefined,0,half);
      cyl(iron,x,y,z,.238,.28,metal,0,half);
      oval(zinc,x,y,z,.173,.186,.186,metal);
    }
    function sedan(x,z,angle,col,taxi=false,whole=false) {
      at(x,.086,z,angle,()=>{
        // Separate pontoon fenders, high hood, split windshield and chrome.
        box(iron,0,.44,0,1.68,.24,4.58);
        box(col,0,.79,0,1.72,.57,4.18,enamel);
        oval(col,0,.91,-1.55,.92,.44,.83,enamel);
        oval(col,0,1,1.37,.72,.39,1.06,enamel);
        box('#22373b',0,1.38,-.36,1.59,.66,2.08,glass);
        box('#506269',0,1.42,.77,1.55,.59,.1,glass,-.39);
        box(zinc,0,1.42,.831,.048,.62,.065,metal,-.39);
        oval(col,0,1.73,-.37,.922,.244,1.37,enamel);
        box(col,0,1.709,-.41,1.68,.12,2.05,enamel);
        box(col,0,1.37,-1.52,1.55,.66,.24,enamel,.51);
        for(const s of sides){
          box(zinc,0,.47,s*2.39,2.056,.147,.154,metal);
          box(iron,s*.92,.46,0,.31,.099,2.46);
          for(const dz of [-1.31,-.33,.623])box(col,s*.798,1.39,dz,.098,.707,.11,enamel);
          for(const a of sides) {
            const bent=taxi&&!whole&&a>0&&s<0;
            oval(col,s*.835,bent?.81:.76,a*1.52,.351,.384,bent?.545:.863,enamel);
            if(!bent)wheel(s*.96,.42,a*1.51);
          }
          box(zinc,s*.894,1.13,-.1,.055,.052,3.05,metal);
          for(const dz of [-1.05,-.11])box(zinc,s*.895,1.01,dz,.078,.05,.24,metal);
          cyl(zinc,s*.82,.848,2.23,.197,.17,metal,half);
          cyl(bone,s*.82,.848,2.325,.156,.04,enamel,half);
          oval(red,s*.79,.78,-2.228,.097,.116,.056);
          if(taxi)for(let j=0;j<18;j++)for(let a=0;a<2;a++)
            box((j+a)%2?iron:bone,s*.869,.866+a*.1,j*.105-.91,.021,.104,.106);
        }
        box(iron,0,.875,2.346,.89,.71,.093);
        for(let j=-5;j<=5;j++)box(zinc,j*.078,.875,2.421,.038,.682,.066,metal);
        if(taxi) {
          sign('TAXI',0,2.08,-.21,.85,.305,'#ffbd32',iron,'Arial',false);
          if(!whole){
            box(col,.09,1.56,1.79,1.34,.11,1.58,enamel,-.57,.1,-.15);
            box(zinc,-.58,.4,2.54,1.36,.16,.19,metal,0,.31,-.17);
          }
        }
      },taxi&&!whole?.087:0,taxi&&!whole?.098:0);
    }
    // The still is the start of the chase: the cab is whole and pulling away from the shop, rubber laid from the kerb.
    if(K.still){
      sedan(108,-1.3,-half-.07,'#f9ad22',true,true);
      for(const s of sides)for(let i=0;i<16;i++)
        box(i%3?'#4b4843':'#5b5853',111.2+i*.62,.044,-1.3+s*.8-i*i*.011,.66,.012,.17,undefined,0,i*.022);
    }
    sedan(K.still?-40:-7.67,K.still?-400:-2.18,-.84,'#f9ad22',true);
    at(-8.71,.17,1.8,0,()=>wheel(0,0,0),0,half);
    for(let i=0;i<15;i++)box(i%2?zinc:iron,-6.37+Math.sin(i)*1.5,.071,.36+Math.cos(i)*1.3,.115,.053,.235,metal,0,i);
    // Two arcs of rubber behind the cab, fading into the paving.
    for(const s of sides)for(let i=0;i<14;i++){
      const t=i*.48;
      box(i<7?'#484540':'#5b5853',-7.29+s*.83+t*.49-t*t*.046,.044,-2.9-t,.16,.012,.51,undefined,0,-.49+t*.092);
    }
    sedan(-6.59,5.63,-.41,'#14181e');
    // The cab's door, torn off on the way down the street, and its tyre marks.
    box('#f9ad22',9.4,.13,1.7,1.05,.09,.95,enamel,0,.7);
    box('#22373b',9.55,.185,1.45,.6,.02,.42,glass,0,.7);
    for(const s of sides)for(let i=0;i<22;i++)
      box(i%3?'#4b4843':'#5b5853',4+i*1.9,.044,-1.2+s*.8-Math.sin(i*.33)*.5,1.5,.012,.16);
    const colors=['#722b23','#173631','#293748','#43322c','#74624e','#14181e','#5c5f5a'];
    const R=rng(66); let n=0;
    const park=(x,z,a)=>sedan(x,z,a,colors[n++%7]);
    for(let j=0;j<15;j++)if(j%3!==1)park(-8.67,-13-j*9.2,PI);
    for(let j=0;j<8;j++)if(j%3)park(-2.44,32+j*11,0);
    // Cars at the kerb on the shop street, fewer on the side streets.
    for(const [x0,x1] of BX)for(const z of [-158,-79,0,79])for(const s of sides)
      for(let x=x0+7;x<x1-6;x+=7.4)if(R()<(z?.2:.62)&&!(K.still&&!z&&x>106&&x<127))park(x,z+s*3.2,s*half);   // (the still's camera stands at this kerb)
    for(const x of AVE)for(const [z0,z1] of BZ)for(let z=z0+8;z<z1-7;z+=7.6)
      if(R()<.3&&!(x>100&&z>PIT.z0-12&&z<0))park(x+3.3,z,0);
    for(let i=0;i<6;i++)if(i!==3)park(LOT.x0+4+i*3.4,LOT.z0+5,0);
    for(let i=0;i<3;i++)park(LOT.x0+5.5+i*3.6,LOT.z1-12,PI);
  }

  function port(A) {
    const {at,box,cyl,oval,rod,sign,metal,glass,cone}=A, R=rng(128);
    const timber=['#885e40','#916844','#795639','#976e4e','#a37d54'];
    function crate(x,z,y=.29) {
      box('#a1784f',x,y+.53,z,1.23,1.06,1.15);
      for(const s of sides){
        for(const a of sides){
          box(oak,x+s*.54,y+.53,z+a*.575,.119,1.068,.083);
          box('#bf9464',x,y+.53+s*.47,z+a*.575,1.25,.12,.081);
        }
        box(oak,x,y+.53,z+s*.601,1.45,.122,.048,undefined,0,0,.64);
      }
    }
    function pier(z,n,wide,len){
      const w=wide?19:10;
      box('#3a2821',-13-len/2,-.13,z,len,.55,w-.39);
      for(let j=0;j<len*4;j++){
        const x=-13-(j+.5)/4;
        box(timber[Math.floor(R()*5)],x,.21,z,.239,.154,w);
        if(j%14===2)for(const s of sides) {
          const u=z+s*(w/2-.17);
          cyl('#513727',x,-.93,u,.275,3.46);
          cyl(iron,x,.56,u,.292,.151,metal);
          cyl('#997755',x,.824,u,.236,.045);
          if(j%42===2){
            cyl(iron,x,.63,u-s*.73,.14,.74,metal);
            cyl(iron,x,.96,u-s*.73,.237,.131,metal);
          }
        }
      }
      for(const s of sides)box('#402a1f',-13-len/2,-.43,z+s*w/2,len,.27,.2);
      if(wide){
        const x=-18-len*.4;
        box('#883f2c',x,3.52,z,len*.8,6.49,14);
        for(let j=0;j<Math.floor(len*.8/7);j++){
          const u=-22-j*7;
          for(const s of sides){
            box(iron,u,2.42,z+s*7.04,5.52,4.31,.19);
            for(let i=0;i<12;i++)box('#53605f',u,.49+i*.339,z+s*7.15,5.23,.303,.12);
            box('#c7b696',u,4.86,z+s*7.19,5.79,.29,.41);
            box('#283e43',u,5.75,z+s*7.04,5.27,.92,.16,glass);
            for(let i=-3;i<=3;i++)box(iron,u+i*.74,5.75,z+s*7.14,.068,.98,.14);
          }
        }
        for(const s of sides)box('#3a4144',x,7.75,z+s*3.69,len*.8+1,.23,7.91,metal,s*.29);
        for(let i=0;i<15;i++)box('#883f2c',x,6.81+i*.133,z,len*.8,.14,13.49-i*.904);
        at(-17.89,0,z,half,()=>{
          box(iron,0,2.41,0,6,4.54,.17);
          sign('BROOKLYN   •   PIER  '+n,0,5.57,.17,12,1.35,'#35413f');
        });
        for(let j=0;j<8;j++)crate(-20-1.37*j,z+8.23);
      }else{
        for(let j=0;j<7;j++)crate(-26-j*1.29,z-3);
        for(let j=0;j<3;j++)crate(-27-j*1.32,z-3,1.35);
        for(let j=0;j<6;j++){
          const x=-23-j*1.3;
          cyl(oak,x,.88,z+3.62,.42,1.2);
          for(let k=0;k<3;k++)cyl(iron,x,.44+.42*k,z+3.62,.435,.065,metal);
        }
      }
    }
    pier(2.6,13,false,43);
    pier(-65,12,true,81); pier(51,14,true,73); pier(109,15,true,83); pier(-123,11,true,76);
    // Pier 13's gateway on the bulkhead: stone posts and an iron sign bridge.
    for(const s of sides){
      box(limestone,-12.3,2.1,2.6+s*4.4,.95,4.2,.95);
      box('#8f7b60',-12.3,4.32,2.6+s*4.4,1.2,.24,1.2);
      box(iron,-12.3,1.2,2.6+s*6.6,.12,2.4,3.4,metal);
    }
    box(iron,-12.3,4.9,2.6,.2,.3,9.4,metal);
    at(-12.18,0,2.6,half,()=>sign('PIER   13',0,5.5,0,5.6,.9,'#35413f'));
    for(let j=0;j<6;j++)crate(-12.14,10+j*1.29,.22);
    // Torn-open one-man craft, already resting on the timbers.
    at(-18.84,.29,3.42,1.29,()=>{
      const hull='#334345';
      oval(hull,0,1.01,0,1.08,1.04,3.94,metal);
      for(const z of [-2.47,-1.46,-.43,.57,1.59,2.54]){
        const r=Math.sqrt(1-(z/3.94)**2);
        cyl('#70766a',0,1.01,z,r*1.09,.077,metal,half);
      }
      box(iron,0,1.87,-.26,1.23,.68,1.83,metal);
      cyl('#878c79',0,2.3,-.25,.754,.23,metal);
      cyl('#0d191b',0,2.42,-.25,.611,.04);
      at(.73,2.94,-.25,0,()=>{
        cyl(hull,0,0,0,.707,.139,metal,0,half);
        cyl(brass,-.1,0,0,.38,.087,metal,0,half);
      },0,-.24);
      for(const s of sides){
        box(hull,s*1.09,1,-2.55,1.52,.125,1.02,metal,0,s*.24);
        for(let j=0;j<3;j++){
          cyl(brass,s*.646,1.89,-.91+j*.61,.199,.124,metal,0,half);
          cyl('#172a33',s*.723,1.89,-.91+j*.61,.13,.053,glass,0,half);
        }
      }
      box(hull,0,1.55,-3.14,.17,1.48,1.05,metal,.33);
      cyl(zinc,.29,2.51,-1.04,.079,1.37,metal);
      cyl(iron,.29,3.16,-.86,.124,.47,metal,half);
      for(let j=0;j<3;j++)at(0,1,-3.98,0,()=>oval(brass,0,.36,0,.14,.41,.07,metal),0,j*2*PI/3);
    });
    function freighter(x,z,angle,name){
      at(x,-1.46,z,angle,()=>{
        // Loft the hull through progressively narrower bow and stern stations.
        for(const [y,h,c,r] of [[-.44,2.64,red,.93],[2.77,3.84,'#202a30',1],[4.81,.34,bone,1.01]])
          A.hull(c,y,h,r);

        box('#6e5139',0,5.04,0,12.86,.21,56);
        for(let i=0;i<3;i++){
          box('#d0c2a2',0,6.38+i*2.14,-5,11-i,2.53,12-i*2);
          box(tar,0,7.46+i*2.14,-5,11.64-i,.24,12.59-i*2);
          for(let j=-3;j<=3;j++){
            for(const s of sides)box(iron,s*(5.53-i*.5),6.85+i*2.14,-5+j, .13,.69,.73);
            box(iron,j,6.85+i*2.14,1.05-i,.73,.67,.16);
          }
        }
        for(const s of sides)at(s*6.614,3.57,13,s*half,()=>sign(name,0,0,0,9,1.17,null,bone,'Arial'));
        cyl('#ae4223',0,13,-6,1.86,6);
        cyl(iron,0,16,-6,1.89,1.94);
        for(const s of sides){
          const u=s*21;
          box('#785c46',0,5.8,u-5,8.45,1.34,7.24);
          cyl('#ac7844',0,13.98,u,.282,18);
          box(oak,0,20,u,9,.17,.22);
          for(const a of sides){
            rod('#b7844b',[0,6,u],[a*4.42,15.14,u+10*a],.193);
            rod(iron,[0,21.7,u],[a*4.42,15.14,u+10*a],.046);
            rod(iron,[0,21.7,u],[a*5,5,u-13*s],.042);
            oval('#c8ae83',a*5.18,8.28,-11,1.02,.78,3.87);
          }
        }
      });
    }
    // Short harbour tug between the inner ends of the piers.
    at(-36,-1.46,-29,1.24,()=>{
      for(const [y,r,h,col] of [[.21,3.19,1.82,'#662a21'],[1.61,3.38,1.24,iron],[2.33,3.47,.18,oak]]){
        box(col,0,y,0,r*2,h,13);
        for(const s of sides)cyl(col,0,y,6.5*s,r,h);
      }
      box('#af512a',0,3.44,.94,4.93,2.14,7.89);
      box(bone,0,4.54,.95,5.16,.21,8.16);
      box('#e4bd83',0,5.65,2.84,4.46,2.12,3.45);
      box(iron,0,6.78,2.84,5.02,.22,3.87);
      cyl(iron,0,6.41,-1.16,1.13,4.67);
      cyl('#c45330',0,7.58,-1.16,1.16,.7);
      cyl(iron,0,8.69,-1.16,1.23,.22);
      cyl(oak,0,8.44,4.11,.09,4.11);
      rod(iron,[0,10.49,4.11],[0,2.34,8.61],.037);
      for(const s of sides) {
        for(let j=-2;j<=2;j++) {
          cyl(iron,s*3.44,1.66,j*2.63,.76,.34,undefined,0,half);
          cyl('#674633',s*3.63,1.66,j*2.63,.39,.08,undefined,0,half);
          box('#203237',s*2.48,3.57,1+j*1.37,.07,.71,.78,glass);
          box('#203237',j*.82,5.87,2.84+s*1.74,.71,.98,.06,glass);
        }
        for(let j=-1;j<=1;j++)box('#203237',s*2.25,5.87,2.84+j*.947,.08,.98,.82,glass);
        rod(bone,[s*3,3.29,-6.7],[s*3,3.29,6.7],.042);
        for(let i=-6;i<=6;i+=2)box(bone,s*3,2.85,i,.055,1,.055);
      }
    });
    freighter(-98,-26,.39,'HUDSON');
    freighter(-71,77,half,'ATLANTIC');
    freighter(-228,-127,1.1,'EMPIRE');
  }

  // The shop street at the frozen moment (model coordinates: x along the street toward the avenue, z across it).
  function stillStreet(S,D,world) {
    const fig=(kind,x,y,z,ry,o)=>{const [u,v,w]=world(x,y,z); try{return window.CH.figure(S,kind,u,w,{y:v,ry:ry-D.angle,...o});}catch(e){return null;}};
    // Rogers: characters.js's own figure in a white T-shirt, heroic build; khaki trousers, bare feet.
    const steve=fig('civilian',116,.09,-.1,-half+.05,{pose:'run',outfit:'casual',build:'heroic',scale:1.05,phase:1.1});
    if(steve&&steve.rig){
      const SK=['#d6956e','#704634','#bf805d','#e7b990'], re=new Map();
      const paintAll=(parts,col)=>parts.forEach(g=>g&&g.traverse(o=>{ if(!o.isMesh||!o.material||!o.material.color)return;
        const k=o.material.uuid+col; if(!re.has(k)){const m=o.material.clone(); m.color.set(col); m.map=null; re.set(k,m);} o.material=re.get(k); }));
      let skin='#e7b990'; steve.traverse(o=>{ if(o.isMesh&&o.material&&o.material.color){const h='#'+o.material.color.getHexString(); if(SK.includes(h))skin=h;} });
      const r=steve.rig, arr=v=>Array.isArray(v)?v:v?[v]:[];
      const legM=new Set(); [...arr(r.legs),...arr(r.knees)].forEach(g=>g&&g.traverse(o=>{ if(o.isMesh)legM.add(o.material); }));
      const rest=[]; steve.traverse(o=>{ if(o.isMesh&&legM.has(o.material))rest.push(o); });
      paintAll(rest,'#a8926a'); paintAll(arr(r.feet),skin);
    }
    if(!window.STK)return;
    const k=STK.kit(S,{seed:1943}), rnd=k.rnd;
    k.push(0,0,0,-D.angle); k.push(0,0,ZS);
    // the shop door: glass out across the flags, smoke rolling out under the sign
    k.push(0,.22,0); k.shards(119.6,-6.2,2.6,120,'#cfe0e2'); k.shards(117.2,-5.6,1.4,40,'#cfe0e2'); k.papers(116,-5,4,26); k.pop();
    k.papers(112,0,7,30);
    for(let i=0;i<14;i++)k.box('matte',k.pick(['#895331','#5d4034','#edd9ad']),118.2+rnd(3.4),.24,-6.6+rnd(2.2),rnd(.15,.7),.03,rnd(.05,.2),rnd(6));
    // what the chase has already knocked over: a fruit stand's crates, a hat, a dropped case, a bicycle down
    k.push(109.5,.22,-5.4,.5); k.crate(0,0,0); k.pop(); k.push(110.4,.22,-4.7,1.9,1,0,1.35); k.crate(0,0,0); k.pop();
    for(let i=0;i<18;i++)k.ball('paint',k.pick(['#b8321f','#c9a227','#7d9a3a']),109.6+rnd(-1.6,2.2),.1+(i%4?0:.13),-4+rnd(-.6,1.6),.05);
    k.cyl('matte','#3a332c',118.6,.1,1.2,.15,.11,12); k.cyl('matte','#3a332c',118.6,.09,1.2,.24,.02,12);
    k.push(116.8,.22,-4.4,2.2,1,0,1.4); k.bike(0,0,0); k.pop();
    k.pop(); k.pop();
    const sm=world(119.6,2.2,-6.6); k.plume(sm[0],sm[1],sm[2],10,{n:16,size:2.4,shade:.22,wind:[.1,.3]});
    const d1=world(118.6,0,-5.4); k.dust(d1[0],d1[2],2.6,12,{y:.8,h:2.6,size:2.4,shade:.4,alpha:.3});
    // passers-by: thrown clear of the cab, ducking, turning to look; an agent down at the door
    const P=(x,z,ry,o)=>{const q=world(x,(o&&o.yy)||.22,z); return k.person(q[0],q[2],ry-D.angle,{y:q[1],...o});};
    P(118.3,-5.2,1.2,{pose:'crouch',outfit:'tailored'});
    P(121.2,-5.6,-2.2,{pose:'crouch',outfit:'tailored'}); P(116.2,-6.2,-1.9,{pose:'run',outfit:'uniform'});
    P(111.2,-5.6,.9,{pose:'crouch',outfit:'tailored'}); P(108.2,-5.2,-.6,{pose:'gesture',outfit:'uniform'});
    P(106.3,-5.9,2.4,{pose:'watch',outfit:'tailored'}); P(113.4,-6.4,2.8,{pose:'gesture',outfit:'tailored'});
    P(104.4,5.4,-2.1,{pose:'watch',outfit:'uniform'}); P(109.8,5.8,-2.6,{pose:'crouch',outfit:'tailored'}); P(113.5,-4.9,.4,{pose:'run',outfit:'tailored'}); P(111.8,2.6,-1.9,{pose:'run',outfit:'tailored',yy:.09});
    P(99.5,-5.3,1.6,{pose:'run',outfit:'tailored'}); P(96,5.2,-1.2,{pose:'watch',outfit:'tailored'}); P(123.6,-5.1,-1.4,{pose:'run',outfit:'uniform'});
    k.finish('Rebirth street, still');
    STK.hold(S);
  }

  SC.rebirth.data='rebirth43';
  SC.rebirth.build=async function (S,D) {
    S.camPlanned = true;
    const origin=new T.Matrix4().makeRotationY(-D.angle).multiply(new T.Matrix4().makeTranslation(0,0,ZS));
    const world=(...p)=>V(...p).applyMatrix4(origin).toArray();
    await district(S,D,origin);
    await SC._h.pause();
    const model=workshop(S,origin);
    await SC._h.pause();
    block(S,model,origin);
    await SC._h.pause();
    streets(S,model,origin);
    await SC._h.pause();
    traffic(model);
    port(model);
    await SC._h.pause();
    model.finish();
    await SC._h.pause();
    laboratory(S,origin);
    await SC._h.pause();
    if(window.CH) {
      for(const [x,y,z,ry,pose] of [[-4.74,.09,-.68,-.38,'run'],[-11.71,.22,-4.22,1.32,'stand'],
        [15.28,.22,-5.16,-1.67,'stand'],[116.5,.22,-5.4,.4,'stand'],[121.8,.09,-1.6,-1.5,'run'],
        [140.4,.22,-12.5,-1.3,'stand'],[104,.22,5.6,2.6,'stand']]){
        const [u,v,w]=world(x,y,z);
        if(K.still&&pose==='run'&&x>100)continue;
        window.CH.figure(S,'civilian',u,w,{y:v,ry:ry-D.angle,pose});
      }
      if(K.still)stillStreet(S,D,world);
    }
    const label=(text,...p)=>S.label(text,...world(...p));
    label('Antique shop',PIT.x0-6.5,15.2,-8);
    label('S.S.R. • Vita-Ray chamber',PIT.x0+1,-3.4,-17.6);
    label('Pier 13',-12.3,6.6,2.6);
    label('One-man sub',-18.84,3.69,3.42);
    label('Brooklyn waterfront',-11.7,2.2,-24);
    const compact=window.innerWidth<760;
    S.cam=compact ? cam(world(175.9,30,4.7),world(126.5,-1,-13),48)
      : cam(world(163,23.5,6.5),world(127.5,-1.5,-14),45);
    S.swing=.8;
    S.near=.22;
    S.frameAt=world;
    if(K.still){
      // Seconds after the shots: Rogers, barefoot in the T-shirt he was given, is off down the street after the
      // cab; smoke and glass at the shop door behind him. Seen from the far pavement, so the cut-away is out of frame.
      S.still=2; S.swing=0; S.maxPolar=PI*.7;
      const tall=innerWidth<innerHeight*.8;
      S.cam=tall ? cam(world(122.6,1.5,2.8),world(112,1.9,-.9),62) : cam(world(122.4,1.4,3.9),world(116.6,1.7,-1.5),50);
      S.orbit={az:[-.3,.35],dist:[.7,1.4],polar:[1.2,1.75]};
    }
  };
})();
