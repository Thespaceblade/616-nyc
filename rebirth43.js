// 616 NYC • Red Hook, 1943. A sectional model, in metres.
// Wharf coordinates: +x inland, +z along the bulkhead, y=0 at street level.
(() => {
  'use strict';
  const { T, std, rng, cv, tex, C } = K;
  const { base, cam, P } = SC._h;
  const PI = Math.PI, half = PI / 2, sides = [-1, 1];
  const V = (...p) => new T.Vector3(...p);
  const iron = '#292e2d', tar = '#393737', limestone = '#b69c7b', bone = '#edd9ad',
    brass = '#c78a42', oak = '#895331', paint = '#174941', red = '#882d21', zinc = '#839195';
  const white = '#ffffff';

  // One draw per geometry/finish, including rotated subassemblies (cars,
  // ships, shopfronts). Don't instance the distant city into the shadow pass.
  function workshop(S, origin, order = 0) {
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
        mesh.castShadow = !order && m!==lit;
        mesh.receiveShadow = !order;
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

  function district(S,D,origin) {
    // Reconstruct narrow upper shafts above the broad NYC footprint outlines.
    const far=[], near=[];
    for(const b of D.b){
      if (b[2][1] > -8500) near.push(b);
      else far.push(b[0]>650?[Math.round(b[0]*.53),...b.slice(1)]:b);
    }
    const sun = V(-.48,.84,.62).transformDirection(origin).toArray();
    P.rebirth43 = {...P.day, sky:{...P.day.sky,sun,near:70,far:5900,top:'#3977a4',fog:'#b7c7cf'},
      li:{...P.day.li,dir:sun,sun:2.25,hemi:1.03,sunCol:'#ffe4bb'},exp:.93};
    const B=base(S,{...D,b:near.concat(D.infill)},'rebirth43',{
      land:{land:'#716860',water:'#164851',rep:470,wy:-1.46},shadow:51,at:[0,4,0],lit:.06});
    const skyline=K.realCity(S,{b:far},{lit:.02});
    for(const group of [skyline.group,B.parts[0].group]) group.traverse(o=>{o.castShadow=false;});
    const crowns=new K.Batch(), roofs=new K.Batch();
    for(const b of D.b) {
      if (b[0]<=650 || b[2][1]>-8500) continue;
      const r=K.toPts(b[2]), h=b[0]/10, x=r.reduce((n,p)=>n+p[0],0)/r.length,
        z=r.reduce((n,p)=>n+p[1],0)/r.length;
      const width=Math.min(h*.22,Math.sqrt(Math.abs(K.area(r)))*.81);
      for(const [bottom,top,k] of [[.51,.68,1],[.68,.92,.77],[.92,1,.61]])
        crowns.box(x,z,width*k,width*k,h*bottom,h*(top-bottom),-.24,0,roofs);
      if(h>230){
        const spire=new T.Mesh(new T.CylinderGeometry(.45,width*.33,h>240?34:14,4),
          std(b[1]===1930?'#597a70':'#bfb6a8'));
        spire.position.set(x,h+(h>240?17:7),z); S.add(spire);
      }
    }
    S.add(crowns.mesh(K.facadeMat('deco',.02),false),roofs.mesh(std('#726d68'),false));
  }

  // Brickwork uses metre-scale UVs even when the plot widths change.
  function block(S,A,origin) {
    const {at,box,cyl,rod,sign,metal,glass,cone}=A, R=rng(1943);
    const brick=masonry(false), stock=['#a95435','#854536','#c28455','#783d30','#a36147','#bf6847'];
    const panes=['#213336','#48606a','#262425','#38484a','#403e37'];
    const pick=a=>a[Math.floor(R()*a.length)];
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
        ['LUNCHEONETTE','COFFEE  5¢','#823924'],['TAILOR','ALTERATIONS','#474135']
      ][no%6];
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
    flag.position.set(9,8.03,-5.97);flag.applyMatrix4(origin);
    flag.castShadow=flag.receiveShadow=true;S.add(flag);
    let start=1;
    [13,9,8,12,10,9,12,11,10,12,12,12].forEach((w,i)=>{
      const x=start+w/2,floors=[3,4,3,4,4,3][i%6],h=4.32+3.24*floors;
      const z=-7.6;
      walls(x,z-10,w-.035,h,20,stock[i%6]);
      at(x,0,z,0,()=>{
        facade(w,floors,i<6);
        shop(w,i);
        if(i%3!==2&&i<7)escape(i?0:1.48,floors);
        box(tar,0,h+.02,-10,w,.15,20);
        box('#734436',-w/2+.63,h+.87,-15,1.04,2,1.36);
        if(!i) at(-w/2,0,-10,-half,()=>{
          facade(20,floors,true);
          for(const a of [-7,-4,-1,2,5,8])box(iron,a,2,.04,1.9,2.78,.12);
          sign('ANTIQUES',4,2.42,.176,7.12,1.29,paint);
        });
      });
      if(i%4===1)tank(x,h,z-8);
      start+=w;
    });
    // Loft blocks behind the shops, plus the far curb of the freight yard.
    for(const z of [-44,-79,-114,83,124])for(let i=0;i<6;i++){
      const x=12+i*24, f=2+Math.floor(R()*3),h=4.32+3.24*f;
      walls(x,z-12,23.8,h,24,pick(stock));
      at(x,0,z,0,()=>{
        facade(24,f,false,true);
        for(const u of [-8,0,8]){
          box(iron,u,1.94,.07,5,3.88,.17);
          for(let j=1;j<10;j++)box('#615445',u,j*.39,.19,5,.057,.11);
        }
        if(!i)at(-12,0,-12,-half,()=>facade(24,f,true,true));
      });
      if(i%3===0)tank(x,h,z-9);
    }
  }

  function laboratory(S,origin) {
    // A section window, without a second camera, stencil buffer or a hole in
    // the harbour. After the street pass, push depth back only in the opening.
    // Preserve projected xy and let engine.js inject its log-depth chunks.
    const aperture=new T.Mesh(new T.PlaneGeometry(15.8,7.54),new T.ShaderMaterial({
      colorWrite:false,depthFunc:T.AlwaysDepth,
      vertexShader:`void main(){
        vec4 p=modelViewMatrix*vec4(position,1.0);
        gl_Position=projectionMatrix*vec4(p.xyz*(800.0/max(0.001,-p.z)),1.0);
      }`,
      fragmentShader:'void main(){gl_FragColor=vec4(0.0);}'
    }));
    aperture.position.set(9.65,-3.89,-6.65); aperture.applyMatrix4(origin);
    aperture.renderOrder=2; S.add(aperture);
    const A=workshop(S,origin,3),{at,box,cyl,oval,rod,sign,metal,lit,glass}=A;
    const tile='#82948c', steel='#506068', blue='#83eeff';
    at(9.65,-7.66,-6.65,0,()=>{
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
    for(const [x,y,z,color,intensity] of [[9.65,-4,-6.86,'#67d9ff',8],[5,-3,-10,'#ffba6d',4],[13,-3,-10,'#ffba6d',4]]) {
      const light=new T.PointLight(color,intensity,6,1.45);
      light.position.copy(V(x,y,z).applyMatrix4(origin)); S.add(light);
      if(x===9.65)S.up(t=>{light.intensity=8+.6*Math.sin(t*3);});
    }
  }

  function streets(S,A,origin) {
    const {at,box,cyl,oval,rod,cone,metal,lit,sign}=A;
    const cobble=masonry(true);
    const road=new T.Mesh(new T.PlaneGeometry(158,295),cobble);
    cobble.map.repeat.set(158/3.04,295/3.04);
    road.rotation.x=-half; road.position.set(66,.034,-7.5);road.applyMatrix4(origin);
    road.receiveShadow=true; S.add(road);
    // Rings and slotted covers in the cartway.
    for(let i=-6;i<=6;i++){
      const z=14+i*23;
      cyl('#494746',-5.53,.052,z,.47,.03,metal);
      cyl(iron,-5.53,.07,z,.409,.02);
      for(let j=-3;j<=3;j++)box('#5a5b54',-5.53,.083,z+j*.092,.68-Math.abs(j)*.063,.011,.037,metal);
    }
    // Two pairs of recessed rails, with steel lips and a dark flangeway.
    for(const track of [-7.27,-3.66])for(const s of sides){
      const x=track+s*.718;
      box(iron,x,.05,-7.5,.185,.045,295);
      box(zinc,x+s*.044,.083,-7.5,.078,.029,295,metal);
    }
    for(let j=-59;j<=53;j++){
      const z=2.6*j;
      box('#938471',-11.48,.118,z,2.85,.17,2.58);
      box('#b09e86',-10.01,.146,z,.25,.206,2.58);
      if(z<4&&z>-5)continue;
      box('#a29a87',.19,.115,z,2.22,.19,2.58);
      box('#b8ab99',-.94,.146,z,.21,.218,2.58);
    }
    for(let j=0;j<55;j++){
      const x=2.19+j*2.6;
      for(const z of [-5.84,5.84]){
        box('#a49c8a',x,.119,z,2.58,.18,2.84);
        box('#ccbaa0',x,.12,z*.741,2.58,.205,.28);
      }
    }
    function lamp(x,z) {
      cyl(iron,x,2.51,z,.083,4.85,metal);
      for(const [y,r,h] of [[.33,.29,.27],[.79,.17,.69],[1.17,.22,.12],[4.43,.17,.17],[4.64,.32,.15],[5.36,.43,.1]])
        cyl(iron,x,y,z,r,h,metal);
      cyl('#ecd5a4',x,5.02,z,.265,.61,lit);
      cyl(iron,x,5.57,z,.43,.36,metal,0,0,cone);
      oval(iron,x,5.78,z,.075,.11,.075);
      for(const s of sides)for(const a of sides)rod(iron,[x+s*.14,4.68,z+a*.14],[x+s*.27,5.31,z+a*.27],.028);
    }
    for(let i=-6;i<=4;i++)lamp(-10.56,i*23-6.7+(i>0?38:0));
    for(let i=0;i<6;i++) lamp(1.45+i*22,-4.91);
    // Sag the paired telephone lines between insulators.
    const wires=[];
    const poles=[-148,-120,-92,-64,-36,-8,54,82,110,138];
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
    at(-.62,0,-8,0,()=>sign('PIER  6',0,3.25,.23,1.91,.47,paint));
    // Storm drains, cast-iron hydrants and mooring hardware.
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
    function sedan(x,z,angle,col,taxi=false) {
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
            const bent=taxi&&a>0&&s<0;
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
          box(col,.09,1.56,1.79,1.34,.11,1.58,enamel,-.57,.1,-.15);
          box(zinc,-.58,.4,2.54,1.36,.16,.19,metal,0,.31,-.17);
        }
      },taxi?.087:0,taxi?.098:0);
    }
    sedan(-7.67,-2.18,-.84,'#f9ad22',true);
    at(-8.71,.17,1.8,0,()=>wheel(0,0,0),0,half);
    for(let i=0;i<15;i++)box(i%2?zinc:iron,-6.37+Math.sin(i)*1.5,.071,.36+Math.cos(i)*1.3,.115,.053,.235,metal,0,i);
    // Two arcs of rubber behind the cab, fading into the paving.
    for(const s of sides)for(let i=0;i<14;i++){
      const t=i*.48;
      box(i<7?'#484540':'#5b5853',-7.29+s*.83+t*.49-t*t*.046,.044,-2.9-t,.16,.012,.51,undefined,0,-.49+t*.092);
    }
    sedan(-6.59,5.63,-.41,'#14181e');
    const colors=['#722b23','#173631','#293748','#43322c','#74624e'];
    for(let j=0;j<15;j++)if(j%4!==1)sedan(-8.67,-13-j*9.2,PI,colors[j%5]);
    for(let j=0;j<12;j++)if(j%4!==2)sedan(21+j*9,-2.9,-half,colors[(j+2)%5]);
    for(let j=0;j<8;j++)sedan(-2.44,32+j*11,0,colors[j%5]);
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
    pier(2.6,6,false,43);
    pier(-65,4,true,81); pier(51,8,true,73); pier(109,10,true,83); pier(-123,2,true,76);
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

  SC.rebirth.data='rebirth43';
  SC.rebirth.build=function (S,D) {
    S.camPlanned = true;
    const origin=new T.Matrix4().makeRotationY(-D.angle);
    const world=(...p)=>V(...p).applyMatrix4(origin).toArray();
    district(S,D,origin);
    const model=workshop(S,origin);
    block(S,model,origin);
    streets(S,model,origin);
    traffic(model);
    port(model);
    model.finish();
    laboratory(S,origin);
    if(window.CH) {
      for(const [x,y,z,ry,pose] of [[-4.74,.09,-.68,-.38,'run'],[-11.71,.22,-4.22,1.32,'stand'],[15.28,.22,-5.16,-1.67,'stand']]){
        const [u,v,w]=world(x,y,z);
        window.CH.figure(S,'civilian',u,w,{y:v,ry:ry-D.angle,pose});
      }
    }
    const label=(text,...p)=>S.label(text,...world(...p));
    label('Antique shop',7.48,4.39,-7.04);
    label('S.S.R. • Vita-Ray chamber',9.65,-2.3,-6.56);
    label('One-man sub',-18.84,3.69,3.42);
    label('Brooklyn waterfront',-11.7,2.2,-24);
    const compact=window.innerWidth<760;
    S.cam=compact ? cam(world(16.5,13,44),world(.36,2.6,-2),48)
      : cam(world(10.8,9.5,31),world(-.8,2.86,-2),45);
    S.swing=.8;
    S.near=.22;
  };
})();
