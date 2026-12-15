// 616 NYC | Liberty Island. One still composition, in metres, looking towards Lower Manhattan.
(() => {
  'use strict';
  const { T, std, emis, rng, C } = K;
  const { base, cam, toWater } = SC._h;
  const pi = Math.PI, tau = pi * 2, sides = [-1, 1], yaw = -.59;
  const v = p => new T.Vector3(...p);
  const mix = (a,b,t) => a.map((x,i) => x + (b[i]-x)*t);
  const world = p => v(p).applyAxisAngle(v([0,1,0]), yaw).toArray();
  function place(g, o, p) {
    o.position.set(...p);
    g.add(o);
    return o;
  }
  const group = (g,p=[0,0,0]) => place(g,new T.Group(),p);
  const mesh = (g,geo,m,p=[0,0,0]) => place(g,new T.Mesh(geo,m),p);
  function halo(g,p,color,size,opacity) {
    const o=place(g,new T.Sprite(new T.SpriteMaterial({color,map:K.glowTex,opacity,
      transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false})),p);
    o.scale.set(size,size,1);
    return o;
  }
  function tube(g,m,r,path,n=32) {
    return mesh(g,new T.TubeGeometry(K.curve(path),n,r,6),m);
  }

  // Batch in each assembly's local coordinates. In particular the crane, handrails,
  // secondary steel, floodlights and the granular surface share a few draw calls.
  function kit(g) {
    const sets=new Map(), tmp=new T.Object3D(), up=v([0,1,0]);
    const cube=new T.BoxGeometry(), ball=new T.SphereGeometry(1,12,9);
    const taper=new T.CylinderGeometry(.68,1,1,9), tip=new T.ConeGeometry(1,1,7);
    function save(mat,geo) {
      if(!sets.has(mat)) sets.set(mat,new Map());
      const shapes=sets.get(mat);
      if(!shapes.has(geo)) shapes.set(geo,[]);
      tmp.updateMatrix();
      shapes.get(geo).push(tmp.matrix.clone());
    }
    function form(geo,m,p,scale,rot=[0,0,0]) {
      tmp.position.set(...p); tmp.scale.set(...scale); tmp.rotation.set(...rot);
      save(m,geo);
    }
    function span(m,a,b,w,d=w,geo=cube) {
      const axis=v(b).sub(v(a));
      tmp.position.set(...mix(a,b,.5)); tmp.scale.set(w,axis.length(),d);
      tmp.quaternion.setFromUnitVectors(up,axis.normalize());
      save(m,geo);
    }
    return {
      box:(...a)=>form(cube,...a), oval:(...a)=>form(ball,...a), span,
      limb:(m,a,b,r)=>span(m,a,b,r,r,taper), point:(m,a,b,r)=>span(m,a,b,r,r,tip),
      finish() {
        for(const [mat,shapes] of sets) for(const [geo,matrices] of shapes) {
          const batch=new T.InstancedMesh(geo,mat,matrices.length);
          matrices.forEach((a,i)=>batch.setMatrixAt(i,a));
          batch.receiveShadow=true;
          g.add(batch);
        }
      }
    };
  }

  function harbour(S,D,root) {
    // Suppress the usual water normal scroll for the freeze. Keep the real footprints,
    // coastline, parks, street network and the 2024 year filter.
    const still=Object.create(S);
    still.up=()=>{};
    const B=base(still,D,'night',{shadow:145,at:[0,50,0],cut:[[0,0,81]],lit:2.8,
      land:{water:'#122638',park:'#263837'}});
    for(const key of ['skyMesh','skyKey','sunLight','streets','exposure','_ix']) S[key]=still[key];
    S.scene.fog.far=6750;
    const [wx,wz]=K.ll(D,40.71274,-74.01338);
    const tower=B.lots.filter(l=>Math.hypot(l.x-wx,l.z-wz)<150).sort((a,b)=>b.h-a.h)[0];
    const steel=std('#9cacc4',.38,.46), red=emis('#ff2943',5), warm=emis('#ffbc72',3);
    if(tower) {
      const sp=K.cyl(.85,3,113,steel,10);
      sp.position.set(tower.x,tower.h+56,tower.z); S.add(sp);
      const tip=[tower.x,tower.h+113,tower.z];
      halo(S.scene,tip,'#ff452c',53,.92);
      S.label('Lower Manhattan',...tip);
    }
    const lights=kit(S.scene), R=rng(641);
    for(const l of B.lots) if(l.h>130) {
      if(R()<.5) lights.box(red,[l.x,l.h+1,l.z],[3,3,3]);
      const col=R()<.6?warm:emisBlue;
      for(let i=0;i<7;i++) lights.box(col,[l.x+R()*54-27,8+R()*24,l.z],[4,2,4]);
    }
    // Follow the supplied quay. Break the pools of reflected light into ripples.
    const edge=D.land.map(poly=>K.toPts(poly[0])).find(p=>SC._h.pip(0,0,p));
    const glint=[std('#916036',.5,0,{emissive:'#613314'}),std('#56658d',.5,0,{emissive:'#263452'})];
    if(edge) edge.forEach(([x,z],i)=>{
      const [a,b]=edge[(i+1)%edge.length], n=Math.ceil(Math.hypot(x-a,z-b)/11);
      for(let j=0;j<n;j++){
        const p=mix([x,0,z],[a,0,b],j/n), u=v(p).normalize();
        lights.box(steel,[p[0],.72,p[2]],[.31,1.44,.31]);
        lights.box(warm,[p[0],1.57,p[2]],[.46,.3,.46]);
        for(let k=0;k<25;k++){
          const q=v(p).addScaledVector(u,1+R()*R()*48);
          lights.box(glint[i%2],[q.x+R()*3-1.5,-1.14,q.z],[.5+R()*2.2,.02,.08+R()*.29],[0,yaw,0]);
        }
      }
    });
    lights.finish();
    const fill=place(root,new T.DirectionalLight('#ffe5cc',1.38),[-45,92,100]);
    fill.target=root;
    place(root,new T.PointLight('#96ffed',2.8,57,1.7),[5,74,23]);
    place(root,new T.PointLight('#ffba72',2.4,64,1.6),[-3,17,34]);
  }
  const emisBlue=emis('#a7ccff',2.1);

  function shield(S,D,root) {
    // A rolled edge, concentric stepped bands and a raised star on a dished face.
    const dir=world([.26,0,.966]), shore=toWater(D,0,0,dir[0],dir[2]);
    const p=v([shore[0],0,shore[1]]).applyAxisAngle(v([0,1,0]),-yaw);
    const sh=group(root,[p.x*.96,3.4,p.z*.96]);
    sh.name='Fallen shield'; sh.rotation.set(-pi/2+.16,.04,-.31);
    const bronze=std('#a76843',.4,.58), pale=std('#e3cab0',.29,.47);
    const red=std('#a52d22',.36,.36), blue=std('#234568',.3,.48);
    const rim=std('#f5b777',.29,.62), R=rng(152), k=kit(sh);
    mesh(sh,new T.CylinderGeometry(21,20.8,1,96),bronze,[0,0,-.53]).rotation.x=pi/2;
    const rise=r=>1.6*(1-r*r/441);
    for(const [a,b,m] of [[0,8.3,blue],[8.3,12.4,red],[12.4,16.7,pale],[16.7,20.86,red]]) {
      const geo=new T.RingGeometry(a,b,100,5), pos=geo.attributes.position;
      for(let i=0;i<pos.count;i++) pos.setZ(i,rise(Math.hypot(pos.getX(i),pos.getY(i))));
      geo.computeVertexNormals(); mesh(sh,geo,m);
      mesh(sh,new T.TorusGeometry(b,b>20?.32:.095,8,100),rim,[0,0,rise(b)]);
    }
    const star=new T.Shape();
    for(let i=0;i<10;i++) {
      const a=pi*i/5, r=i%2?3.17:8.15;
      star[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r);
    }
    mesh(sh,new T.ExtrudeGeometry(star,{depth:.37,bevelSize:.08,bevelThickness:.06,bevelSegments:2}),pale,[0,0,1.38]);
    for(let i=0;i<80;i++) {
      const a=tau*i/80;
      k.oval(rim,[20.3*Math.cos(a),20.3*Math.sin(a),.11],[.11,.11,.09]);
      if(i%5===0) k.span(bronze,[16.8*Math.cos(a),16.8*Math.sin(a),rise(16.8)],
        [20.7*Math.cos(a),20.7*Math.sin(a),rise(20.7)],.08);
    }
    for(let i=0;i<48;i++){
      const x=p.x-10-R()*23,z=p.z-18-R()*19;
      k.box(steelScrap,[x-sh.position.x,sh.position.z-z,-3.2+R()],[.2,.23,1.2+R()*3],[1.5,R(),R()*pi]);
    }
    k.finish();
    place(root,new T.PointLight('#ffdcc3',3.2,47,1.45),[p.x,21,p.z+6]);
    S.labelObj('Fallen Captain America shield',sh,5);
  }
  const steelScrap=std('#596377',.53,.42);

  function refit(S,root) {
    const k=kit(root), R=rng(301);
    const steel=std('#939eab',.47,.55), dark=steelScrap, ochre=std('#d98723',.48,.32),
      boards=std('#6c5a48'), meshBlue=std('#25435d'), lamp=emis('#ffe1a2',3.7),
      red=emis('#ff3628',5);
    // Recessed courses around Fort Wood, stone coping and pairs of floodlights.
    const corner=(j,y,f=1)=>{const r=(j%2?46:62)*f;return [r*Math.cos(j*pi/11),y,-r*Math.sin(j*pi/11)];};
    for(let j=0;j<22;j++) {
      for(const y of [1,5.65,6.5]) k.span(boards,corner(j,y,1.004),corner(j+1,y,1.004),.18);
      if(j%2) continue;
      const a=corner(j,7.48,.94);
      k.box(dark,a,[2,.78,1],[0,j*pi/11,0]);
      k.box(lamp,[a[0],8,a[2]],[1.8,.32,.7],[0,j*pi/11,0]);
      halo(root,[a[0],8.2,a[2]],'#ffd08f',10,.57);
    }
    // Three changing setbacks, torn open on the harbour side along the shield's path.
    for(const [r,lo,count,n] of [[20,7,11,9],[13,51,8,6],[15,83,4,7]]) {
      for(let side=0;side<4;side++){
        const p=(i,y,d=0)=>{
          const x=r*(2*i/n-1), z=r+d;
          return [[x,y,z],[z,y,-x],[-x,y,-z],[-z,y,x]][side];
        };
        for(let level=0;level<count;level++){
          const y=lo+level*4;
          for(let i=0;i<n;i++){
            const x=(i+.5)/n;
            if(!side && Math.abs(x-.54)<(y>75?.39:y>44?.30:.2)+R()*.08) {
              if(R()<.2) k.span(steel,p(i,y),p(i+1,y-1-R()*3,1+R()*3),.16);
              continue;
            }
            k.span(steel,p(i,y),p(i,y+4),.16);
            k.span(steel,p(i,y),p(i+1,y),.16,.21);
            k.span(steel,p(i,y+1.18),p(i+1,y+1.18),.079);
            if((i+level)%3) k.span(dark,p(i,y),p(i+1,y+4),.114);
            if((i+level)%2) k.span(dark,p(i,y+4),p(i+1,y),.102);
            if(level%2===0 || y>81) {
              k.span(boards,p(i,y,-.9),p(i+1,y,-.9),.19,1.85);
              k.span(ochre,p(i,y+.13),p(i+1,y+.13),.11);
              if((i+side+level)%5===0) {
                k.span((i+level)%3?lamp:emisBlue,p(i+.24,y+.42),p(i+.76,y+.42),.23);
                halo(root,p(i+.5,y+.42,.3),'#ffcb87',6,.45);
              }
            }
            if(side && (level+2*i)%9===0) k.span(meshBlue,p(i,y+1.24,.1),p(i+1,y+1.24,.1),2.25,.08);
          }
        }
      }
    }
    // Trussed service bridges, a narrow lift shaft and individually stepped switchbacks.
    for(const s of sides) {
      for(const y of [31,51,67,83]) {
        k.box(boards,[s*23,y,-5],[20,.32,3.8]);
        for(const z of [-6.8,-3.2]) {
          k.span(ochre,[s*13,y+1.5,z],[s*33,y+1.5,z],.16);
          for(let j=0;j<10;j++)
            k.span(steel,[s*(13+2*j),y+(j%2)*1.5,z],[s*(15+2*j),y+(1-j%2)*1.5,z],.14);
        }
      }
      for(const z of [3,9]) k.span(steel,[s*20,7,z],[s*20,83,z],.24);
      for(let j=0;j<19;j++){
        const y=7+4*j, a=j%2?9:3, b=12-a;
        for(let i=0;i<14;i++) k.box(dark,[s*20,y+i*4/14,a+(b-a)*i/14],[2.2,.16,.52]);
        k.span(ochre,[s*21,y+1,a],[s*21,y+5,b],.11);
      }
    }
    function truss(a,b,size,bays) {
      const dir=v(b).sub(v(a)).normalize(), u=v([0,0,1]).cross(dir).normalize(),
        w=dir.clone().cross(u);
      const end=(j,i)=>v(mix(a,b,j/bays)).addScaledVector(u,i%4<2?size:-size)
        .addScaledVector(w,(i+1)%4<2?size:-size).toArray();
      for(let i=0;i<4;i++) {
        k.span(ochre,end(0,i),end(bays,i),.31);
        for(let j=0;j<bays;j++) {
          k.span(ochre,end(j,i),end(j,i+1),.19);
          k.span(ochre,end(j,i),end(j+1,i+1),.18);
        }
      }
    }
    for(const s of sides){
      const x=s*32, y=s===1?107:75, z=-6;
      truss([x,7,z],[x,y,z],1.7,Math.floor(y/4));
      k.box(ochre,[x,y,z],[6,2.5,5]);
      k.box(meshBlue,[x-1.9*s,y+2,z+1],[2.1,2.5,2.5]);
      k.box(lamp,[x-1.9*s,y+2,z+2.28],[1.7,1.3,.15]);
      const apex=[x,y+11,z];
      for(const d of sides) k.span(ochre,[x+2*d,y,z],apex,.37);
      k.oval(red,apex,[.45,.45,.45]); halo(root,apex,'#ff3722',7,.8);
      const end=s===1?[-8,111,z]:[-49,71,z];
      truss([x+13*s,y,z],s===1?end:[x+4,y,z],1.14,s===1?17:6);
      k.box(dark,[x+11*s,y-1.4,z],[4,3,3.8]);
      for(const a of [[x+12*s,y+1,z],end]) k.span(steel,apex,a,.125);
    }
    truss([-35,74,-6],[-64,29,-13],1.16,15);
    for(const x of [14,15]) k.span(steel,[x,109,-6],[x,91,-6],.108);
    k.box(ochre,[14.5,90,-6],[2.1,1.6,1]);
    for(let i=0;i<92;i++){
      const y=8+R()*83, x=(R()-.45)*17,z=16+R()*10;
      k.box(i%7?dark:boards,[x,y,z],[.12+R()*.31,.12,1+R()*3],[R()*pi,R()*pi,R()*pi]);
    }
    k.finish();
    S.label('Shield refit',...world([32,111,-6]));
  }
