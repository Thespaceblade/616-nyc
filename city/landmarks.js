// 616 NYC — landmark and vehicle builders
window.L = (() => {
  const { T, Batch, std, emis, box, cyl, glow, sign, facadeMat, curve, rng, C, cv, tex, OUT } = K;
  const V3 = (x, y, z) => new T.Vector3(x, y, z);
  const orient = (m, a, b) => { const d = b.clone().sub(a), L = d.length(); m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); return L; };
  const rod = (a, b, r, mat, seg = 8) => { const L = a.distanceTo(b); const m = cyl(r, r, L, mat, seg); orient(m, a, b); return m; };

  const pi = Math.PI, tau = 2 * pi, sides = [-1, 1];
  function put(g, geo, mat, x, y, z) {
    const m = new T.Mesh(geo, mat);
    m.position.set(x, y, z); g.add(m); return m;
  }
  function oval(g, mat, x,y,z, w,h,d) {
    const m = put(g, new T.SphereGeometry(1,16,10), mat,x,y,z);
    m.scale.set(w,h,d); return m;
  }
  function rim(g, mat, x,y,z,r,t, arc=tau) {
    return put(g,new T.TorusGeometry(r,t,6,48,arc),mat,x,y,z);
  }
  function relief(g,mat,x,y,z,points,depth,bevel=.03) {
    const shape = new T.Shape(points.map(p=>new T.Vector2(...p)));
    return put(g,new T.ExtrudeGeometry(shape,{depth,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1}),mat,x,y,z);
  }
  function pipe(g,mat,r,pts) {
    return put(g,new T.TubeGeometry(curve(pts,false),24,r,7),mat,0,0,0);
  }
  // Bake direct static children together. Keep the parent transform and moving subgroups intact.
  function finish(g) {
    const batches = new Map();
    g.traverse(m=>{ if(m.isMesh) m.castShadow=m.receiveShadow=true; });
    for(const m of g.children) if(m.isMesh && !m.children.length && m.geometry.attributes.uv) {
      if(!batches.has(m.material)) batches.set(m.material,[]);
      batches.get(m.material).push(m);
    }
    for(const [mat,list] of batches) {
      if(list.length<2) continue;
      const b=new Batch();
      for(const m of list) {
        m.updateMatrix();
        const geo=m.geometry.clone().applyMatrix4(m.matrix), offset=b.p.length/3;
        for(const [dst,key] of [[b.p,'position'],[b.n,'normal'],[b.u,'uv']])
          for(const v of geo.attributes[key].array) dst.push(v);
        for(let i=0;i<(geo.index?.count ?? geo.attributes.position.count);i++)
          b.i.push(offset+(geo.index ? geo.index.getX(i) : i));
        g.remove(m);
      }
      g.add(b.mesh(mat));
    }
    return g;
  }

  // ---------------- Stark / Avengers Tower
  function tower(S, x, z, o = {}) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = o.ry || 0;
    const glass = facadeMat('dark', o.lit ?? 1.2, [9, 170 / K.TH]);
    const pod = new Batch(), podRoof = new Batch();
    pod.box(0, 0, 58, 46, 0, 26, 0, 0, podRoof); pod.box(0, 0, 50, 40, 26, 6, 0, 1, podRoof);
    g.add(pod.mesh(facadeMat('stone', o.lit ?? 1)), podRoof.mesh(std('#4c4a46', .9)));
    const alloy=std('#b1bfc5',.26,.56), night=std('#233442',.3,.48), light=emis(o.bandCol||'#95efff',2.6);
    // Offset elliptical floors describe the curved spine and the cantilevered penthouse.
    const floor=y=>{
      const f=(y-32)/170, u=Math.max(0,(y-202)/52);
      return [ -5*Math.sin(pi*f)+12*u, 22-3*f+3*Math.pow(f,6)-17*u*u-6*u, 17-2*f-7*u ];
    };
    const levels=[32,50,70,90,110,130,150,166,180,192,202,210,218,228,238,246,254];
    const point=(y,a,k=1)=>{const [cx,w,d]=floor(y);return [cx+w*k*Math.sin(a),y,d*k*Math.cos(a)];};
    const skin=new T.CylinderGeometry(1,1,222,64,levels.length-1,true);
    const p=skin.attributes.position;
    for(let i=0;i<p.count;i++) p.setXYZ(i,...point(levels[levels.length-1-Math.floor(i/65)],i%65*tau/64));
    skin.computeVertexNormals(); put(g,skin,glass,0,0,0);
    for(let y=34;y<=254;y+=4){
      const [cx,w,d]=floor(y);
      rim(g,y===202||y===218?light:alloy,cx,y,0,d,y%16===10?.4:.11).rotation.x=pi/2;
      g.children.at(-1).scale.x=w/d;
    }
    for(let i=0;i<20;i++) pipe(g,alloy,i%5===0?.64:.16,levels.map(y=>point(y,i*tau/20)));
    for(const s of sides) {
      pipe(g,alloy,1.2,levels.map(y=>point(y,s*(1.15+(y-32)*.009),1.02)));
      pipe(g,light,.32,levels.map(y=>point(y,s*(1.08+(y-32)*.009),1.04)));
    }
    const [cx,w,d]=floor(254);
    const roof=cyl(d,d+.2,1,night,64); roof.scale.x=w/d; roof.position.set(cx,254,0); g.add(roof);
    for(const r of [6,4.8,3.6,2.4]) rim(g,light,cx,254.6,0,r,.29).rotation.x=pi/2;
    for(const s of sides) relief(g,alloy,0,0,s*5,[[4,198],[42,213],[18,213]],.7,.18);
    const pad = new T.Group(); pad.position.set(26, 214, 0);
    pad.add(box(22, 1.6, 16, std('#3c4148', .5, .6), 0, 0, 0));
    const disc = cyl(9, 9, 1.6, std('#3c4148', .5, .6), 32); disc.position.x = 11; pad.add(disc);
    const ring = new T.Mesh(new T.TorusGeometry(7, .18, 4, 48), emis('#ffd28a', 4)); ring.rotation.x = Math.PI / 2; ring.position.set(11, .9, 0); pad.add(ring);
    g.add(pad);
    for(let i=0;i<24;i++){
      const a=i*tau/24;
      const lamp=box(.25,.18,.9,light,37+8.4*Math.sin(a),215,8.4*Math.cos(a));
      lamp.rotation.y=a; g.add(lamp);
    }
    const letters={S:[[-2,3,2,3],[-2,3,-2,0],[-2,0,2,0],[2,0,2,-3],[2,-3,-2,-3]],
      T:[[-2,3,2,3],[0,3,0,-3]],A:[[-2,-3,0,3],[0,3,2,-3],[-1.4,-1,1.4,-1]],
      R:[[-2,-3,-2,3],[-2,3,1.5,3],[1.5,3,1.5,0],[1.5,0,-2,0],[0,0,2,-3]],
      K:[[-2,-3,-2,3],[-2,0,2,3],[-2,0,2,-3]]};
    const word=o.logo?'A':o.sign;
    if(word) {
      const one=word==='A', size=one?3:1.14, y=one?232:207, z=one?12:16;
      g.add(box(one?18:36,one?22:9,4,night,one?8:0,y,z-2));
      [...word].forEach((ch,i)=>{
        for(const [a,b,c,d] of letters[ch]||[]){
          const stroke=box(Math.hypot(c-a,d-b)*size+.65*size,.83*size,1.1,light,
            (one?8:(i-2)*6.6)+(a+c)*size/2,y+(b+d)*size/2,z+.56);
          stroke.rotation.z=Math.atan2(d-b,c-a);g.add(stroke);
        }
      });
    }
    const sp = cyl(.4, .8, 34, std('#888', .3, .9), 6); sp.position.set(18, 262, 0); g.add(sp);
    finish(pad); finish(g); S.add(g);
    if (o.reactor !== false) g.add(glow(S, '#8fd6ff', 25, cx, 256, 0, .75));
    return g;
  }

  // ---------------- Grand Central + Park Avenue Viaduct
  function grandCentral(S, x, z) {
    const g = new T.Group(); g.position.set(x, 0, z);
    const stone = std('#c9bca3', .82), bronze = std('#566f5e', .5, .6);
    const b = new Batch(), rf = new Batch();
    b.box(0, 0, 96, 70, 0, 34, 0, 0, rf); b.box(0, -6, 70, 50, 34, 12, 0, 1, rf);
    g.add(b.mesh(facadeMat('stone', .6)), rf.mesh(std('#5e7a6c', .7, .2)));
    const sh = new T.Shape(); sh.moveTo(-48, 0); sh.lineTo(48, 0); sh.lineTo(48, 44); sh.lineTo(-48, 44); sh.lineTo(-48, 0);
    for (const cx of [-26, 0, 26]) { const h = new T.Path(); h.moveTo(cx - 8, 4); h.lineTo(cx + 8, 4); h.lineTo(cx + 8, 26); h.absarc(cx, 26, 8, 0, Math.PI, false); h.lineTo(cx - 8, 4); sh.holes.push(h); }
    const fg = new T.ExtrudeGeometry(sh, { depth: 3, bevelEnabled: false, curveSegments: 24 });
    const front = new T.Mesh(fg, stone); front.position.z = 35; front.castShadow = front.receiveShadow = true; g.add(front);
    for (const cx of [-26, 0, 26]) {
      const w = new T.Mesh(new T.PlaneGeometry(16, 30), new T.MeshStandardMaterial({ color: '#1a1d22', emissive: '#d9b77a', emissiveIntensity: .35, roughness: .2, metalness: .6 }));
      w.position.set(cx, 19, 36.2); g.add(w);
      for (let k = 1; k < 4; k++) g.add(box(16, .3, .3, bronze, cx, 4 + k * 6.5, 36.6));
      for (let k = -1; k <= 1; k++) g.add(box(.3, 30, .3, bronze, cx + k * 4, 19, 36.6));
    }
    for (const cx of [-40, -36, -16, -10, 10, 16, 36, 40]) { const c = cyl(1.1, 1.2, 30, stone, 14); c.position.set(cx, 19, 39); g.add(c); }
    g.add(box(100, 2.2, 7, stone, 0, 45, 36), box(62, 7, 4, stone, 0, 49.5, 36));
    const clk = cyl(3.2, 3.2, .6, emis('#f3e3b5', 1.2), 32); clk.rotation.x = Math.PI / 2; clk.position.set(0, 41, 38.6); g.add(clk);
    rim(g,std('#b08a3e',.3,.6),0,41,38.7,3.4,.35);
    for(let i=0;i<12;i++){
      const a=i*pi/6, tick=box(.14,.53,.2,bronze,2.72*Math.sin(a),41+2.72*Math.cos(a),39.1);
      tick.rotation.z=-a;g.add(tick);
    }
    for(const [x,y] of [[-1.28,42],[2,42.23]]) g.add(rod(V3(0,41,39.25),V3(x,y,39.25),.105,bronze));
    for(const x of [-26,0,26]){
      rim(g,stone,x,26,38.1,8.42,.51,pi);
      for(let i=0;i<=12;i++){
        const a=i*pi/12;
        g.add(rod(V3(x,26,36.8),V3(x+8*Math.cos(a),26+8*Math.sin(a),36.8),.1,bronze));
      }
      for(let i=-3;i<=3;i++) g.add(box(.16,22,.35,bronze,x+i*2,15,37));
    }
    for(let x=-48;x<=48;x+=2) g.add(box(.88,1,1,stone,x,43.5,38.45));
    for(const x of [-40,-36,-16,-10,10,16,36,40])
      for(const y of [4,33,34.3]) g.add(box(3.1,1.2,3.1,stone,x,y,39));
    for(const x of [-6,0,6]){
      const y=x?55:57;
      oval(g,bronze,x,y,38,1.25,2.1,1).rotation.z=-x*.06;
      oval(g,bronze,x,y+2.4,38,.79,.94,.83);
      for(const s of sides){
        pipe(g,bronze,.48,[[x+s,y+1,38],[x+2*s,y,39],[x+3*s,y+1,38]]);
        pipe(g,bronze,.64,[[x+s*.52,y-1,38],[x+s*.92,54,39.3],[x+s*1.3,53,39]]);
        if(!x) for(let i=0;i<5;i++) oval(g,bronze,s*(2+i*.6),60-i*.4,37,.48,2.7,.32).rotation.z=-s*.94;
      }
    }
    // viaduct
    const deck = std('#4a4c4f', .8), girder = std('#3d4a40', .6, .5), rail = std('#2c2f33', .5, .6);
    g.add(box(16, 1.2, 26, girder, 0, 8.4, 48)); g.add(box(16, .5, 26, deck, 0, 9.2, 48));
    for (let k = -1; k <= 1; k += 2) g.add(box(.4, 1.2, 26, rail, k * 8, 10, 48));
    const ramp = box(16, 1, 60, deck, 0, 4.6, 90); ramp.rotation.x = .15; g.add(ramp);
    for (const sx of [-1, 1]) { g.add(box(14, 1.2, 74, deck, sx * 55, 8.8, 0)); g.add(box(.4, 1.2, 74, rail, sx * 62, 9.8, 0)); for (let k = -30; k <= 30; k += 12) g.add(box(1.2, 8.4, 1.2, girder, sx * 55, 4.2, k)); }
    g.add(box(124, 1.2, 14, deck, 0, 8.8, 40));
    finish(g); S.add(g); return g;
  }

  // ---------------- Chrysler Building
  function chrysler(S, x, z, lit = 1) {
    const g = new T.Group(); g.position.set(x, 0, z);
    const b = new Batch(), rf = new Batch();
    b.box(0, 0, 50, 50, 0, 70, 0, 0, rf); b.box(0, 0, 40, 40, 70, 60, 0, 1, rf); b.box(0, 0, 32, 32, 130, 50, 0, 2, rf);
    g.add(b.mesh(facadeMat('white', lit)), rf.mesh(std('#8a8780', .8)));
    const steel=std('#ccd4db',.25,.53), seam=std('#78858e',.32,.52);
    const inset=std('#142530',.16,.32,{emissive:'#ffe3a0',emissiveIntensity:.76*lit});
    for(let i=0;i<7;i++){
      const r=15-i*2, y=180+i*7;
      g.add(box(r*2,7,r*2,steel,0,y+3.5,0));
      const face=new T.Group();
      put(face,new T.CircleGeometry(r,36,0,pi),steel,0,y+6,r+.04);
      for(const f of [.54,.93,1]) rim(face,f===1?steel:seam,0,y+6,r+.08,r*f,.15,pi);
      for(let j=0;j<11;j++){
        const a=(j+.5)*pi/11;
        const tri=relief(face,inset,0,y+6,r+.09,[[-r*.084,r*.89],[r*.084,r*.89],[0,r*.55]],.055,.012);
        tri.rotation.z=a-pi/2;
      }
      finish(face);
      for(let k=0;k<4;k++){const f=face.clone();f.rotation.y=k*pi/2;g.add(f);}
    }
    put(g,new T.ConeGeometry(2.8,39,16),steel,0,248,0);
    for(let k=0;k<4;k++){
      const corner=new T.Group();corner.rotation.y=pi/4+k*pi/2;g.add(corner);
      relief(corner,steel,1.45,130,21,[[0,-2],[6,-1],[8,-2],[7,1],[4,2],[0,2]],2.9,.25).rotation.y=-pi/2;
      for(const s of sides){
        oval(corner,seam,s*1.77,130.7,25.4,.2,.46,.53);
        for(let j=0;j<4;j++) corner.add(box(.24,.24,5,steel,s*1.8,129+j*.55,22));
      }
      finish(corner);
    }
    finish(g);
    S.add(g); return g;
  }

  // ---------------- Chitauri portal
  // A hole in the sky: black space and its stars seen through it (placed by the direction looked in, so they stay
  // put far behind the opening as the camera moves), a torn edge of blue-white energy, and cloud dragged round it.
  function portal(S, x, y, z, r, o = {}) {
    const g = new T.Group(); g.name = 'Portal'; g.position.set(x, y, z); g.rotation.x = (o.rx ?? Math.PI / 2) - Math.PI / 2; S.add(g);
    const time = { value: 0 }, rim = { value: C(o.rim || '#2f86ff') };
    const VS = 'varying vec2 u;varying vec3 w;void main(){u=position.xz;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}';
    // Noise on a strip that closes on itself: x runs round the opening (n cells to a turn), y outwards.
    const FS = `uniform float t,R;uniform vec3 rim;varying vec2 u;varying vec3 w;
      float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*43.7);}
      float n(vec2 p,float k){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=mod(i.x,k),b=mod(i.x+1.,k);return mix(mix(h(vec2(a,i.y)),h(vec2(b,i.y)),f.x),mix(h(vec2(a,i.y+1.)),h(vec2(b,i.y+1.)),f.x),f.y);}
      float fb(vec2 p,float k){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p,k);p=p*2.+vec2(0.,7.3);k*=2.;a*=.5;}return s;}
      float turn(vec2 p){return atan(p.y,p.x)/6.2831853+.5;}
      float edge(float a){return 1.+.2*(fb(vec2(a*7.+t*.05,t*.16),7.)-.5)+.17*(fb(vec2(a*26.-t*.3,t*.4),26.)-.5);}`;
    const mesh = (geo, frag, opt) => { const m = new T.Mesh(geo, new T.ShaderMaterial({ side: T.DoubleSide, fog: false, uniforms: { t: time, R: { value: r }, rim, ...(opt.u || {}) }, vertexShader: VS, fragmentShader: FS + frag, ...opt.m })); m.userData.noBatch = true; g.add(m); return m; };
    const flat = (a, b, lift) => { const q = new T.RingGeometry(a, b, 128, 14).rotateX(-Math.PI / 2), v = q.attributes.position; if (lift) for (let i = 0; i < v.count; i++) v.setY(i, lift(Math.hypot(v.getX(i), v.getZ(i)) / r)); return q; };
    // Space. Solid, and it writes its depth, so the air between is counted to the opening and not to the sky.
    mesh(new T.CircleGeometry(r * 1.12, 128).rotateX(-Math.PI / 2), `
      float stars(vec3 d,float k){vec3 q=d*k,i=floor(q),f=fract(q)-.5;float a=h(i.xy+i.z*17.3),b=h(i.yz+i.x*9.7),c=h(i.zx+i.y*5.1);
        if(a<.9)return 0.;vec3 o=(vec3(b,c,fract(a*91.))-.5)*.6;float s=length(f-o),e=max(fwidth(q.x)+fwidth(q.y),.03);return smoothstep(e*.75+.04,0.,s)*(.15+1.8*b*b*b);}
      void main(){float q=length(u)/R,a=turn(u);if(q>edge(a))discard;
        vec3 d=normalize(w-cameraPosition);
        float cloud=fb(d.xz*3.1+7.,512.)*fb(d.zy*5.3+3.,512.);
        vec3 c=vec3(.0015,.003,.009)+vec3(.05,.12,.34)*pow(cloud*1.9,3.)*.5;
        c+=vec3(.8,.9,1.)*(stars(d,120.)*1.3+stars(d+3.,210.)*.7);
        // light from the torn edge falls a little way in
        c+=rim*pow(smoothstep(.62,1.,q),3.)*(.12+.5*fb(vec2(a*16.+log(q+.01)*5.+t*.2,q*7.-t*.5),16.));
        c+=vec3(.55,.8,1.)*(exp(-q*q*900.)*1.6+exp(-q*13.)*.3);   // where the beam goes in
        gl_FragColor=vec4(c,1.);${OUT}}`, { m: { depthWrite: true } });
    // The torn edge: filaments drawn out along the turn, hottest right at the opening.
    const lip = mesh(flat(r * .7, r * 1.75, k => -7 * Math.exp(-(k - 1) * (k - 1) * 9)), `
      void main(){float q=length(u)/R,a=turn(u),e=edge(a),k=q/e,s=a+.34*log(q);
        float f=fb(vec2(s*18.+t*.12,q*4.-t*.35),18.),g=fb(vec2(s*52.-t*.2,q*9.-t*.7),52.);
        float reach=.12+.75*pow(fb(vec2(s*13.-t*.08,t*.22),13.),2.);
        float out1=smoothstep(1.+reach,1.,k)*step(1.,k),in1=smoothstep(.74,1.,k)*step(k,1.);
        float hot=exp(-abs(k-1.)*30.)*smoothstep(.22,.7,g),wisp=(out1*1.1+in1*in1*.8)*smoothstep(.34,.7,f*.6+g*.4),haze=exp(-max(k-1.,0.)*5.)*step(1.,k)*smoothstep(1.75,1.4,k)*.34;
        vec3 c=mix(rim*1.15,vec3(.72,.88,1.),clamp(hot*.95+wisp*g*.35,0.,1.));
        c*=1.+hot*.55;hot=max(hot,haze*.77);
        float al=clamp(hot*1.3+wisp*.9,0.,1.);gl_FragColor=vec4(c,al);${OUT}}`, { m: { transparent: true, depthWrite: false } });
    lip.renderOrder = 3;
    // Cloud pulled round it, in three sheets that sink towards the opening.
    [[0, 11, .9], [22, 17, .75], [46, 23, .6]].forEach(([up, seed, amount], i) => {
      const c = mesh(flat(r * 1.02, r * (4.6 - i * .5), k => up * .6 + 34 * (1 - Math.exp(-(k - 1) * .9)) - 6), `uniform float seed,amount;
        void main(){float q=length(u)/R,a=turn(u),lq=log(q),s=a+.2*lq-t*.004*(1.+1.4/q);
          float d=fb(vec2(s*17.,lq*2.7+seed-t*.012),17.),f=fb(vec2(s*58.,lq*9.+seed),58.);
          float m=smoothstep(1.03,1.3,q)*smoothstep(${(4.5 - i * .5).toFixed(1)},1.9,q),v=smoothstep(.42,.68,d*.74+f*.34);
          float lit=smoothstep(.3,.75,fb(vec2(s*17.+.4,lq*2.7+seed+.3-t*.012),17.)*.7+f*.35);
          vec3 c=mix(vec3(.10,.13,.19),vec3(.56,.61,.68),lit)+rim*.7*exp(-(q-1.)*3.);
          gl_FragColor=vec4(c,v*m*amount);${OUT}}`, { u: { seed: { value: seed }, amount: { value: amount } }, m: { transparent: true, depthWrite: false } });
      c.renderOrder = 2 - i;
    });
    S.up(t => { time.value = t; });
    return g;
  }

  // ---------------- Leviathan
  function leviathan(S, pts, o = {}) {
    const path = curve(pts, true), N = 34, segs = [];
    const hull = std('#4a544d', .42, .75), plate = std('#6d756c', .5, .7), vent = emis('#ff8a3c', 3);
    for (let i = 0; i < N; i++) {
      const k = i / N, s = i < 4 ? .75 + i * .1 : 1.15 - k * .75;
      const gp = new T.Group();
      const core = new T.Mesh(new T.CylinderGeometry(6 * s, 6.4 * s, 6, 10), hull); core.rotation.x = Math.PI / 2; core.castShadow = true; gp.add(core);
      for(const sd of sides){
        const armor=relief(gp,plate,0,0,-3.28,[[0,7],[5.5*sd,5.4],[8*sd,1],[6*sd,-4],[5*sd,1.4],[0,5]],5.4,.24);
        armor.scale.set(s,s,1);
        gp.add(rod(V3(sd*5*s,4*s,2),V3(sd*7*s,0,2),.22*s,vent));
        if(i%3===1){
          const fin=relief(gp,hull,0,0,0,[[5,1],[14,-3],[20,-11],[11,-5],[6,-4]],1,.14);
          fin.scale.set(sd*s,s,1);fin.rotation.x=.56;
          // Mirror the fin in its own mesh to preserve face winding.
          if(sd<0){fin.scale.x=s;fin.rotation.y=pi;}
        }
      }
      if(i===0){
        oval(gp,hull,0,0,5,7,6,8);
        oval(gp,plate,0,3,7,8,3.6,8);
        oval(gp,plate,0,-4,7,7,1.46,8.6).rotation.x=.14;
        for(const sd of sides){
          pipe(gp,plate,.81,[[sd*6,1,4],[sd*8,-1,10],[sd*7,-3,16],[sd*4,-2,18]]);
          oval(gp,vent,sd*5,1,12.2,1.7,.55,1.4);
          for(let j=0;j<7;j++)put(gp,new T.ConeGeometry(.43,2.3,6),plate,sd*(j+.25),-3,14.7-j*j*.11);
        }
      }
      finish(gp);
      S.add(gp); segs.push(gp);
    }
    const P = new T.Vector3(), Q = new T.Vector3(), sp = o.speed ?? .012, stride = 5.5 / path.getLength();
    S.up(t => {
      for (let i = 0; i < N; i++) {
        const u = ((t * sp - i * stride) % 1 + 1) % 1;
        path.getPointAt(u, P); path.getPointAt((u + stride) % 1, Q);
        const am = o.dead ? 0 : 2.2; P.y += Math.sin(t * 1.4 - i * .45) * am; Q.y += Math.sin(t * 1.4 - (i - 1) * .45) * am;
        segs[i].position.copy(P); segs[i].lookAt(Q);
      }
    });
    return segs[0];
  }

  // flying chariots / swarm
  function swarm(S, n, c, o = {}) {
    const g = new T.CapsuleGeometry(.58,2.31,3,8).rotateX(pi/2);
    const w = new T.BoxGeometry(4,.18,1.2,4,1,1);
    const p=w.attributes.position;
    for(let i=0;i<p.count;i++){
      const f=Math.abs(p.getX(i))/2;
      p.setZ(i,p.getZ(i)*(1-f*.72)-f*.85);p.setY(i,p.getY(i)+f*f*.42);
    }
    w.computeVertexNormals();
    const a = new T.InstancedMesh(g, std(o.col || '#5b5f5a', .4, .7), n), b = new T.InstancedMesh(w, std(o.col || '#5b5f5a', .4, .7), n);
    const R = rng(o.seed || 99), P = [];
    for (let i = 0; i < n; i++) P.push([40 + R() * (o.rad || 260), 40 + R() * (o.top || 220), R() * 6.28, (R() < .5 ? -1 : 1) * (.15 + R() * .25), R() * 6.28]);
    const glows = new T.InstancedMesh(new T.SphereGeometry(.6, 6, 4), emis(o.glow || '#8ad0ff', 6), n);
    for(const item of [a,b,glows]) item.castShadow=item.receiveShadow=true;
    S.add(a, b, glows);
    const exhaust=new T.Matrix4();
    const M = new T.Matrix4(), Mq = new T.Quaternion(), Pv = new T.Vector3(), Sv = new T.Vector3(1, 1, 1), E = new T.Euler();
    S.up(t => {
      P.forEach(([r, y, ph, sp, wob], i) => {
        const an = ph + t * sp; Pv.set(c[0] + Math.cos(an) * r, y + Math.sin(t * .8 + wob) * 12, c[2] + Math.sin(an) * r);
        E.set(Math.sin(t + wob) * .2, -an + (sp > 0 ? 0 : Math.PI), Math.sin(t * .7 + wob) * .4); Mq.setFromEuler(E);
        M.compose(Pv, Mq, Sv); a.setMatrixAt(i, M); b.setMatrixAt(i, M);
        M.multiply(exhaust.makeTranslation(0, 0, sp > 0 ? 1.9 : -1.9)); glows.setMatrixAt(i, M);
      });
      a.instanceMatrix.needsUpdate = b.instanceMatrix.needsUpdate = glows.instanceMatrix.needsUpdate = true;
    });
  }

  // ---------------- Statue of Liberty (with pedestal and Fort Wood)
  // The figure is modelled in the real statue's metres, facing +z with the torch arm on -x (National Park
  // Service figures: heel to torch 46.05 m, heel to top of head 33.86 m, head 5.26 m chin to cranium and
  // 3.05 m wide, right arm 12.8 m long, tablet 7.19 x 4.14 x 0.61 m, seven rays, 25 windows), then scaled by
  // LIB_K so the feet (y 53), the head and the torch balcony (floor at y 104.78, x -4.5, z 1.2) stay where
  // the scenes built round it expect them.
  const LIB_K = 1.22, LIB_TX = -4.5 / LIB_K, LIB_TZ = 1.2 / LIB_K, LIB_DECK = (104.78 - 53) / LIB_K;
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const gauss = (x, y, x0, y0, sx, sy) => Math.exp(-(((x - x0) / sx) ** 2) - (((y - y0) / sy) ** 2));
  const crease = (ph, p = .6) => Math.pow(Math.abs(Math.sin(ph)), p);      // cloth fold: round crest, sharp valley
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  // Smooth curve through rows of [t, a, b, ...]; returns the interpolated [a, b, ...] (a shared array).
  function track(keys) {
    const n = keys.length, w = keys[0].length - 1, out = new Array(w);
    return t => {
      let i = 0; while (i < n - 2 && t > keys[i + 1][0]) i++;
      const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(n - 1, i + 2)], d = k2[0] - k1[0];
      const u = Math.min(1, Math.max(0, (t - k1[0]) / d)), u2 = u * u, u3 = u2 * u;
      for (let j = 1; j <= w; j++) {
        const m1 = (k2[j] - k0[j]) / (k2[0] - k0[0]) * d, m2 = (k3[j] - k1[j]) / (k3[0] - k1[0]) * d;
        out[j - 1] = (2 * u3 - 3 * u2 + 1) * k1[j] + (u3 - 2 * u2 + u) * m1 + (3 * u2 - 2 * u3) * k2[j] + (u3 - u2) * m2;
      }
      return out;
    };
  }
  const lin = keys => t => { let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1]; return a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))); };
  // A sculpted skin: f(u, v, p) writes the point for u (round, 0..1) and v (along, 0..1). UVs are in metres.
  function loft(nu, nv, f, o = {}) {
    const closed = o.closed !== false, cols = nu + 1, n = cols * (nv + 1), P = new Float32Array(n * 3), U = new Float32Array(n * 2), I = new Uint32Array(nu * nv * 6), p = [0, 0, 0];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { f(closed && i === nu ? 0 : i / nu, j / nv, p); P.set(p, (j * cols + i) * 3); }
    let vv = 0;
    for (let j = 0; j <= nv; j++) {
      const m = (j * cols + (nu >> 2)) * 3; if (j) vv += Math.hypot(P[m] - P[m - cols * 3], P[m + 1] - P[m + 1 - cols * 3], P[m + 2] - P[m + 2 - cols * 3]);
      let s = 0;
      for (let i = 0; i <= nu; i++) { const a = (j * cols + i) * 3; if (i) s += Math.hypot(P[a] - P[a - 3], P[a + 1] - P[a - 2], P[a + 2] - P[a - 1]); U[(j * cols + i) * 2] = o.flat ? P[a] : s; U[(j * cols + i) * 2 + 1] = o.flat ? P[a + 1] : vv; }
    }
    let k = 0;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = j * cols + i, b = a + 1, c = a + cols, d = c + 1;
      if (o.flip) { I[k++] = a; I[k++] = b; I[k++] = c; I[k++] = b; I[k++] = d; I[k++] = c; } else { I[k++] = a; I[k++] = c; I[k++] = b; I[k++] = b; I[k++] = c; I[k++] = d; }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setIndex(new T.BufferAttribute(I, 1));
    g.computeVertexNormals();
    const N = g.attributes.normal.array, mean = list => { let x = 0, y = 0, z = 0; for (const i of list) { x += N[i * 3]; y += N[i * 3 + 1]; z += N[i * 3 + 2]; } const l = Math.hypot(x, y, z) || 1; for (const i of list) { N[i * 3] = x / l; N[i * 3 + 1] = y / l; N[i * 3 + 2] = z / l; } };
    if (closed) for (let j = 0; j <= nv; j++) mean([j * cols, j * cols + nu]);
    for (const j of [0, nv]) { const a = j * cols * 3, b = (j * cols + (nu >> 1)) * 3; if (Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]) < 1e-5) mean(Array.from({ length: cols }, (_, i) => j * cols + i)); }
    return g;
  }
  // A limb or hanging cloth: a skin swept along a curve. Round the curve, angle 0 points along ref.
  function sweep(pts, nu, nv, rad, o = {}) {
    const c = new T.CatmullRomCurve3(pts.map(q => V3(...q)), false, 'catmullrom', .5), ref = V3(...(o.ref || [0, 0, 1]));
    const C = V3(), Tn = V3(), N = V3(), B = V3();
    return loft(nu, nv, (u, v, p) => {
      c.getPoint(v, C); c.getTangent(v, Tn); N.copy(ref).addScaledVector(Tn, -ref.dot(Tn)).normalize(); B.crossVectors(N, Tn);
      const a = u * tau, r = rad(v, a), sh = o.shift ? o.shift(v, a) : 0, ca = Math.cos(a) * r, sa = Math.sin(a) * r;
      p[0] = C.x + N.x * ca + B.x * sa + Tn.x * sh; p[1] = C.y + N.y * ca + B.y * sa + Tn.y * sh; p[2] = C.z + N.z * ca + B.z * sa + Tn.z * sh;
    }, o);
  }
  // Turned work: a profile of [radius, height] spun round a vertical axis, with an optional flute function.
  function turned(prof, seg, x, z, mod) {
    const n = prof.length - 1;
    return loft(seg, n, (u, v, p) => { const [r, y] = prof[Math.round(v * n)], a = u * tau, k = mod ? mod(a, y) : 1; p[0] = x + Math.cos(a) * r * k; p[1] = y; p[2] = z + Math.sin(a) * r * k; });
  }
  const place = (p, r = [0, 0, 0], s = 1) => new T.Matrix4().compose(V3(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), typeof s === 'number' ? V3(s, s, s) : V3(...s));
  // Gathers geometry by finish and bakes one mesh for each.
  class Clay {
    constructor() { this.m = new Map(); }
    add(mat, geo, mx) { if (mx) geo.applyMatrix4(mx); if (!this.m.has(mat)) this.m.set(mat, []); this.m.get(mat).push(geo); return geo; }
    into(g) {
      for (const [mat, list] of this.m) {
        let nv = 0, ni = 0; for (const q of list) { nv += q.attributes.position.count; ni += q.index ? q.index.count : q.attributes.position.count; }
        const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), I = new Uint32Array(ni); let v = 0, k = 0;
        for (const q of list) {
          const c = q.attributes.position.count;
          P.set(q.attributes.position.array, v * 3); N.set(q.attributes.normal.array, v * 3); if (q.attributes.uv) U.set(q.attributes.uv.array, v * 2);
          if (q.index) { const a = q.index.array; for (let i = 0; i < a.length; i++) I[k++] = a[i] + v; } else for (let i = 0; i < c; i++) I[k++] = v + i;
          v += c;
        }
        const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(P, 3)); geo.setAttribute('normal', new T.BufferAttribute(N, 3)); geo.setAttribute('uv', new T.BufferAttribute(U, 2)); geo.setIndex(new T.BufferAttribute(I, 1));
        const m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m);
      }
      return g;
    }
  }

  // Sheet copper: hammered plates with riveted seams, as a tint and a bump shared by both finishes.
  let libSkin;
  function libertyMats(copper) {
    libSkin = libSkin || (() => {
      const draw = bump => cv(512, 512, c => {
        const R = rng(1886);
        c.fillStyle = bump ? '#808080' : '#d8d8d8'; c.fillRect(0, 0, 512, 512);
        for (let y = 0; y < 512; y += 64) for (let x = -(y / 64 % 2) * 32; x < 512; x += 64) {
          const l = R(), v = bump ? 127 + l * 5 | 0 : 226 + l * 26 | 0; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(x + 1, y + 1, 63, 63);
          for (let i = 0; i < 26; i++) { c.fillStyle = bump ? 'rgba(255,255,255,.1)' : `rgba(${R() < .5 ? '255,255,255' : '90,90,90'},.05)`; c.beginPath(); c.arc(x + R() * 64, y + R() * 64, 3 + R() * 7, 0, tau); c.fill(); }
          c.fillStyle = bump ? '#6c6c6c' : '#cfcfcf'; c.fillRect(x, y, 64, 1); c.fillRect(x, y, 1, 64);
          if (bump) { c.fillStyle = '#b0b0b0'; for (let i = 6; i < 64; i += 13) { c.fillRect(x + i, y + 3, 2, 2); c.fillRect(x + 3, y + i, 2, 2); } }
        }
      });
      const map = tex(draw(false)), bump = tex(draw(true), false);
      for (const t of [map, bump]) t.repeat.set(1 / 11.2, 1 / 8);      // plates about 1.4 x 1 m
      return { map, bump };
    })();
    const skin = { map: libSkin.map, bumpMap: libSkin.bump, bumpScale: .018 };
    return copper
      ? { skin: std('#8c5230', .62, .4, { ...skin, envMapIntensity: .55 }), dark: std('#2b1a12', .8, .2), gold: std('#f0b93c', .3, .85, { emissive: '#ff9a1e', emissiveIntensity: .55 }) }
      : { skin: std('#68a892', .72, .12, { ...skin, envMapIntensity: .5 }), dark: std('#1d3a33', .85, .1), gold: std('#f0b93c', .3, .85, { emissive: '#ff9a1e', emissiveIntensity: .55 }) };
  }

  // The figure itself. q scales the tessellation: 1 for the close views, about .3 for the far level.
  function libertyFigure(M, q = 1) {
    const clay = new Clay(), full = q > .6, seg = n => Math.max(8, Math.round(n * q / 2) * 2), cu = M.skin;
    const TX = LIB_TX, TZ = LIB_TZ, DECK = LIB_DECK;

    // ---- robes: the stola in deep vertical pleats, the palla wrapped over it from the left shoulder to the right hip
    const prof = track([   // y: left half-width, right half-width, front depth, back depth, centre x
      [.3, 6.2, 6.2, 5.5, 5.7, 0], [1.2, 5.9, 5.9, 5.2, 5.3, 0], [5, 5.4, 5.4, 4.7, 4.6, .05], [11, 5.0, 4.9, 4.3, 4.1, .15], [16.5, 5.0, 4.85, 4.0, 3.9, .2],
      [21, 4.75, 4.55, 3.6, 3.5, .1], [24.2, 4.7, 4.7, 3.5, 3.3, 0], [25.6, 4.5, 4.7, 3.1, 3.1, 0], [26.4, 4.0, 4.3, 2.7, 2.8, 0], [27, 3.1, 3.5, 2.2, 2.4, 0], [27.4, 2.1, 2.4, 1.6, 1.8, 0], [27.7, .9, .9, .8, .9, 0]]);
    clay.add(cu, loft(seg(184), seg(156), (u, v, p) => {
      const y = .3 + 27.4 * v, [aL, aR, bf, bb, cx] = prof(y), a = u * tau, c = Math.cos(a), s = Math.sin(a);
      if (v >= 1) { p[0] = cx; p[1] = 27.76; p[2] = -.1; return; }
      const n = 2.5 - .3 * sstep(17, 23, y) - .2 * sstep(24.5, 26.5, y);
      let r = Math.pow(Math.pow(Math.abs(c) / (c >= 0 ? aL : aR), n) + Math.pow(Math.abs(s) / (s >= 0 ? bf : bb), n), -1 / n);
      const sa = Math.acos(Math.max(-1, Math.min(1, c)));      // 0 at her left side, pi at the torch side
      const yE = 13.4 - 1.5 * sa + (s >= 0 ? .5 : 1.6) * Math.sin(sa), yU = 27.9 - 2.7 * Math.max(0, sa - 1.15);
      const pal = sstep(yE - .12, yE + .12, y) * (1 - sstep(yU - .12, yU + .12, y));
      const th = a + .1 * Math.sin(2 * a + .7) + .05 * Math.sin(5 * a + 1.3), hem = sstep(14, 0, y);
      const dS = (.3 + .4 * hem) * (crease(7.5 * th + .25 * Math.sin(.5 * y + 3 * a), .55) - .62) + .07 * (crease(15.5 * th + 1 + .3 * Math.sin(.8 * y), .7) - .6);
      const qd = y + 1.9 * sa + (s >= 0 ? .8 : -.6) * Math.sin(sa);
      const dP = (.26 * (crease(pi * qd / 1.9 + .5 * Math.sin(2.3 * sa + .35 * y), .6) - .62) + .08 * (crease(pi * qd / .7 + 1.1 + .4 * Math.sin(3 * sa - .5 * y), .75) - .6)) * sstep(27.6, 26, y) + .22;
      let d = dS * (1 - pal) + dP * pal + .1 * Math.exp(-(((y - yE) / .22) ** 2));
      d *= sstep(27.75, 26.9, y);
      r += d;
      r += .9 * gauss(wrap(a - pi / 2 - .45), y, 0, 11.8, .42, 2.6) + .3 * gauss(wrap(a - pi / 2 - .45), y, 0, 16, .5, 3);      // right knee, forward
      r += .28 * gauss(wrap(a - pi / 2 + .42), y, 0, 9, .36, 6);                                                              // the standing leg
      r += .38 * (gauss(wrap(a - pi / 2 - .42), y, 0, 23.5, .3, 1) + gauss(wrap(a - pi / 2 + .42), y, 0, 23.5, .3, 1));
      r += .75 * Math.exp(-((wrap(a - .12) / .5) ** 2)) * sstep(18.5, 21, y) * sstep(27.2, 25.5, y);                           // left upper arm under the palla
      r += 1.1 * gauss(wrap(a + pi / 2 + .5), y, 0, 0, .5, 2.6);                                                               // train drawn back to the raised heel
      const fall = Math.exp(-((wrap(a - .5) / .62) ** 2)) * sstep(10.3 + .7 * crease(5 * a + .4, 1), 10.9 + .7 * crease(5 * a + .4, 1), y) * sstep(21.5, 19, y);   // the palla falling from the tablet arm
      r += fall * (1.25 + .34 * (crease(8 * a + .3 * Math.sin(.6 * y), .55) - .6) - .5 * d);
      r *= 1 + .05 * sstep(1.4, .3, y);
      p[0] = cx + r * c; p[1] = y; p[2] = -.1 * sstep(20, 26, y) + r * s;
    }));

    // ---- head: brow, straight nose, firm lips and heavy chin; hair drawn back in waves to a knot
    const HZ = .25, hy = lin([[0, 27.95], [.07, 28.5], [.72, 31.75], [.9, 33.25], [1, 33.86]]);
    const hw = track([   // y: half-width, front depth, back depth
      [27.9, 1.02, 1.0, 1.05], [28.45, .98, 1.02, 1.05], [28.6, .85, 1.25, 1.08], [28.75, .93, 1.62, 1.1], [28.95, 1.1, 1.7, 1.15], [29.5, 1.4, 1.72, 1.42], [30.3, 1.62, 1.7, 1.8],
      [31.3, 1.68, 1.76, 1.95], [32.3, 1.6, 1.7, 1.85], [33.1, 1.3, 1.3, 1.42], [33.6, .8, .78, .85], [33.86, 0, 0, 0]]);
    clay.add(cu, loft(seg(108), seg(116), (u, v, p) => {
      let y = hy(v); const [w, df, db] = hw(y), wq = 2 * u - 1, ph = pi * wq * (.45 + .55 * wq * wq), c = Math.cos(ph), s = Math.sin(ph), e = .96;
      let x = w * Math.sign(s) * Math.pow(Math.abs(s), e), z = (c >= 0 ? df : db) * Math.sign(c) * Math.pow(Math.abs(c), e);
      const g = sstep(.05, .55, c), ax = Math.abs(x);
      if (g > 0) {
        const t = Math.min(1, Math.max(0, (31.3 - y) / 1.4)), ex = (ax - .72) / .4, ey = (y - 30.93 - .05 * ex) / .16, el = ex * ex + ey * ey; let f = 0;
        f += (.1 + .5 * Math.pow(t, 1.2)) * Math.exp(-Math.pow(ax / (.125 + .12 * t), 2.3)) * sstep(29.82, 29.97, y) * sstep(31.6, 31.25, y);       // nose, straight from the brow
        f += .15 * gauss(ax, y, .25, 29.98, .13, .12);
        f += .2 * Math.exp(-(((y - 31.3 + .14 * (ax / 1.2) ** 2) / .16) ** 2)) * sstep(.06, .28, ax) * sstep(1.6, 1.15, ax);                        // brow
        f -= .24 * gauss(ax, y, .72, 30.98, .46, .2);                                                                                               // sockets
        f += .13 * Math.max(0, 1 - el) + .06 * Math.exp(-(((el - 1) / .42) ** 2));                                                                  // eyes within their lids
        f += .1 * gauss(ax, y, .98, 30.2, .5, .5);
        f += .19 * gauss(x, y, 0, 29.57, .4, .1) - .04 * gauss(x, y, 0, 29.74, .07, .09);
        f += .18 * gauss(x, y, 0, 29.3, .33, .1);
        f -= .12 * Math.exp(-(((y - 29.44 + .05 * (x / .45) ** 2) / .045) ** 2)) * sstep(.6, .4, ax);
        f -= .07 * gauss(x, y, 0, 29.13, .3, .08);
        f += .2 * gauss(x, y, 0, 28.9, .4, .22);
        z += g * f;
      }
      const af = Math.abs(ph), yh = af < 1.15 ? 32.3 - .75 * (af / 1.15) ** 2 : af < 1.8 ? 31.55 - 2.3 * sstep(1.15, 1.8, af) : 29.25 - .75 * sstep(1.8, 2.6, af);
      const hm = sstep(yh - .07, yh + .07, y);
      if (hm > 0) {
        const dy = y - 31.2, lam = Math.atan2(x, dy * .944 - z * .33), pol = Math.acos((dy * -.33 + z * -.944) / (Math.hypot(x, dy, z) || 1));
        const k = 1 + hm * (.085 + .1 * sstep(.9, 1.5, af) * sstep(2.6, 1.9, af) + .05 * (crease(8 * lam + .6 * Math.sin(5 * pol), .6) - .55)) - (c > 0 ? .025 * hm * Math.exp(-((x / .08) ** 2)) : 0);
        x *= k; z *= k; y = 31.2 + dy * k;
      }
      p[0] = x; p[1] = y; p[2] = z + HZ;
    }, { flip: true, flat: true }));
    clay.add(cu, sweep([[0, 26.2, -.2], [0, 27.6, -.05], [0, 28.9, .25]], seg(32), 6, v => 1.5 - .5 * v + .14 * v * v));
    {
      const bun = new T.SphereGeometry(1, seg(28), seg(18)), bp = bun.attributes.position;
      for (let i = 0; i < bp.count; i++) { const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i), k = 1 + .07 * (crease(4 * Math.atan2(y, x) + 3 * z, .6) - .5); bp.setXYZ(i, x * k, y * k, z * k); }
      bun.computeVertexNormals(); clay.add(cu, bun, place([0, 30.3, -1.72 + HZ], [.3, 0, 0], [1, .86, .78]));
      for (const s of sides) clay.add(cu, sweep([[s * .4, 29.7, -1.45], [s * .55, 28.9, -1.55], [s * .5, 28.1, -1.75], [s * .62, 27.5, -2.05]], seg(12), seg(14), (v, a) => (.3 - .12 * v) * (1 + .18 * Math.sin(2 * a + 9 * v))));
    }

    // ---- crown: the diadem with its 25 windows and the seven rays
    {
      const CM = place([0, 32, .6], [.31, 0, 0]), sp = 1.62;
      const arcShape = new T.Shape(); arcShape.absarc(0, 0, 2.4, pi / 2 - sp, pi / 2 + sp, false); arcShape.absarc(0, 0, 1.45, pi / 2 + sp, pi / 2 - sp, true);
      const plate = new T.ExtrudeGeometry(arcShape, { depth: .26, bevelEnabled: false, curveSegments: seg(56) }); plate.translate(0, 0, -.13);
      clay.add(cu, plate, CM);
      for (const [r, t] of [[2.4, .09], [1.72, .07]]) clay.add(cu, new T.TorusGeometry(r, t, 6, seg(56), 2 * sp), place([0, 0, .1], [0, 0, pi / 2 - sp]).premultiply(CM));
      for (let i = 0; i < 25; i++) {
        const a = (i - 12) / 12 * 1.42;
        clay.add(M.dark, new T.BoxGeometry(.15, .44, .3), place([Math.sin(a) * 2.06, Math.cos(a) * 2.06, 0], [0, 0, -a]).premultiply(CM));
        if (full) clay.add(cu, new T.BoxGeometry(.05, .5, .36), place([Math.sin(a + .059) * 2.06, Math.cos(a + .059) * 2.06, 0], [0, 0, -a - .059]).premultiply(CM));
      }
      [2.74, 2.66, 2.5, 2.3].forEach((len, i) => {
        for (const s of i ? sides : [1]) {
          const a = s * i * .4, ray = new T.CylinderGeometry(.03, .34, len, 4, 1); ray.rotateY(pi / 4);
          clay.add(cu, ray, place([Math.sin(a) * (2.36 + len / 2), Math.cos(a) * (2.36 + len / 2), .02], [0, 0, -a], [1, 1, .42]).premultiply(CM));
        }
      });
    }

    // ---- torch arm: bare forearm, the sleeve of the stola fallen back to the shoulder
    const armPath = [[-3.6, 25.2, -.35], [-4.2, 26.9, -.4], [-4.55, 29.6, -.4], [-4.65, 32.3, -.35], [-4.5, 34.8, -.1], [-4.3, 36.6, .2], [-4.2, 37.5, .35]];
    const armR = track([[0, 1.5], [.13, 1.58], [.3, 1.42], [.5, 1.1], [.6, 1.18], [.72, 1.1], [.88, .86], [.95, .76], [1, .8]]);
    clay.add(cu, sweep(armPath, seg(40), seg(44), (v, a) => armR(v)[0] * (1 + .05 * Math.cos(a - 1.2) * sstep(.5, .7, v) * sstep(.95, .75, v))));
    clay.add(cu, sweep([[-3.2, 24.6, -.3], [-4.0, 26.6, -.42], [-4.45, 28.4, -.42], [-4.58, 29.7, -.4], [-4.6, 30.2, -.38]], seg(72), seg(36), (v, a) => {
      const lip = sstep(.93, 1, v), out = .5 + .5 * Math.cos(a - 1.9), R = 2.25 - .62 * sstep(0, .8, v) + (.42 - .2 * v) * out;      // hangs away from the arm on the outside
      const folds = (.16 + .2 * v) * (crease(3.5 * a + 1.2 * v + .5 * Math.sin(2 * a + 4 * v), .6) - .6) + .06 * (crease(pi * (v * 2.2 + .2 * Math.sin(a + 1)), .7) - .6);
      return (R + folds) * (1 - lip) + 1.38 * lip;
    }, { shift: (v, a) => -1.7 * v * (.5 + .5 * Math.cos(a - 1.9)) + .28 * v * Math.sin(5 * a + 1) - .5 * sstep(.93, 1, v) }));

    // ---- torch (the 1986 one): turned handle, gallery with its railing, gilded flame
    clay.add(cu, turned([[0, 36.95], [.3, 37], [.46, 37.2], [.36, 37.4], [.5, 37.52], [.52, 39.9], [.62, 40.08], [.74, 40.24], [.6, 40.44], [.68, 40.7], [.86, 40.95], [1.1, 41.25], [1.36, 41.55], [1.5, 41.85], [1.84, 41.98], [1.92, 42.14], [1.86, 42.3], [1.86, DECK], [0, DECK]], seg(48), TX, TZ,
      (a, y) => y > 40.6 && y < 41.9 ? 1 + .05 * Math.cos(12 * a) : 1));
    clay.add(cu, turned([[1.02, DECK], [1.06, DECK + .16], [.92, DECK + .3], [.84, DECK + .5], [.94, DECK + .64], [.9, DECK + .72], [0, DECK + .72]], seg(32), TX, TZ));
    for (const [h, t] of [[.95, .07], [.12, .05]]) clay.add(cu, new T.TorusGeometry(1.78, t, 6, seg(48)), place([TX, DECK + h, TZ], [pi / 2, 0, 0]));
    for (let i = 0; i < 24; i++) {
      const a = i * tau / 24, b = a + tau / 48, at = (ang, y) => [TX + Math.cos(ang) * 1.78, DECK + y, TZ + Math.sin(ang) * 1.78];
      clay.add(cu, new T.BoxGeometry(.08, .95, .08), place(at(a, .475), [0, -a, 0]));
      if (full) for (const s of sides) clay.add(cu, new T.BoxGeometry(.035, .95, .035), place(at(b, .52), [0, -b, 0]).multiply(new T.Matrix4().makeRotationX(s * .5)));
    }
    const flameR = track([[0, .8], [.1, 1.02], [.28, 1.12], [.5, .95], [.7, .64], [.87, .32], [1, 0]]);
    clay.add(M.gold, loft(seg(44), seg(40), (u, v, p) => {
      const a = u * tau, r = flameR(v)[0] * (1 + (.08 + .3 * v) * (crease(2.5 * a + 3.4 * v + .6 * Math.sin(a), .7) - .6));
      p[0] = TX + .32 * v * v + Math.cos(a) * r; p[1] = DECK + .66 + (46.05 - DECK - .66) * v; p[2] = TZ - .18 * v * v + Math.sin(a) * r;
    }));
    {   // the hand closed round the handle
      const pa = 2.24, R = .8;      // the palm lies behind and outside the handle
      clay.add(cu, new T.SphereGeometry(1, seg(20), seg(14)), place([TX + Math.cos(pa) * .62, 38.55, TZ - Math.sin(pa) * .62], [0, pa, 0], [.78, 1.35, 1.0]));
      for (let i = 0; i < 4; i++) {
        const arc = 3.9 + (i === 3 ? -.3 : 0), fin = new T.TorusGeometry(R, .29 - (i === 3 ? .03 : 0), seg(10), seg(22), arc);
        clay.add(cu, fin, new T.Matrix4().makeTranslation(TX, 37.8 + i * .52, TZ).multiply(new T.Matrix4().makeRotationY(pa + 1.05)).multiply(new T.Matrix4().makeRotationX(-pi / 2)));
        clay.add(cu, new T.SphereGeometry(.29, 8, 6), place([TX + Math.cos(pa + 1.05 + arc) * R, 37.8 + i * .52, TZ - Math.sin(pa + 1.05 + arc) * R]));
      }
      clay.add(cu, sweep([[-4.5, 37.9, .75], [-4.42, 38.5, 1.3], [-4.0, 39.0, 1.72], [-3.5, 39.3, 1.78]], seg(12), seg(12), v => .33 - .1 * v * v));
      clay.add(cu, new T.SphereGeometry(.24, 8, 6), place([-3.5, 39.3, 1.78]));
    }

    // ---- tablet, held against the left side: JULY IV MDCCLXXVI
    const TM = (() => { const n = V3(.36, .1, .93).normalize(), up = V3(-.06, .97, -.2); up.addScaledVector(n, -up.dot(n)).normalize(); return new T.Matrix4().makeBasis(V3().crossVectors(up, n), up, n).setPosition(5.3, 22.35, 2.75); })();
    {
      const tab = new T.Shape(), hw2 = 2.07, hh = 3.595, ear = .16;
      tab.moveTo(-hw2, -hh); tab.lineTo(hw2, -hh); tab.lineTo(hw2, -hh + .5); tab.lineTo(hw2 - ear, -hh + .66); tab.lineTo(hw2 - ear, hh - .66); tab.lineTo(hw2, hh - .5); tab.lineTo(hw2, hh); tab.lineTo(-hw2, hh); tab.lineTo(-hw2, hh - .5); tab.lineTo(-hw2 + ear, hh - .66); tab.lineTo(-hw2 + ear, -hh + .66); tab.lineTo(-hw2, -hh + .5); tab.lineTo(-hw2, -hh);
      const slab = new T.ExtrudeGeometry(tab, { depth: .53, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 1 }); slab.translate(0, 0, -.265);
      clay.add(cu, slab, TM.clone());
      if (full) {
        const G = { J: [[[.75, 1], [.75, .22], [.55, 0], [.25, 0], [.08, .2]]], U: [[[.05, 1], [.05, .25], [.28, 0], [.72, 0], [.95, .25], [.95, 1]]], L: [[[.1, 1], [.1, 0], [.85, 0]]], Y: [[[0, 1], [.5, .5], [1, 1]], [[.5, .5], [.5, 0]]], I: [[[.5, 0], [.5, 1]]], V: [[[0, 1], [.5, 0], [1, 1]]],
          M: [[[0, 0], [0, 1], [.5, .3], [1, 1], [1, 0]]], D: [[[.08, 0], [.08, 1], [.55, 1], [.92, .75], [.92, .25], [.55, 0], [.08, 0]]], C: [[[.92, .8], [.66, 1], [.32, 1], [.05, .72], [.05, .28], [.32, 0], [.66, 0], [.92, .2]]], X: [[[0, 0], [1, 1]], [[0, 1], [1, 0]]] };
        const line = (txt, y, w, h, gap) => {
          let x = -(txt.length * w + (txt.length - 1) * gap) / 2;
          for (const ch of txt) {
            if (G[ch]) for (const st of G[ch]) for (let i = 0; i < st.length - 1; i++) {
              const a = st[i], b = st[i + 1], dx = (b[0] - a[0]) * w, dy = (b[1] - a[1]) * h, len = Math.hypot(dx, dy);
              clay.add(M.dark, new T.BoxGeometry(len + .07, .085, .05), place([x + (a[0] + b[0]) / 2 * w, y + (a[1] + b[1]) / 2 * h, .31], [0, 0, Math.atan2(dy, dx)]).premultiply(TM));
            }
            x += w + gap;
          }
        };
        line('JULY IV', .75, .36, .7, .13); line('MDCCLXXVI', -.5, .3, .7, .1);
      }
      // left forearm under the tablet and the hand over its lower edge
      clay.add(cu, sweep([[5.3, 20.6, -1.2], [5.5, 19.1, 1.2], [4.9, 18.45, 3.0]], seg(24), seg(14), v => 1.15 - .33 * v));
      const L3 = (w, u, n) => V3(w, u, n).applyMatrix4(TM).toArray();
      clay.add(cu, new T.SphereGeometry(1, seg(18), seg(12)), place([0, 0, 0], [0, 0, 0], [1.35, .6, .85]).premultiply(new T.Matrix4().makeTranslation(-.95, -4.15, -.25)).premultiply(TM));
      [-1.75, -1.18, -.62, -.08].forEach((w, i) => {
        const top = [-2.75, -2.5, -2.55, -2.85][i];
        clay.add(cu, sweep([L3(w, -4.0, -.3), L3(w, -4.12, .25), L3(w, -3.72, .6), L3(w, (top - 3.72) / 2, .64), L3(w, top, .56)], seg(12), seg(16), v => .28 - .05 * v));
        clay.add(cu, new T.SphereGeometry(.23, 8, 6), place(L3(w, top, .56)));
      });
      clay.add(cu, sweep([L3(-2.35, -3.9, -.3), L3(-2.62, -3.3, 0), L3(-2.5, -2.6, .3)], seg(12), seg(10), v => .32 - .08 * v));
      clay.add(cu, new T.SphereGeometry(.24, 8, 6), place(L3(-2.5, -2.6, .3)));
    }

    // ---- feet, the low copper base, and the broken shackle and chain
    clay.add(cu, turned([[0, .5], [6.7, .5], [6.85, .36], [6.85, 0]], seg(64), 0, 0));
    clay.add(cu, new T.BoxGeometry(1.7, .28, 2.6), place([1.7, .62, 5.45], [0, -.1, 0]));
    for (let i = 0; i < 5; i++) clay.add(cu, new T.SphereGeometry(1, 10, 8), place([1.05 + i * .34, .93 - i * .03, 6.4 - i * .1], [0, -.1, 0], [.19 - i * .012, .2 - i * .015, .42]));
    clay.add(cu, new T.SphereGeometry(1, seg(14), seg(10)), place([-3.05, 1.2, -5.9], [-.7, .3, 0], [.62, .42, 1.2]));
    clay.add(cu, new T.BoxGeometry(1.5, .22, 2.6), place([-3.05, .95, -6.15], [-.7, .3, 0]));
    if (full) {
      const linkAt = (x, z, ry, flat) => clay.add(cu, new T.TorusGeometry(.3, .085, 6, 14), place([x, .6 + (flat ? 0 : .12), z], [flat ? pi / 2 : .5, ry, 0], [1.35, 1, 1]));
      for (let i = 0; i < 9; i++) linkAt(.3 - i * .5, 6.45 - .035 * i * i + (i % 2) * .05, .3 + i * .11, i % 2 === 0);
      clay.add(cu, new T.TorusGeometry(.62, .13, 8, 20, 4.6), place([3.1, .64, 6.0], [pi / 2, 0, .8]));
      for (let i = 0; i < 4; i++) linkAt(-2.2 - i * .45, -5.2 - i * .12, 1.2 + i * .2, i % 2 === 0);
    }
    const g = clay.into(new T.Group()); g.scale.setScalar(LIB_K); g.position.y = 53;
    return g;
  }

  // The statue stands on the shared island (liberty-island.js), at true scale and facing the way it does.
  function liberty(S, x, z, sc = 1, o = {}) {
    if (K.libertyIsland) return K.libertyIsland(S, x, z, o);
    const g = new T.Group(); g.position.set(x, 0, z); g.scale.setScalar(sc); g.rotation.y = o.ry || 0;
    const granite = std('#968d80', .9);
    const st = new T.Shape(); for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2, r = i % 2 ? 46 : 62; i ? st.lineTo(Math.cos(a) * r, Math.sin(a) * r) : st.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const fort = new T.Mesh(new T.ExtrudeGeometry(st, { depth: 7, bevelEnabled: false }), std('#a29a8c', .9)); fort.rotation.x = -Math.PI / 2; fort.castShadow = fort.receiveShadow = true; g.add(fort);
    const cap=std('#c7baa6',.79), recess=std('#48443d',.85);
    for(const [y,w,h] of [[7,34,3],[10,30,6],[16,28,1],[17,23,20],[37,25,1.2],[38.2,20,6],[44.2,24,1],[45.2,20,5.8],[51,21,1],[52,17,1]])
      g.add(box(w,h,w,h>2?granite:cap,0,y+h/2,0));
    for(let j=0;j<4;j++){
      const side=new T.Group();side.rotation.y=j*pi/2;g.add(side);
      for(let i=-4;i<=4;i++){
        side.add(box(1.25,4,.18,recess,i*2,41.1,10),box(.54,5.8,.9,cap,i*2,41.1,10.5));
        side.add(box(.3,18,.45,cap,i*2.55,27,11.55));
      }
      for(let i=0;i<8;i++)side.add(box(23.4,.16,.45,cap,0,18+i*2.5,11.5));
      finish(side);
    }
    for(let i=0;i<22;i++){
      const a=i*pi/11,r=i%2?46:62,b=a+pi/11,q=i%2?62:46;
      g.add(rod(V3(r*Math.cos(a),7,-r*Math.sin(a)),V3(q*Math.cos(b),7,-q*Math.sin(b)),.54,cap));
    }
    finish(g);
    // Full sculpt up close; a light version of the same figure from across the harbour and on the city map.
    const M = libertyMats(o.copper), lod = new T.LOD();
    if (o.lod !== 'far') lod.addLevel(libertyFigure(M, 1), 0);
    if (o.lod !== 'near') lod.addLevel(libertyFigure(M, .3), o.lod === 'far' ? 0 : 520 * sc);
    g.add(lod);
    S.add(g);
    g.add(glow(S, '#ffc457', 22, -4.5, 107, 1.2, .9));
    return g;
  }

  // ---------------- vintage car (1940s)
  function oldCar(col, x, z, ry = 0) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
    const paint = std(col, .25, .4), chrome = std('#ddd', .15, 1), tire = std('#111', .9);
    const b = new T.Mesh(new T.CapsuleGeometry(.85, 3.4, 6, 12), paint); b.rotation.z = Math.PI / 2; b.scale.set(1, 1.15, .62); b.position.y = 1; b.castShadow = true; g.add(b);
    const cab = new T.Mesh(new T.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), paint); cab.scale.set(1.6, .9, .85); cab.position.set(-.3, 1.5, 0); g.add(cab);
    for (const [wx, wz] of [[1.5, .85], [1.5, -.85], [-1.5, .85], [-1.5, -.85]]) { const w = cyl(.45, .45, .3, tire, 14); w.rotation.x = Math.PI / 2; w.position.set(wx, .45, wz); g.add(w); }
    g.add(box(.1, .4, 1, chrome, 2.6, .8, 0));
    const glass=std('#223643',.14,.38);
    for(const s of sides){
      for(const wx of [-1.5,1.5]){
        put(g,new T.CylinderGeometry(.26,.26,.08,24),chrome,wx,.45,s*1.024).rotation.x=pi/2;
        oval(g,paint,wx,.91,s*.8,.82,.27,.28);
      }
      for(const wx of [-.84,.21]){
        const pane=oval(g,glass,wx,1.46,s*.71,.5,.395,.116);
        pane.rotation.x=-s*.46;
      }
      g.add(box(3.54,.058,.072,chrome,0,1.034,s*.919));
      oval(g,chrome,2.5,1.08,s*.54,.14,.187,.187);
      oval(g,emis('#ffebb0',1.28),2.61,1.08,s*.54,.068,.144,.144);
      g.add(box(.16,.17,1.97,chrome,s*2.67,.53,0));
    }
    for(let i=-5;i<=5;i++)g.add(box(.028,.42,.034,tire,2.66,.8,i*.076));
    return finish(g);
  }

  // ---------------- Black Hawk-style chopper is K.heli. Hammer drone:
  function drone(S, x, y, z, ry = 0, fly = false) {
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry;
    const m = std('#6d7278', .35, .85), d = std('#2a2d31', .5, .7);
    g.add(box(1.1, 1.2, .7, m, 0, 1.75, 0), box(.8, .5, .55, d, 0, 1.0, 0));
    const hd = box(.5, .45, .5, m, 0, 2.6, 0); g.add(hd); g.add(box(.42, .1, .05, emis('#ff2a1a', 6), 0, 2.62, .27));
    for (const s of [-1, 1]) { const sh = new T.Mesh(new T.SphereGeometry(.32, 10, 8), m); sh.position.set(s * .72, 2.2, 0); g.add(sh); const a = box(.28, 1.2, .28, d, s * .78, 1.5, .1); a.rotation.x = -.6; g.add(a); g.add(box(.12, .12, .8, m, s * .78, 1.1, .6)); const l = box(.32, 1.1, .32, m, s * .3, .35, 0); g.add(l); }
    S.add(g);
    finish(g);
    if (fly) { const gl = glow(S, '#ffb36b', 3, 0, -.2, 0, .9); g.add(gl); gl.position.set(0, -.1, 0); }
    return g;
  }

  // ---------------- Unisphere
  function unisphere(S, x, z) {
    const g = new T.Group(); g.position.set(x, 0, z);
    const steel = std('#b8bfc6', .28, .55), R = 18.5, cy = 24;
    const glb = new T.Group(); glb.position.y = cy; glb.rotation.z = .4; g.add(glb);
    for (let i = 0; i < 12; i++) { const t = new T.Mesh(new T.TorusGeometry(R, .12, 5, 96), steel); t.rotation.y = i * Math.PI / 12; glb.add(t); }
    for (const lat of [-60, -40, -20, 0, 20, 40, 60]) { const a = lat * Math.PI / 180, t = new T.Mesh(new T.TorusGeometry(R * Math.cos(a), .12, 5, 96), steel); t.rotation.x = Math.PI / 2; t.position.y = R * Math.sin(a); glb.add(t); }
    const land = { NA: [[-165, 65], [-140, 70], [-95, 75], [-75, 62], [-55, 50], [-80, 30], [-97, 18], [-85, 10], [-105, 22], [-118, 33], [-125, 48], [-150, 58]], SA: [[-80, 10], [-60, 8], [-35, -6], [-40, -22], [-58, -38], [-70, -55], [-75, -40], [-72, -18], [-80, -5]], EA: [[-10, 36], [-9, 43], [-5, 48], [5, 52], [10, 58], [25, 70], [60, 72], [100, 78], [140, 72], [170, 65], [160, 58], [140, 52], [130, 40], [120, 30], [108, 18], [100, 8], [90, 22], [78, 8], [70, 20], [58, 25], [48, 30], [35, 36], [27, 40], [20, 38], [12, 44], [5, 43]], AF: [[-17, 15], [-15, 28], [-5, 35], [10, 37], [32, 31], [43, 12], [51, 11], [40, -15], [33, -27], [20, -35], [12, -17], [9, 4], [-8, 5]], AU: [[114, -22], [130, -12], [143, -11], [153, -27], [147, -38], [135, -35], [115, -34]], GL: [[-50, 60], [-20, 70], [-25, 82], [-60, 80]] };
    const am = tex(cv(1024, 512, gg => { gg.fillStyle = '#000'; gg.fillRect(0, 0, 1024, 512); gg.fillStyle = '#fff'; for (const k in land) { gg.beginPath(); land[k].forEach(([lo, la], i) => { const px = (lo + 180) / 360 * 1024, py = (90 - la) / 180 * 512; i ? gg.lineTo(px, py) : gg.moveTo(px, py); }); gg.fill(); } }), false);
    const sm = new T.Mesh(new T.SphereGeometry(R * .99, 96, 48), new T.MeshStandardMaterial({ color: '#a9b0b6', metalness: .58, roughness: .32, alphaMap: am, alphaTest: .5, side: T.DoubleSide }));
    sm.castShadow = true; glb.add(sm);
    for (const [rx, rz, rr] of [[.5, .2, 1.28], [-.4, .6, 1.34], [1.2, -.3, 1.22]]) { const t = new T.Mesh(new T.TorusGeometry(R * rr, .2, 6, 128), steel); t.rotation.set(rx, 0, rz); glb.add(t); const s = new T.Mesh(new T.SphereGeometry(.9, 12, 10), steel); s.position.set(R * rr, 0, 0); t.add(s); }
    for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283; g.add(rod(V3(Math.cos(a) * 7, 0, Math.sin(a) * 7), V3(0, cy - R + 1.5, 0), .9, steel)); }
    const base = cyl(10, 11, 1.2, std('#9a978f', .8), 40); base.position.y = .6; g.add(base);
    for(let i=0;i<3;i++){
      const a=i*tau/3;
      for(const s of sides) g.add(rod(V3(Math.cos(a)*8,1,Math.sin(a)*8),V3(Math.cos(a+s*.64)*4,6,Math.sin(a+s*.64)*4),.38,steel));
    }
    rim(g,steel,0,5.9,0,4,.49).rotation.x=pi/2;
    finish(glb); finish(g); S.add(g);
    S.up(t => { glb.rotation.y = t * .03; });
    return g;
  }

  // ---------------- ferry half (Staten Island Ferry, John F. Kennedy class)
  let ferryT;
  function ferryHalf(sign_) {
    const g = new T.Group();
    ferryT = ferryT || (() => { const t = tex(cv(128, 128, gg => { gg.fillStyle = '#e2661f'; gg.fillRect(0, 0, 128, 128); gg.fillStyle = '#16191c'; gg.fillRect(14, 34, 100, 56); gg.fillStyle = 'rgba(255,214,150,.9)'; gg.fillRect(18, 38, 92, 48); gg.fillStyle = '#f3efe6'; gg.fillRect(0, 0, 128, 8); })); t.repeat.set(1 / 4, 1 / 3.2); return t; })();
    const em = ferryT.clone(); em.needsUpdate = true; em.repeat.copy(ferryT.repeat);
    const shp = (L, Wd, r) => { const s = new T.Shape(); s.moveTo(0, -Wd / 2); s.lineTo(L - r, -Wd / 2); s.absarc(L - r, 0, Wd / 2, -Math.PI / 2, Math.PI / 2, false); s.lineTo(0, Wd / 2); s.lineTo(0, -Wd / 2); return s; };
    const hull = std('#e46a1e', .55, .1), sup = new T.MeshStandardMaterial({ map: ferryT, emissiveMap: em, emissive: '#ffffff', emissiveIntensity: .9, roughness: .5 });
    const layer = (L, Wd, h, y, mat) => { const m = new T.Mesh(new T.ExtrudeGeometry(shp(L, Wd, Wd / 2), { depth: h, bevelEnabled: false, curveSegments: 20 }), mat); m.rotation.x = -Math.PI / 2; m.position.y = y; m.castShadow = m.receiveShadow = true; g.add(m); };
    layer(45, 21, 5.5, -2.5, hull); layer(43, 19, 3.2, 3, sup); layer(41, 18, 3.2, 6.2, sup); layer(28, 14, 3, 9.4, sup);
    g.add(box(6, 3, 9, std('#e46a1e', .5), 34, 13.9, 0));
    g.add(box(1, .6, 21.2, std('#f3efe6', .6), 22, 3, 0));
    const stack = cyl(1.8, 2, 6, std('#1a1a1a', .6), 16); stack.position.set(3, 15, 0); g.add(stack);
    const dk = std('#1b1612', .9), R = rng(sign_ > 0 ? 3 : 8);
    for (let i = 0; i < 14; i++) g.add(box(1 + R() * 2, 1 + R() * 3, 1 + R() * 3, dk, R() * 1.2, -1 + R() * 12, (R() - .5) * 19));
    const white=std('#fff4de',.38,.22), black=std('#202736',.44,.27);
    layer(45.2,21.4,.52,1.6,black); layer(43.3,19.6,.22,6,white); layer(41.5,18.6,.24,9.4,white);
    g.add(box(8,.42,10,white,34,15.5,0),box(6,3.1,8,hull,34,10.93,0));
    g.add(rod(V3(33,15,0),V3(33,21,0),.12,white),box(.24,.17,5,white,33,19,0));
    for(const s of sides){
      g.add(box(6.1,1.21,.14,black,34,14.3,s*4.5));
      for(let i=0;i<=32;i++){
        g.add(box(.064,1,.064,white,i,10.1,s*9));
        if(i%4===0)rim(g,white,i,4.45,s*9.61,.46,.126);
      }
      for(const y of [9.94,10.56])g.add(box(32,.08,.08,white,16,y,s*9));
      for(let i=0;i<6;i++)g.add(box(.12,1.26,.19,hull,31.5+i,14.3,s*4.5));
    }
    finish(g); g.scale.x = sign_;
    return g;
  }

  // ---------------- Washington Square Arch
  function arch(S, x, z, ry = 0) {
    const sh = new T.Shape(); sh.moveTo(-11.8, 0); sh.lineTo(11.8, 0); sh.lineTo(11.8, 19); sh.lineTo(-11.8, 19); sh.lineTo(-11.8, 0);
    const h = new T.Path(); h.moveTo(-4.6, 0.01); h.lineTo(4.6, .01); h.lineTo(4.6, 11); h.absarc(0, 11, 4.6, 0, Math.PI, false); h.lineTo(-4.6, .01); sh.holes.push(h);
    const marble = std('#e4e0d6', .55), g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
    const m = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 9, bevelEnabled: false, curveSegments: 28 }), marble); m.position.z = -4.5; m.castShadow = m.receiveShadow = true; g.add(m);
    g.add(box(25, 1.4, 10, marble, 0, 19.7, 0), box(23, 3.4, 9, marble, 0, 22.1, 0), box(25, .8, 10, marble, 0, 24.2, 0));
    for (const s of [-1, 1]) { g.add(box(1.4, 16, .8, marble, s * 8.6, 8, 4.8)); g.add(box(1.4, 16, .8, marble, s * 8.6, 8, -4.8)); }
    for(const z of [-4.54,4.54])rim(g,marble,0,11,z,5,.37,pi);
    finish(g); S.add(g); return g;
  }

  // ---------------- Q-ship (Black Order ring ship)
  function qship(S, x, y, z, R) {
    const prof = [[.6, -.05], [.78, -.14], [.98, -.08], [1.04, 0], [.98, .08], [.78, .12], [.6, .04]].map(([r, h]) => new T.Vector2(r * R, h * R));
    const g = new T.Group(); g.position.set(x, y, z);
    const m = new T.Mesh(new T.LatheGeometry(prof, 128), std('#24272b', .38, .85)); m.castShadow = true; g.add(m);
    for (const r of [.7, .86, .96]) { const t = new T.Mesh(new T.TorusGeometry(r * R, .35, 4, 160), emis('#7fc4ff', 2.5)); t.rotation.x = Math.PI / 2; t.position.y = -.1 * R; g.add(t); }
    const rib=std('#565359',.39,.56), core=std('#19191d',.44,.38), flux=emis('#8ab7df',1.6);
    for(let i=0;i<96;i++){
      const a=i*tau/96;
      for(const s of sides){
        const rail=box(.036*R,.048*R,.365*R,i%4?rib:core,.81*R*Math.sin(a),s*.092*R,.81*R*Math.cos(a));
        rail.rotation.set(s*.15,a,0,'YXZ');g.add(rail);
      }
      const jaw=box(.033*R,.143*R,.065*R,core,.6*R*Math.sin(a),0,.6*R*Math.cos(a));
      jaw.rotation.y=a;g.add(jaw);
      if(i%3===0)oval(g,flux,.568*R*Math.sin(a),0,.568*R*Math.cos(a),.009*R,.047*R,.009*R);
    }
    finish(g);
    S.add(g); S.up(t => { g.rotation.y = t * .02; });
    return g;
  }

  // ---------------- Gargantos
  function gargantos(S, x, z) {
    const g = new T.Group(); g.position.set(x, 0, z);
    const skin = std('#5a6b47', .45, .15, { emissive: '#0b1208', emissiveIntensity: .2 });
    const body = new T.Mesh(new T.SphereGeometry(11, 48, 32), skin); body.scale.set(1, .85, .9); body.position.y = 22; body.castShadow = true; g.add(body);
    const bp = body.geometry.attributes.position; for (let i = 0; i < bp.count; i++) { const vx = bp.getX(i), vy = bp.getY(i), vz = bp.getZ(i), k = 1 + .05 * Math.sin(vx * .8 + vy * .5) * Math.cos(vz * .7); bp.setXYZ(i, vx * k, vy * k, vz * k); } body.geometry.computeVertexNormals();
    const eye = new T.Mesh(new T.SphereGeometry(6.2, 40, 30), std('#e9e1c9', .15, 0)); eye.position.set(0, 23, 6.5); g.add(eye);
    const irisMap=tex(cv(512,512,c=>{
      const R=rng(17);
      c.fillStyle='#904321'; c.fillRect(0,0,512,512);
      for(let i=0;i<1100;i++){
        const a=R()*tau;c.strokeStyle=R()<.4?'#55301e':'#f8aa42';c.lineWidth=R()*3;
        c.beginPath();c.moveTo(256,256);c.lineTo(256+Math.cos(a)*(170+85*R()),256+Math.sin(a)*(170+85*R()));c.stroke();
      }
    }));
    const iris=oval(g,std('#fff',.21,0,{map:irisMap}),0,23,11.31,4,4,1.73);
    iris.geometry=new T.SphereGeometry(1,48,32);
    const uv=iris.geometry.attributes.uv,pos=iris.geometry.attributes.position;
    for(let i=0;i<uv.count;i++)uv.setXY(i,.5+pos.getX(i)*.5,.5+pos.getY(i)*.5);
    const pupil=oval(g,std('#090505',.09),0,23,12.81,1.16,2.28,.51);
    oval(g,emis('#fff4d9',1.1),-1.12,24.34,13,.38,.38,.31);
    rim(g,skin,0,23,8.7,6.09,.95);
    const horn=std('#b39a67',.47), cup=std('#a96e54',.35);
    for(let i=0;i<32;i++){
      const a=i*tau/32;
      const spike=cyl(.04,.77,3.9,horn,7);
      orient(spike,V3(8*Math.cos(a),22+7*Math.sin(a),4),V3(11*Math.cos(a),22+10*Math.sin(a),6));g.add(spike);
    }
    // Keep the pupil independent from the static eye assembly.
    g.remove(pupil); finish(g); g.add(pupil);pupil.castShadow=pupil.receiveShadow=true;
    // Unit sections are transformed along each arm in local space. Two draws for all eleven arms.
    const links=new T.InstancedMesh(new T.CylinderGeometry(1,.91,3.55,12).rotateZ(pi/2).translate(1.5,0,0),skin,165);
    const suckers=new T.InstancedMesh(new T.TorusGeometry(.31,.1,5,10).rotateX(pi/2),cup,330);
    for(const part of [links,suckers]){
      part.castShadow=part.receiveShadow=true;
      part.instanceMatrix.setUsage(T.DynamicDrawUsage); g.add(part);
    }
    const frame=new T.Matrix4(), local=new T.Matrix4(), rot=new T.Euler(), stretch=V3(1,1,1);
    function update(t){
      g.position.y=Math.sin(t*.9)*.45;
      pupil.position.x=Math.sin(t*.5)*.8;
      for(let k=0;k<11;k++){
        const a=k*tau/11;
        frame.makeRotationFromEuler(rot.set(0,-a,k%3===0?.53:-.92)).setPosition(8*Math.cos(a),14,7*Math.sin(a));
        for(let i=0;i<15;i++){
          const r=2-1.8*i/16, index=k*15+i;
          const bend=Math.sin(t*1.1+k*1.7+i*.35)*.092+(k%3===0?-.074:i<6?.12:.045);
          const yaw=Math.cos(t*.7+k+i*.3)*.12;
          frame.multiply(local.makeRotationFromEuler(rot.set(0,yaw,bend)).setPosition(i?3:0,0,0));
          links.setMatrixAt(index,local.copy(frame).scale(stretch.set(1,r,r)));
          for(let j=0;j<2;j++){
            local.makeTranslation(.72+j*1.46,-.88*r,0).scale(stretch.setScalar(r));
            suckers.setMatrixAt(index*2+j,local.premultiply(frame));
          }
        }
      }
      links.instanceMatrix.needsUpdate=suckers.instanceMatrix.needsUpdate=true;
    }
    update(0); S.add(g); S.up(update);
    return g;
  }

  // ---------------- NYC bus
  let busT;
  function bus(x, y, z, ry = 0, rx = 0, rz = 0) {
    busT = busT || tex(cv(256, 64, gg => { gg.fillStyle = '#f1f1ee'; gg.fillRect(0, 0, 256, 64); gg.fillStyle = '#1b2733'; gg.fillRect(6, 10, 244, 24); gg.fillStyle = '#1f5fae'; gg.fillRect(0, 44, 256, 8); }));
    const t = busT.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = T.ClampToEdgeWrapping;
    const m=box(12.2,3.2,2.6,std('#eef1ee',.4,.17,{map:t}),x,y,z);m.rotation.set(rx,ry,rz);
    const glass=std('#1b303e',.2,.32), rubber=std('#1e2225',.86), metal=std('#afb9bc',.37,.42);
    const lamps=emis('#ffe9ae',1.6);
    for(const s of sides){
      for(const dx of [-3.98,3.69]){
        put(m,new T.CylinderGeometry(.55,.55,.34,24),rubber,dx,-1.37,s*1.24).rotation.x=pi/2;
        put(m,new T.CylinderGeometry(.31,.31,.06,18),metal,dx,-1.37,s*1.43).rotation.x=pi/2;
      }
      for(let i=-5;i<=5;i++)m.add(box(.073,1.24,.06,metal,i,.50,s*1.313));
      for(const dx of [1.75,4.98]){
        m.add(box(1.19,2.63,.07,glass,dx,-.196,s*1.339),box(.076,2.63,.09,metal,dx,-.196,s*1.358));
      }
      m.add(box(.12,.22,2.66,rubber,s*6.12,-1.337,0),box(.15,1.48,2.55,glass,s*6.12,.54,0));
      m.add(box(.18,.2,.38,lamps,6.16,-.83,s*.94),box(.22,.39,.17,rubber,5.99,.67,s*1.45));
    }
    m.add(box(4.6,.3,2.12,metal,-1.83,1.73,0));
    for(let i=0;i<16;i++)m.add(box(.11,.04,1.83,rubber,-3.91+i*.21,1.91,0));
    return finish(m);
  }

  // ---------------- big glass tower (generic)
  function glassTower(S, x, z, w, d, h, style = 'blue', lit = 1) {
    const b = new Batch(), rf = new Batch(); b.box(x, z, w, d, 0, h, 0, 0, rf);
    S.add(b.mesh(facadeMat(style, lit)), rf.mesh(std('#333', .8)));
  }

  // fire escapes along street facades: items {x,z,w,h,ang} (edge midpoint, length, height, edge angle)
  function fireEscapes(S, items) {
    const B = new Batch();
    for (const it of items) {
      const nx = -Math.sin(it.ang), nz = Math.cos(it.ang), w = Math.min(it.w * .45, 8), rot = -it.ang;
      const at = o => [it.x + nx * o, it.z + nz * o];
      for (let y = 4.6; y < it.h - 2; y += 3.6) {
        const [px, pz] = at(.8), [rx, rz] = at(1.55);
        B.box(px, pz, w, 1.5, y, .14, rot); B.box(rx, rz, w, .08, y + .14, 1, rot);
        for (let s = 0; s < 8; s++) { const k = -w / 2 + .6 + s * (w - 1.2) / 8, [sx, sz] = [px + Math.cos(it.ang) * k, pz + Math.sin(it.ang) * k]; B.box(sx, sz, .8, .7, y - 3.4 + s * 3.4 / 8, .08, rot); }
      }
    }
    S.add(B.mesh(std('#141618', .55, .6)));
  }

  // ---------------- Sanctum Sanctorum, 177A Bleecker Street
  // There is one Sanctum: SANCTUM.model (scenes/sanctum-model.js), stood on its real lots by the MCU
  // sites registry (mcu-sites.js). This stays for callers that want it somewhere else: the same model,
  // centred on (x, z), front facing local +z.
  function sanctum(S, x, z, ry = 0, lit = 1) {
    if (!window.SANCTUM) return null;
    const A = SANCTUM.kit(S), d = 14;
    A.at(x + Math.sin(ry) * d / 2, 0, z + Math.cos(ry) * d / 2, ry, () => SANCTUM.model(A, { depth: d, lit: Math.max(.15, Math.min(.8, .5 * lit)) }));
    for (const mesh of A.finish(true)) if (mesh.isInstancedMesh) mesh.frustumCulled = false;
    return null;
  }

  return { sanctum, tower, grandCentral, chrysler, portal, leviathan, swarm, liberty, libertyFigure, libertyMats, oldCar, drone, unisphere, ferryHalf, arch, qship, gargantos, bus, glassTower, fireEscapes, rod, orient, V3 };
})();
