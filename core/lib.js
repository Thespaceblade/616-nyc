// 616 NYC — procedural toolkit. Units are metres; +x east, +z south, +y up.
window.K = (() => {
  const T = THREE;
  T.ColorManagement.legacyMode = false;

  const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const cv = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
  const tex = (c, srgb = true) => { const t = new T.CanvasTexture(c); if (srgb) t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; };
  const C = h => new T.Color(h);
  const OUT = '\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n';

  // ---------- facades: one tile = 4 bays x 6 floors = 12.8m x 21.6m
  const TW = 12.8, TH = 21.6;
  const STY = {
    glass: { base: '#3a4855', frame: '#8a98a3', win: ['#1d2a36', '#263848', '#33495c'], lit: .2, cw: 1 },
    dark: { base: '#171b21', frame: '#3a424c', win: ['#0e1318', '#151c24', '#1d2631'], lit: .24, cw: 1 },
    blue: { base: '#2c4a63', frame: '#9fb6c6', win: ['#284a66', '#35607f', '#4b7898'], lit: .14, cw: 1 },
    stone: { base: '#b6a891', frame: '#d6ccb9', win: ['#232427', '#2d2f33', '#1d1e21'], lit: .28 },
    deco: { base: '#c4b9a5', frame: '#ddd4c3', win: ['#26272a', '#303135', '#1f2023'], lit: .26, piers: 1 },
    brick: { base: '#7a3d2b', frame: '#dcd2c1', win: ['#1d1b1b', '#282524', '#161515'], lit: .32, brick: 1 },
    red: { base: '#8c4a35', frame: '#e6dccb', win: ['#1d1b1b', '#282524'], lit: .3, brick: 1 },
    brown: { base: '#5a3a2c', frame: '#cfc2ad', win: ['#1b1918', '#24201f'], lit: .34, brick: 1 },
    white: { base: '#ada99f', frame: '#ccc5b6', win: ['#2b2e33', '#353940'], lit: .22 },
  };
  // Library atlases live across scene evictions. Cloned maps have independent
  // transforms and are owned by the scenes which use them.
  const permanent = new WeakSet(), users = new WeakMap();
  function shared(resource) { permanent.add(resource); return resource; }
  const fcache = {};
  function facade(name, variant = 0) {
    const key = name + variant;
    if (fcache[key]) return fcache[key];
    const s = STY[name], W = 512, H = 512, bw = W/4, fh = H/6;
    const R = rng(name.length * 977 + name.charCodeAt(0) + variant * 139);
    // Coordinates within one bay, from the top. Also used by the raised trim.
    const lightsAcross=s.cw?variant+2:variant===2?4:variant===1?1:2;
    const transom=s.cw && variant!==2 ? -1 : variant===2 ? .33 : .49;
    const panes = s.cw ? [[.02, [.09,.04,.16][variant], .96, [.78,.92,.66][variant]]]
      : variant === 1 ? [[.24,.14,.52,.68]]
      : variant === 2 ? [[.1,.17,.8,.63]]
      : s.piers ? [[.22,.14,.56,.72]] : [[.12,.2,.3,.58],[.58,.2,.3,.58]];
    const map = cv(W,H,()=>{}), emi = cv(W,H,()=>{});
    const g = map.getContext('2d'), e = emi.getContext('2d');
    const rect = (col,x,y,w,h) => { g.fillStyle=col; g.fillRect(x,y,w,h); };
    rect(s.base,0,0,W,H);
    e.fillStyle='#000'; e.fillRect(0,0,W,H);
    if (!s.cw) {
      const rows=s.brick?240:36, cols=s.brick?58:10;
      const dx=W/cols, dy=H/rows;
      for(let j=0;j<rows;j++) for(let i=-1;i<cols;i++){
        const x=(i+(j%2)*.5)*dx,y=j*dy;
        rect(R()<.5?'rgba(25,12,5,.09)':'rgba(255,235,204,.06)',x,y,dx,dy);
        rect('rgba(32,19,12,.24)',x,y,dx,.55);
        rect('rgba(35,24,13,.18)',x,y,.65,dy);
      }
    }
    for(let b=0;b<4;b++) {
      const x=b*bw;
      if(s.piers || s.cw) {
        const w=s.cw?3:10;
        rect(s.frame,x,0,w,H); rect('#0004',x+w,0,w*.45,H);
        rect('#fffa',x,0,1,H);
      }
      for(let f=0;f<6;f++) {
        const y=f*fh;
        if(s.cw || variant===2) {
          rect('#151d2444',x,y,bw,fh*.08); rect(s.frame,x,y,bw,1.4);
        }
        for(const [u,v,a,d] of panes) {
          const X=x+u*bw,Y=y+v*fh,w=a*bw,h=d*fh;
          const frame=s.cw?'#687882':variant===2?'#433f39':s.frame;
          if(!s.cw){
            rect('#1a101080',X-4,Y+h+2,w+8,5);
            rect(s.frame,X-5,Y-4,w+10,4); rect(s.frame,X-5,Y+h,w+10,3);
            rect(frame,X-2,Y-1,w+4,h+2);
          }
          const grad=g.createLinearGradient(X,Y,X+w*.15,Y+h);
          grad.addColorStop(0,s.cw?'#627788':'#495461');
          grad.addColorStop(.45+R()*.3,s.win[Math.floor(R()*s.win.length)]);
          grad.addColorStop(1,s.win[0]); rect(grad,X,Y,w,h);
          if(R()<s.lit){
            const warm=R()<.76, k=.4+R()*.6;
            rect(warm?'#fbc57610':'#e2f3ff10',X,Y,w,h);
            e.fillStyle=warm?'rgb('+[255*k|0,185*k|0,106*k|0]+')':'rgb('+[188*k|0,219*k|0,255*k|0]+')';
            e.fillRect(X,Y,w,h);
            e.fillStyle='#0008'; e.fillRect(X+w*R()*.7,Y+h*.45,w*.23,h*.55);
          }
          if(R()<.17) {
            const drop=h*(.08+R()*.73);
            rect(R()<.5?'#c7bca566':'#afb4ae44',X,Y,w,drop);
            rect('#201c1abb',X,Y+drop-1,w,1);
            e.fillStyle='#0008'; e.fillRect(X,Y,w,drop);
            for(let j=3;j<drop;j+=3)rect('#1112',X,Y+j,w,.75);
          }
          const bar=(x,y,w,h)=>{rect(frame,x,y,w,h);e.fillStyle='#000';e.fillRect(x,y,w,h);};
          for(let i=1;i<lightsAcross;i++)bar(X+i*w/lightsAcross-.9,Y,1.8,h);
          if(transom>0)bar(X,Y+h*transom,w,1.65);
          rect('#070c1588',X,Y,w,3); rect('#0e0f1466',X,Y,2.5,h);
        }
      }
    }
    return fcache[key] = { map: shared(tex(map)), emi: shared(tex(emi)), s, panes, lightsAcross, transom };
  }
  function facadeMat(name, emi = 1, repeat, variant = 0) {
    const f = facade(name,variant), cw = f.s.cw;
    let map = f.map, em = f.emi;
    if (repeat) { map = map.clone(); em = em.clone(); map.needsUpdate = em.needsUpdate = true; map.repeat.set(...repeat); em.repeat.set(...repeat); }
    return new T.MeshStandardMaterial({ map, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: emi, roughness: cw ? .22 : .88, metalness: cw ? .55 : 0 });
  }

  // The artwork supplies the fine joinery. Address rooms in *unwrapped*
  // bay coordinates so occupancy and shades never repeat every six floors.
  // One program serves all districts. Per-lot data travels with the vertices.
  function districtMaterial(st,variant,lit) {
    const {s,map,panes,lightsAcross,transom}=facade(st,variant), [x,y,w,h]=panes[0];
    const mat=std('#fff',s.cw?.32:.87,s.cw?.36:0,{map,vertexColors:true,
      emissive:'#ffffff',emissiveIntensity:lit});
    mat.onBeforeCompile=shader=>{
      shader.uniforms.nycPane={value:new T.Vector4(x,1-y-h,w,h)};
      shader.uniforms.nycType={value:new T.Vector4(s.cw||0,panes.length-1,s.lit,lightsAcross)};
      shader.uniforms.nycSash={value:1-transom};
      shader.vertexShader='attribute vec4 district; varying vec4 vDistrict;\n'+shader.vertexShader
        .replace('#include <begin_vertex>',`#include <begin_vertex>
          vDistrict=vec4(position.y/district.x,district.yzw);`);
      shader.fragmentShader=`
        varying vec4 vDistrict;
        uniform vec4 nycPane, nycType;
        uniform float nycSash;
        vec3 nycNoise(vec2 cell) {
          vec3 p=fract(vec3(cell.xyx)*vec3(.1031,.1030,.0973));
          p+=dot(p,p.yxz+33.33);
          return fract((p.xxy+p.yxx)*p.zyx);
        }
      `+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
        vec2 coord=vUv*vec2(4.,6.);
        vec2 bay=fract(coord);
        float level=vDistrict.x, levels=vDistrict.y, key=floor(8.*vDistrict.z+.5)*.125;
        float curtain=nycType.x, pairId=nycType.y*step(.5,bay.x);
        vec2 pane=(bay-nycPane.xy-vec2(.46*pairId,0.))/nycPane.zw;
        vec2 edges=min(pane,1.-pane);
        float rim=min(edges.x,edges.y);
        float glass=smoothstep(.0,.026,rim);
        vec3 room=nycNoise(floor(coord)+vec2(key+pairId*17.,key*.37));
        vec3 floorKey=nycNoise(vec2(key,floor(level)));
        float detail=1.-smoothstep(170.,740.,vViewPosition.z);
        float centre=abs(bay.x-.5);
        float period=2.+mod(floor(key),4.);
        float pier=step(period-1.5,mod(floor(coord.x),period))*smoothstep(.398,.473,centre);
        float band=step(.79,floorKey.y)*step(.85,bay.y);
        float top=vDistrict.w-level;
        float ledge=1.-smoothstep(.06,.21,top);
        float crown=step(levels-2.01,level)*step(6.,levels);
        float setback=step(1.,levels-vDistrict.w)*step(4.,vDistrict.w);
        float belt=setback*(1.-smoothstep(.07,.40,top));
        float podium=1.-step(min(2.+mod(floor(key),3.),floor(levels*.36)),level);
        vec3 finish=diffuseColor.rgb;
        if(curtain>.5) {
          float spandrel=1.-smoothstep(.01,.045,min(edges.y,edges.x+.03));
          vec3 opaque=mix(vec3(.019,.025,.035),vec3(.105,.112,.124),fract(key*.13));
          finish=mix(finish,opaque,.83*spandrel);
          finish*=.82+.24*floorKey.x+.22*step(.66,fract(level*.117));
          finish=mix(finish,vec3(.17,.18,.19),.61*pier+.16*ledge);
          finish*=1.-.38*band;
          finish=mix(finish,opaque*.64,belt);
          glass*=1.-max(pier,spandrel);
        } else {
          float solid=1.-glass;
          vec3 stone=mix(vec3(.26,.22,.174),vec3(.5,.455,.37),fract(key*.07));
          finish=mix(finish,stone,solid*(.52*podium+.33*crown));
          finish*=1.-solid*(.23*pier+.07*band);
          finish+=solid*vec3(.085,.075,.056)*ledge;
          finish=mix(finish,stone*(.54+.39*ledge),belt);
          finish*=1.+.18*pier*step(.05,level)*(1.-podium);
          finish*=1.-.32*step(.91,bay.y)*step(1.99,level)*podium;
          roughnessFactor=mix(roughnessFactor,.34,glass);
        }
        // A separate plinth on street-level faces beyond the 3D storefronts.
        if(level<1. && levels>1.5) {
          float shop=step(.055,bay.x)*step(.14,bay.y)*step(bay.y,.74);
          finish=mix(vec3(.072,.062,.051),vec3(.028,.048,.062),shop);
          finish+=vec3(.093,.078,.052)*step(.93,bay.y);
          glass=shop;
        }
        float closed=step(.56,room.z)*step(1.-room.g*.87,pane.y);
        finish=mix(finish,vec3(.145,.151,.141),.43*closed*glass*detail);
        finish*=1.+glass*detail*(room.x-.5)*mix(.48,.22,curtain);
        diffuseColor.rgb=finish*(.77+.23*smoothstep(0.,.83,level));
        float on=step(1.-nycType.z*(.42+floorKey.z),room.x)*(1.-belt);
        float light=on*(.28+room.g*.72)*(1.-.58*closed);
        // Office glazing reads as a continuous floor at distance.
        float office=curtain*(1.-detail);
        light=mix(light,(.025+.28*step(.81,floorKey.z))*(1.-belt),office);
        vec3 lamp=mix(vec3(1.,.54,.22),vec3(.51,.72,1.),step(.73,room.y));
        lamp=mix(lamp,vec3(.92,.79,.61),office);
        // Preserve the mullions and the sash across lit windows.
        float subpane=fract(pane.x*nycType.w);
        float frame=smoothstep(.012,.041,min(subpane,1.-subpane))*smoothstep(.014,.034,abs(pane.y-nycSash));
        vec3 spill=vec3(.078,.035,.011)*(1.-smoothstep(.0,.22,abs(rim)));
        totalEmissiveRadiance*=mix(vec3(.057,.038,.022)*glass,
          (lamp*glass*mix(.28,1.,frame)+spill)*light, .43+.57*detail);
      `+(window.LOOK?LOOK.GLASS:''));
    };
    mat.customProgramCacheKey=()=> 'nyc-district-2';
    return mat;
  }

  // ---------- quad batches (fast merged geometry)
  class Batch {
    constructor() { this.p = []; this.n = []; this.u = []; this.i = []; }
    quad(a, b, c, d, n, uv) {
      const o = this.p.length / 3;
      for (const v of [a, b, c, d]) this.p.push(v[0], v[1], v[2]);
      for (let k = 0; k < 4; k++) this.n.push(n[0], n[1], n[2]);
      for (const t of uv) this.u.push(t[0], t[1]);
      this.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    box(x, z, w, d, y0, h, rot = 0, uo = 0, roof) {
      const c = Math.cos(rot), s = Math.sin(rot), hw = w / 2, hd = d / 2, y1 = y0 + h;
      const P = (lx, lz, y) => [x + lx * c - lz * s, y, z + lx * s + lz * c];
      const N = (nx, nz) => [nx * c - nz * s, 0, nx * s + nz * c];
      const sides = [[-hw, hd, hw, hd, 0, 1, w], [hw, hd, hw, -hd, 1, 0, d], [hw, -hd, -hw, -hd, 0, -1, w], [-hw, -hd, -hw, hd, -1, 0, d]];
      let u = uo;
      for (const [ax, az, bx, bz, nx, nz, L] of sides) {
        const u1 = u + L / TW;
        this.quad(P(ax, az, y0), P(bx, bz, y0), P(bx, bz, y1), P(ax, az, y1), N(nx, nz), [[u, y0 / TH], [u1, y0 / TH], [u1, y1 / TH], [u, y1 / TH]]);
        u = u1;
      }
      (roof || this).quad(P(-hw, hd, y1), P(hw, hd, y1), P(hw, -hd, y1), P(-hw, -hd, y1), [0, 1, 0], [[0, 0], [w / 20, 0], [w / 20, d / 20], [0, d / 20]]);
    }
    mesh(mat, shadow = true) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2));
      g.setIndex(this.i); g.computeBoundingSphere();
      const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = shadow; return m;
    }
  }


  // ---------- static batching
  // Opaque meshes that hold still are drawn merged: one mesh per material (and shadow flags, layers, draw order,
  // vertex layout) and per neighbourhood of the scene, or, inside something that moves (a figure's limb, a car),
  // per moving part, hanging from that part. K.batch(S, root) only registers a root. Once the scene is on
  // screen its nodes are watched for a few seconds of its own clock; then every mesh whose path to its moving
  // part (or to the scene) never changed is merged, a few groups a frame. The originals stay where they were in
  // the graph, so everything that finds, measures or animates them still can; they are only taken off every
  // layer, so neither the camera nor the shadow pass draws them. The watcher (run as the scene is drawn, after
  // its matrices are updated) keeps the merged copy honest from then on: a member that is hidden has its
  // vertices folded to a point, and one that moves, is moved elsewhere, changes material, geometry or shadow
  // flags is handed back to its original for good. A merged mesh is a plain mesh with the members' own material,
  // so it needs no new shader program (the figures' skinned meshes below are the exception). Opt out with userData.keep or userData.dynamic on an object or any parent.
  const PROTO_BR = T.Object3D.prototype.onBeforeRender, PROTO_AR = T.Object3D.prototype.onAfterRender;
  const OBS_T = 2.5, OBS_EVERY = 4, CELL = 240, MAXV = 20000, BUDGET = 3;
  const safeMat = new WeakMap();
  // Patches that read object-space position or normals would see the baked vertices. A patch that only works
  // in world space can say so: f.batchSafe = true, with the patch it wraps as f.prev (checked in turn).
  function safePatch(f) {
    if (!f || f === T.Material.prototype.onBeforeCompile) return true;
    if (f.batchSafe) return safePatch(f.prev);
    const src = String(f);
    if (/\.call\(|\.apply\(/.test(src) || !/^\s*(function\s*)?\(?\s*\w+\s*\)?\s*(=>)?\s*\{/.test(src)) return false;
    if (/vertexShader/.test(src)) {
      const rest = src.replace(/modelMatrix\s*\*\s*vec4\(\s*transformed\s*,\s*1\.?0*\s*\)/g, '');
      if (/\btransformed\b|\bposition\b|objectNormal|\bmodelMatrix\b|instanceMatrix|\bnormal\b/.test(rest)) return false;
    }
    return true;
  }
  function batchable(m) {
    let ok = safeMat.get(m); if (ok !== undefined) return ok;
    ok = !!m && !Array.isArray(m) && !m.isShaderMaterial && !m.transparent && !m.displacementMap && !m.userData.keep && safePatch(m.onBeforeCompile);
    safeMat.set(m, ok); return ok;
  }
  // Materials made one per object with the same settings draw as one: grouped by what they hold, drawn with
  // the first one's material. A member whose material stops matching the batch's (or the batch's changes
  // under it) is handed back that frame (watch()).
  const PROTO_PK = T.Material.prototype.customProgramCacheKey, matKeys = new WeakMap(), matFP = new WeakMap();
  const SKIP = new Set(['uuid', 'name', 'id', 'version', 'userData', 'type', 'defines']);   // defines: changed only with a version bump
  function keysOf(m) {
    let k = matKeys.get(m.constructor);
    if (!k) { k = Object.keys(m).filter(n => !SKIP.has(n) && n[0] !== '_' && typeof m[n] !== 'function'); matKeys.set(m.constructor, k); }
    return k;
  }
  const shareable = m => m.onBeforeCompile === T.Material.prototype.onBeforeCompile && m.customProgramCacheKey === PROTO_PK && !m.isShaderMaterial &&
    !(m.clippingPlanes && m.clippingPlanes.length);
  function matKey(m) {
    let f = matFP.get(m); if (f !== undefined) return f;
    if (!shareable(m)) f = 'm' + m.id;
    else {
      f = m.type + JSON.stringify(m.defines || null);
      for (const n of keysOf(m)) {
        const v = m[n];
        f += '|' + (v == null ? '' : v.isColor ? v.getHexString() + (v.r % (1 / 255)).toFixed(6) + (v.g % (1 / 255)).toFixed(6) + (v.b % (1 / 255)).toFixed(6) : v.isTexture ? v.uuid :
          v.isVector2 ? v.x + ',' + v.y : v.isEuler || v.isVector3 ? v.toArray().join() : typeof v === 'object' ? JSON.stringify(v) : v);
      }
    }
    matFP.set(m, f); return f;
  }
  // Exact comparison, every frame, of a member's material with the batch's.
  function sameMat(a, b) {
    if (a === b) return true;
    if (a.constructor !== b.constructor) return false;
    for (const n of keysOf(a)) {
      const x = a[n], y = b[n]; if (x === y) continue;
      if (x == null || y == null) return false;
      if (x.isColor) { if (x.r !== y.r || x.g !== y.g || x.b !== y.b) return false; }
      else if (x.isVector2) { if (x.x !== y.x || x.y !== y.y) return false; }
      else if (x.isEuler || x.isVector3) { if (x.x !== y.x || x.y !== y.y || x.z !== y.z) return false; }
      else return false;
    }
    return true;
  }
  const stop = x => x.userData.keep || x.userData.dynamic || x.userData.batch || x.isInstancedMesh || x.isSkinnedMesh || x.isPoints || x.isLine || x.isSprite || x.isLight || x.isCamera;
  function candidate(x) {
    const g = x.geometry, pos = g && g.attributes.position;
    if (!x.isMesh || !pos || pos.isInterleavedBufferAttribute || pos.count > MAXV || !batchable(x.material) || g.morphAttributes.position || g.attributes.tangent) return false;
    for (const n in g.attributes) if (g.attributes[n].isInterleavedBufferAttribute) return false;
    return g.drawRange.start === 0 && g.drawRange.count === Infinity && x.onBeforeRender === PROTO_BR && x.onAfterRender === PROTO_AR && !!x.layers.mask && !x.morphTargetInfluences;
  }
  const sigOf = g => { let k = ''; for (const n of Object.keys(g.attributes).sort()) { const a = g.attributes[n]; k += n + a.itemSize + a.array.constructor.name + (a.normalized ? 'n' : '') + ';'; } return k; };
  const sameM = (e, w, o) => { for (let k = 0; k < 16; k++) if (e[k] !== w[o + k]) return false; return true; };
  const isIdentity = m => { const e = m.elements; for (let k = 0; k < 16; k++) if (e[k] !== (k % 5 ? 0 : 1)) return false; return true; };
  // 1 visible, 0 hidden, -1 no longer under its frame. Visibility of the frame itself is the merged mesh's own.
  function under(o, frame) { let hid = false; for (let p = o; p; p = p.parent) { if (p === frame) return hid ? 0 : 1; if (!p.visible) hid = true; } return -1; }
  function attached(o, scene) { for (let p = o; p; p = p.parent) { if (p === scene) return true; if (!p.visible) return false; } return false; }

  batch.ok = batchable; batch.candidate = candidate;
  function batch(S, root = S.scene) {
    if (S.noBatch) return;
    const B = S._bt || (S._bt = { roots: [], batches: [], queue: [], stats: { merged: 0, into: 0, ejected: 0 } });
    try { rigs(S, root); } catch (e) { console.warn('batch rigs', e); }
    B.roots.push({ root, t0: null, n: 0 });
    S.batchStats = B.stats;
    if (!S._watch) {
      S._watch = true;
      const scene = S.scene; let user = scene.onBeforeRender;
      const run = function (r, sc, cam, rt) { if (!S.warm) watch(S); user.call(this, r, sc, cam, rt); };
      Object.defineProperty(scene, 'onBeforeRender', { configurable: true, get: () => run, set: f => { user = f || PROTO_BR; } });
    }
    return B.stats;
  }

  // Characters: every part may move on any frame. Their meshes are merged across all the figures under a root,
  // per material, into one skinned mesh whose bones are the parts themselves (one bone a vertex, full weight, the
  // part's own geometry as bind pose): a part is drawn exactly where it is, and a figure costs a few draws
  // instead of a hundred.
  // Built with the scene, so its programs are made (out of sight) with the rest. three turns a skinned normal by the
  // bone matrix itself; a part under a joint scaled unevenly needs its inverse transpose, as an ordinary mesh gets:
  // the chunk below uses the cofactor matrix (the inverse transpose times the determinant, sign put back). The site
  // has no other skinned meshes.
  T.ShaderChunk.skinnormal_vertex = T.ShaderChunk.skinnormal_vertex.replace('objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;',
    'mat3 nycS = mat3( skinMatrix ), nycC = mat3( cross( nycS[ 1 ], nycS[ 2 ] ), cross( nycS[ 2 ], nycS[ 0 ] ), cross( nycS[ 0 ], nycS[ 1 ] ) );\n\tobjectNormal = nycC * objectNormal * sign( dot( nycS[ 0 ], nycC[ 0 ] ) );');
  const SKIN_OK = T.ShaderChunk.skinnormal_vertex.includes('nycC');
  const ID4 = new T.Matrix4(), ID16 = new Float32Array(ID4.elements);
  function rigs(S, root) {
    if (!SKIN_OK) return;
    const scene = S.scene, groups = new Map();
    root.updateMatrixWorld(true);
    const walk = (x, inRig) => {
      if (stop(x)) return;
      if (x.rig) inRig = true;
      if (inRig && x.parent && x.parent !== scene && candidate(x)) {
        const g = x.geometry, m = x.material;
        const key = matKey(m) + '|' + (x.customDepthMaterial ? x.customDepthMaterial.id : '') + '|' + (x.customDistanceMaterial ? x.customDistanceMaterial.id : '') + '|' + +x.castShadow + +x.receiveShadow + '|' + x.renderOrder + '|' + x.layers.mask + '|' + sigOf(g);
        let L = groups.get(key); if (!L) groups.set(key, L = []); L.push(x);   // one per material: split by block, the figures cost more draws than culling saved
      }
      for (const c of x.children) walk(c, inRig);
    };
    walk(root, false);
    const B = S._bt;
    for (const L of groups.values()) {
      if (L.length < 2) continue;
      const x0 = L[0], g0 = x0.geometry, names = Object.keys(g0.attributes);
      let nv = 0, ni = 0;
      for (const x of L) { const g = x.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
      const geo = new T.BufferGeometry(), arrs = {};
      for (const n of names) { const a = g0.attributes[n]; arrs[n] = new a.array.constructor(nv * a.itemSize); geo.setAttribute(n, new T.BufferAttribute(arrs[n], a.itemSize, a.normalized)); }
      const si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4);
      const index = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
      const bones = [];
      const b = { mesh: null, rig: true, members: [], arrs, bones };
      let v0 = 0, i0 = 0;
      for (const x of L) {
        const g = x.geometry, n = g.attributes.position.count;
        const bi = bones.length, flip = x.matrixWorld.determinant() < 0; bones.push(x);
        for (let k = 0; k < n; k++) { si[(v0 + k) * 4] = bi; sw[(v0 + k) * 4] = 1; }
        for (const nm of names) if (nm !== 'position' && nm !== 'normal') { const a = g.attributes[nm]; arrs[nm].set(a.array.subarray(0, n * a.itemSize), v0 * a.itemSize); }
        if (!g.boundingSphere) g.computeBoundingSphere();
        const mem = { o: x, alt: x.material !== x0.material, av: x.material.version, v0, n, ch: [], bi, neg: flip, c: g.boundingSphere.center, r: g.boundingSphere.radius, bm: ID16, mat: x.material, geo: g, pv: g.attributes.position.version, cs: x.castShadow, rs: x.receiveShadow, mask: x.layers.mask, vis: true, gone: false };
        bake(arrs, mem); mem.i0 = i0; mem.ni = g.index ? g.index.count : n;
        if (g.index) { const s = g.index.array; for (let k = 0; k < s.length; k += 3) { index[i0 + k] = s[k] + v0; index[i0 + k + 1] = s[flip ? k + 2 : k + 1] + v0; index[i0 + k + 2] = s[flip ? k + 1 : k + 2] + v0; } i0 += s.length; }
        else { for (let k = 0; k < n; k += 3) { index[i0 + k] = v0 + k; index[i0 + k + 1] = v0 + (flip ? k + 2 : k + 1); index[i0 + k + 2] = v0 + (flip ? k + 1 : k + 2); } i0 += n; }
        b.members.push(mem); v0 += n;
      }
      geo.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new T.BufferAttribute(sw, 4));
      b.idx = index; geo.setIndex(new T.BufferAttribute(index.slice(), 1));
      geo.computeBoundingSphere(); geo.computeBoundingBox();
      const mesh = b.mesh = new T.SkinnedMesh(geo, x0.material); b.mv = x0.material.version;
      mesh.bind(new T.Skeleton(bones, bones.map(() => new T.Matrix4())), ID4);
      mesh.name = 'Batch (figures)'; mesh.castShadow = x0.castShadow; mesh.receiveShadow = x0.receiveShadow; mesh.renderOrder = x0.renderOrder; mesh.layers.mask = x0.layers.mask;
      mesh.frustumCulled = false; mesh.userData.batch = true;   // culled once the watcher keeps its bounds (bounds()) mesh.userData.noContact = true;
      if (x0.customDepthMaterial) mesh.customDepthMaterial = x0.customDepthMaterial;
      if (x0.customDistanceMaterial) mesh.customDistanceMaterial = x0.customDistanceMaterial;
      b.bad = new Uint8Array(0);
      for (const m of b.members) { m.o.layers.mask = 0; if (under(m.o, scene) !== 1) { m.vis = false; fold(b, m); } }
      relive(b);
      scene.add(mesh); S.own?.(geo); S.own?.(mesh.skeleton); B.batches.push(b);
      B.stats.merged += L.length; B.stats.into++;
    }
  }
  // Watch a root's nodes for a few seconds of the scene's clock.
  function observe(S, R) {
    const scene = S.scene;
    if (R.t0 == null) {
      if (!attached(R.root, scene) && R.root !== scene) return false;
      R.t0 = S.t; R.nodes = [];
      R.ims = [];
      const walk = x => { if (stop(x)) { if (x.isInstancedMesh && !x.userData.keep && !x.userData.dynamic && !x.userData.batch) R.ims.push(x); return; } R.nodes.push(x); for (const c of x.children) walk(c); };
      walk(R.root);
      R.isnap = R.ims.map(imSig); R.imoved = new Set(); R.imset = new Set(R.ims);
      R.snap = new Float64Array(R.nodes.length * 16); R.moved = new Uint8Array(R.nodes.length);
      R.nodes.forEach((x, i) => R.snap.set(x.matrix.elements, i * 16));
      return false;
    }
    if (++R.n % OBS_EVERY === 0) {
      R.nodes.forEach((x, i) => { if (!R.moved[i] && !sameM(x.matrix.elements, R.snap, i * 16)) R.moved[i] = 1; });
      R.ims.forEach((x, i) => { if (imSig(x) !== R.isnap[i]) R.imoved.add(x); });
    }
    // a still (engine.js freeze) holds its clock: nothing moves, a few looks are enough
    return (S.frozen ? R.n >= OBS_EVERY * 2 : S.t - R.t0 >= OBS_T && R.n >= OBS_EVERY * 4) || R.n > 600;
  }
  // Group what held still by frame (nearest moving ancestor, else the root's top-level node) and material.
  function plan(S, R) {
    const scene = S.scene, B = S._bt, moved = new Set(), groups = new Map(), box = new T.Box3(), cen = new T.Vector3();
    R.nodes.forEach((x, i) => { if (R.moved[i]) moved.add(x); });
    let top0 = R.root; while (top0.parent && top0.parent !== scene) top0 = top0.parent;
    const base = R.root === scene ? scene : top0;
    const walk = (x, frame, chain) => {
      if (stop(x)) {
        if (x.isInstancedMesh && x !== frame && R.imset.has(x) && !R.imoved.has(x) && instOK(x)) {
          const m = x.material, key = 'I|' + x.geometry.id + '|' + m.id + '|' + (x.customDepthMaterial ? x.customDepthMaterial.id : '') + '|' + (x.customDistanceMaterial ? x.customDistanceMaterial.id : '') + '|' +
            +x.castShadow + +x.receiveShadow + '|' + x.renderOrder + '|' + x.layers.mask + '|f' + frame.id;
          let L = groups.get(key); if (!L) { groups.set(key, L = []); L.frame = frame; L.inst = true; } L.push([x, chain]);
        }
        return;
      }
      if (x.parent === scene && base === scene && !x.isMesh) frame = x, chain = [];
      if (x !== frame && !moved.has(x) && candidate(x)) {
        const g = x.geometry, m = x.material, world = !(frame.parent && moved.has(frame)) && frame !== x;
        let where = 'f' + frame.id;
        if (world) { if (!g.boundingBox) g.computeBoundingBox(); box.copy(g.boundingBox).applyMatrix4(x.matrixWorld).getCenter(cen); where += ':' + Math.floor(cen.x / CELL) + ',' + Math.floor(cen.z / CELL); }
        const key = matKey(m) + '|' + (x.customDepthMaterial ? x.customDepthMaterial.id : '') + '|' + (x.customDistanceMaterial ? x.customDistanceMaterial.id : '') + '|' + +x.castShadow + +x.receiveShadow +
          '|' + x.renderOrder + '|' + x.layers.mask + '|' + +x.frustumCulled + '|' + where + '|' + sigOf(g);
        let L = groups.get(key); if (!L) { groups.set(key, L = []); L.frame = frame; } L.push([x, chain]);
      }
      const nextFrame = moved.has(x) ? x : frame, nextChain = moved.has(x) ? [] : x === frame ? chain : chain.concat(x);
      for (const c of x.children) walk(c, nextFrame, nextChain);
    };
    walk(R.root, base, []);
    for (const L of groups.values()) if (L.length > 1) B.queue.push(L);
    R.nodes = R.snap = R.moved = R.ims = R.isnap = R.imoved = R.imset = null;
  }
  const nm3 = new T.Matrix3(), bm4 = new T.Matrix4(), bm5 = new T.Matrix4(), binv = new T.Matrix4(), bv = new T.Vector3();
  function merge(S, L) {
    const B = S._bt, frame = L.frame;
    if (!frame.parent && frame !== S.scene) return;
    if (L.inst) return mergeInst(S, L);
    const inv = frame === S.scene || isIdentity(frame.matrixWorld) ? null : binv.copy(frame.matrixWorld).invert();
    const x0 = L[0][0], g0 = x0.geometry, names = Object.keys(g0.attributes);
    let nv = 0, ni = 0;
    for (const [x] of L) { const g = x.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const geo = new T.BufferGeometry(), arrs = {};
    for (const n of names) { const a = g0.attributes[n]; arrs[n] = new a.array.constructor(nv * a.itemSize); geo.setAttribute(n, new T.BufferAttribute(arrs[n], a.itemSize, a.normalized)); }
    const index = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    const b = { mesh: null, frame, members: [], arrs, nodes: [], nsnap: null, bad: null }, nodeIx = new Map();
    let v0 = 0, i0 = 0;
    for (const [x, chain] of L) {
      const g = x.geometry, n = g.attributes.position.count;
      const M = inv ? bm4.multiplyMatrices(inv, x.matrixWorld) : x.matrixWorld, flip = M.determinant() < 0;
      for (const nm of names) if (nm !== 'position' && nm !== 'normal') { const a = g.attributes[nm]; arrs[nm].set(a.array.subarray(0, n * a.itemSize), v0 * a.itemSize); }
      const ch = chain.map(c => { let i = nodeIx.get(c); if (i == null) { nodeIx.set(c, i = b.nodes.length); b.nodes.push(c); } return i; });
      const mem = { o: x, alt: x.material !== x0.material, av: x.material.version, v0, n, ch, mw: new Float64Array(x.matrix.elements), bm: new Float32Array(M.elements), mat: x.material, geo: g, pv: g.attributes.position.version, cs: x.castShadow, rs: x.receiveShadow, mask: x.layers.mask, vis: true, gone: false };
      bake(arrs, mem); mem.i0 = i0; mem.ni = g.index ? g.index.count : n;
      if (g.index) { const s = g.index.array; for (let k = 0; k < s.length; k += 3) { index[i0 + k] = s[k] + v0; index[i0 + k + 1] = s[flip ? k + 2 : k + 1] + v0; index[i0 + k + 2] = s[flip ? k + 1 : k + 2] + v0; } i0 += s.length; }
      else { for (let k = 0; k < n; k += 3) { index[i0 + k] = v0 + k; index[i0 + k + 1] = v0 + (flip ? k + 2 : k + 1); index[i0 + k + 2] = v0 + (flip ? k + 1 : k + 2); } i0 += n; }
      b.members.push(mem); v0 += n;
    }
    b.nsnap = new Float64Array(b.nodes.length * 16); b.nodes.forEach((c, i) => b.nsnap.set(c.matrix.elements, i * 16)); b.bad = new Uint8Array(b.nodes.length);
    b.idx = index; geo.setIndex(new T.BufferAttribute(index.slice(), 1));
    geo.computeBoundingSphere(); geo.computeBoundingBox();
    const mesh = b.mesh = new T.Mesh(geo, x0.material); b.mv = x0.material.version;
    mesh.name = 'Batch'; mesh.castShadow = x0.castShadow; mesh.receiveShadow = x0.receiveShadow; mesh.renderOrder = x0.renderOrder; mesh.layers.mask = x0.layers.mask;
    mesh.frustumCulled = x0.frustumCulled; mesh.userData.batch = true; mesh.userData.noContact = true;
    if (x0.customDepthMaterial) mesh.customDepthMaterial = x0.customDepthMaterial;
    if (x0.customDistanceMaterial) mesh.customDistanceMaterial = x0.customDistanceMaterial;
    for (const m of b.members) { m.o.layers.mask = 0; if (under(m.o, frame) !== 1) { m.vis = false; fold(b, m); } }
    relive(b);
    frame.add(mesh); mesh.updateMatrixWorld(true);
    S.own?.(geo); B.batches.push(b);
    B.stats.merged += L.length; B.stats.into++;
  }
  // Write a member's vertices into the merged arrays, in its frame.
  function bake(arrs, mem) {
    const g = mem.geo, n = mem.n, P = g.attributes.position.array, N = g.attributes.normal && g.attributes.normal.array, op = arrs.position, on = arrs.normal, e = mem.bm;
    for (let k = 0; k < n; k++) {
      const x = P[k * 3], y = P[k * 3 + 1], z = P[k * 3 + 2], j = (mem.v0 + k) * 3;
      op[j] = e[0] * x + e[4] * y + e[8] * z + e[12]; op[j + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; op[j + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    }
    if (N && on) {
      const m = nm3.getNormalMatrix(bm5.fromArray(e)).elements;
      for (let k = 0; k < n; k++) {
        const x = N[k * 3], y = N[k * 3 + 1], z = N[k * 3 + 2], j = (mem.v0 + k) * 3;
        bv.set(m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z);
        bv.normalize();
        on[j] = bv.x; on[j + 1] = bv.y; on[j + 2] = bv.z;
      }
    }
  }
  // Instanced meshes that hold still (no new instance matrices or colours, same count, not moved), drawn
  // unculled, with the same geometry and material under one frame, become one instanced mesh: kits that
  // finish() per ride or stall make hundreds of small ones.
  const imSig = x => x.instanceMatrix.version + '/' + (x.instanceColor ? x.instanceColor.version : -1) + '/' + x.count + '/' + x.matrix.elements.join();
  function instOK(x) {
    const g = x.geometry;
    return x.frustumCulled === false && x.count > 0 && x.count <= x.instanceMatrix.count && !x.morphTexture && batchable(x.material) && !!x.layers.mask &&
      x.onBeforeRender === PROTO_BR && x.onAfterRender === PROTO_AR && !!g && !g.morphAttributes.position && x.instanceMatrix.itemSize === 16 && !x.instanceMatrix.isInterleavedBufferAttribute;
  }
  const im4 = new T.Matrix4(), im5 = new T.Matrix4();
  function mergeInst(S, L) {
    const B = S._bt, frame = L.frame, x0 = L[0][0];
    const inv = frame === S.scene || isIdentity(frame.matrixWorld) ? null : binv.copy(frame.matrixWorld).invert();
    let total = 0; for (const [x] of L) total += x.count;
    const colour = L.some(([x]) => x.instanceColor);
    const mesh = new T.InstancedMesh(x0.geometry, x0.material, total);
    if (colour) mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(total * 3), 3);
    const b = { mesh, frame, inst: true, members: [], nodes: [], nsnap: null, bad: null }, nodeIx = new Map();
    for (const [x, chain] of L) {
      const n = x.count, M = inv ? bm4.multiplyMatrices(inv, x.matrixWorld) : x.matrixWorld, arr = new Float32Array(n * 16), src = x.instanceMatrix.array;
      for (let i = 0; i < n; i++) im5.multiplyMatrices(M, im4.fromArray(src, i * 16)).toArray(arr, i * 16);
      const col = colour ? (x.instanceColor ? x.instanceColor.array.slice(0, n * 3) : new Float32Array(n * 3).fill(1)) : null;
      const ch = chain.map(c => { let i = nodeIx.get(c); if (i == null) { nodeIx.set(c, i = b.nodes.length); b.nodes.push(c); } return i; });
      b.members.push({ o: x, im: true, iv: x.instanceMatrix.version, cv: x.instanceColor ? x.instanceColor.version : -1, arr, col, n, ch, mw: new Float64Array(x.matrix.elements), mat: x.material, geo: x.geometry, pv: x.geometry.attributes.position.version,
        cs: x.castShadow, rs: x.receiveShadow, mask: x.layers.mask, vis: true, gone: false });
    }
    b.nsnap = new Float64Array(b.nodes.length * 16); b.nodes.forEach((c, i) => b.nsnap.set(c.matrix.elements, i * 16)); b.bad = new Uint8Array(b.nodes.length);
    mesh.name = 'Batch (instanced)'; mesh.castShadow = x0.castShadow; mesh.receiveShadow = x0.receiveShadow; mesh.renderOrder = x0.renderOrder; mesh.layers.mask = x0.layers.mask;
    mesh.frustumCulled = false; mesh.userData.batch = true; mesh.userData.noContact = true;
    if (x0.customDepthMaterial) mesh.customDepthMaterial = x0.customDepthMaterial;
    if (x0.customDistanceMaterial) mesh.customDistanceMaterial = x0.customDistanceMaterial;
    for (const m of b.members) { m.o.layers.mask = 0; if (under(m.o, frame) !== 1) { m.vis = false; fold(b, m); } }
    reliveInst(b);
    frame.add(mesh); mesh.updateMatrixWorld(true);
    S.own?.(mesh); B.batches.push(b);
    B.stats.merged += L.length; B.stats.into++;
  }
  function reliveInst(b) {
    const mesh = b.mesh, A = mesh.instanceMatrix, C = mesh.instanceColor; let c = 0;
    for (const m of b.members) if (!m.gone && m.vis) { A.array.set(m.arr, c * 16); if (C) C.array.set(m.col, c * 3); c += m.n; }
    mesh.count = c; A.needsUpdate = true; if (C) C.needsUpdate = true; b.dirty = false;
  }
  // A hidden or handed-back member leaves the merged index; relive() rebuilds it (once a frame at most).
  function fold(b, mem) { b.dirty = true; }
  function relive(b) {
    if (b.inst) return reliveInst(b);
    const live = b.mesh.geometry.index; let c = 0;
    for (const m of b.members) if (!m.gone && m.vis) { live.array.set(b.idx.subarray(m.i0, m.i0 + m.ni), c); c += m.ni; }
    b.mesh.geometry.setDrawRange(0, c); live.updateRange.offset = 0; live.updateRange.count = c; live.needsUpdate = true; b.dirty = false;
  }
  // A figure batch's bounds, from where its parts are this frame: the camera and the sun's shadow pass skip
  // the figures of a block that is out of their view, as they skipped each part before.
  const bv3 = new T.Vector3();
  function bounds(b) {
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (const m of b.members) {
      if (m.gone || !m.vis) continue;
      const w = m.o.matrixWorld, r = m.r * w.getMaxScaleOnAxis();
      bv3.copy(m.c).applyMatrix4(w);
      if (bv3.x - r < x0) x0 = bv3.x - r; if (bv3.x + r > x1) x1 = bv3.x + r;
      if (bv3.y - r < y0) y0 = bv3.y - r; if (bv3.y + r > y1) y1 = bv3.y + r;
      if (bv3.z - r < z0) z0 = bv3.z - r; if (bv3.z + r > z1) z1 = bv3.z + r;
    }
    const s = b.mesh.geometry.boundingSphere;
    if (x0 > x1) { s.center.set(0, -1e9, 0); s.radius = 0; }   // nothing shown
    else { s.center.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); s.radius = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2; }
    b.mesh.frustumCulled = true;
  }
  function watch(S) {
    const B = S._bt, scene = S.scene;
    if (B.roots.length) {
      B.roots = B.roots.filter(R => { if (!observe(S, R)) return true; plan(S, R); return false; });
    }
    if (B.queue.length) { const t0 = performance.now(); while (B.queue.length && performance.now() - t0 < BUDGET) merge(S, B.queue.shift()); }
    for (const b of B.batches) {
      if (!attached(b.mesh, scene)) continue;   // not drawn: catch up when it is
      const ms = b.members, bad = b.bad, rig = b.rig, top = rig ? scene : b.frame;
      if (!rig) for (let j = 0, nodes = b.nodes; j < nodes.length; j++) bad[j] = sameM(nodes[j].matrix.elements, b.nsnap, j * 16) ? 0 : 1;
      for (let i = 0; i < ms.length; i++) {
        const m = ms[i]; if (m.gone) continue;
        const o = m.o; if (o._vis !== undefined) continue;   // being drawn out of sight (engine.js prime/stage)
        let moved = o.material !== m.mat || o.geometry !== m.geo || o.castShadow !== m.cs || o.receiveShadow !== m.rs || m.geo.attributes.position.version !== m.pv || o.layers.mask !== 0 || (!rig && !sameM(o.matrix.elements, m.mw, 0)) || (m.alt && (o.material.version !== m.av || b.mesh.material.version !== b.mv || !sameMat(o.material, b.mesh.material))) || (m.im && (o.instanceMatrix.version !== m.iv || (o.instanceColor ? o.instanceColor.version : -1) !== m.cv || o.count !== m.n));
        if (!moved) { if (rig) moved = (o.matrixWorld.determinant() < 0) !== m.neg; else for (const j of m.ch) if (bad[j]) { moved = true; break; } }
        let vis = moved ? 0 : under(o, top);
        if (rig && vis < 0) vis = 0;   // taken out of the scene with its figure: nothing to draw
        if (moved || vis < 0) {
          if (window.BATCH_DEBUG) (S._ejects || (S._ejects = [])).push([vis < 0 ? 'parent' : o.material !== m.mat ? 'mat' : o.geometry !== m.geo ? 'geo' : o.layers.mask ? 'layers' : rig ? 'neg' : 'moved', o.name || o.geometry.type, o.parent && (o.parent.name || o.parent.type), +S.t.toFixed(2)]);
          m.gone = true; if (m.vis) fold(b, m);
          if (o.layers.mask === 0) o.layers.mask = m.mask;
          B.stats.ejected++;
          continue;
        }
        if (!!vis !== m.vis) {
          m.vis = !!vis;
          fold(b, m);   // positions stay baked while hidden
        }
      }
      if (rig) bounds(b);
      if (b.dirty) relive(b);
    }
  }

  // ---------- scene context
  const glowTex = tex(cv(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }));
  const dotTex = tex(cv(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.5, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }));
  const smokeTex = tex(cv(128, 128, (g) => { const R = rng(4); for (let i = 0; i < 26; i++) { const x = 34 + R() * 60, y = 34 + R() * 60, rr = 18 + R() * 26; const q = g.createRadialGradient(x, y, 0, x, y, rr); q.addColorStop(0, 'rgba(255,255,255,.22)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); } }));

  [glowTex, dotTex, smokeTex].forEach(shared);
  function ctx(o = {}) {
    const scene = new T.Scene();
    const S = { scene, ups: [], labels: [], exposure: o.exposure || 1, cam: o.cam, R: rng(o.seed || 1), t: 0 };
    S.up = f => S.ups.push(f);
    const owned = new Set();
    let disposed = false;
    function retain(r) {
      if (!r || permanent.has(r) || owned.has(r)) return;
      owned.add(r); users.set(r, (users.get(r) || 0) + 1);
    }
    function record(obj) {
      if (obj.isInstancedMesh || obj.shadow?.dispose) retain(obj.isInstancedMesh ? obj : obj.shadow);
      if (!obj.material) return;
      for (const m of Array.isArray(obj.material) ? obj.material : [obj.material]) {
        if (!m || permanent.has(m)) continue;
        retain(m);
        for (const v of Object.values(m)) if (v?.isTexture && !v.isRenderTargetTexture) retain(v);
        for (const u of Object.values(m.uniforms || {})) {
          if (u.value?.isTexture && !u.value.isRenderTargetTexture) retain(u.value);
        }
      }
    }
    S.own = r => retain(r);
    S.add = (...m) => { m.forEach(x => { scene.add(x); x.traverse(record); }); return m[0]; };
    // Some builders attach empty groups first, then populate them. Finish
    // tracking once after construction and again on eviction for late additions.
    let initialized = false;
    S.up(() => {
      if (initialized) return;
      initialized = true;
      scene.traverse(record);
      S.fitSun?.();
    });
    S.dispose = () => {
      if (disposed) return;
      disposed = true;
      scene.traverse(record);
      for (const r of owned) {
        const n = users.get(r) - 1;
        if (n) users.set(r, n);
        else { users.delete(r); if (!permanent.has(r)) r.dispose?.(); }
      }
      owned.clear();
    };
    S.label = (t, x, y, z) => S.labels.push({ t, p: new T.Vector3(x, y, z) });
    S.labelObj = (t, o, dy = 0) => S.labels.push({ t, p: new T.Vector3(), o, dy });
    return S;
  }

  function sky(S, o) {
    const m = new T.ShaderMaterial({
      side: T.BackSide, depthTest: false, depthWrite: false, fog: false,
      uniforms: { mist: { value: C(o.fog || o.mid) }, a: { value: C(o.top) }, b: { value: C(o.mid) }, c: { value: C(o.bot || o.mid) }, sd: { value: new T.Vector3(...(o.sun || [0, -1, 0])).normalize() }, sc: { value: C(o.sunCol || '#000') }, st: { value: o.stars || 0 } },
      vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*v,1.)).xyww;}',
      fragmentShader: `uniform vec3 a,b,c,sc,sd,mist;uniform float st;varying vec3 v;
        float h(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
        void main(){float y=v.y;vec3 col=y>0.?mix(b,a,pow(clamp(y,0.,1.),.55)):mix(b,c,clamp(-y*5.,0.,1.));
        float s=max(dot(v,sd),0.);col+=sc*(pow(s,900.)*3.+pow(s,12.)*.25+pow(s,3.)*.08);
        if(st>0.){vec3 q=floor(v*420.);float n=h(q);col+=vec3(.9,.95,1.)*step(1.-.002*st,n)*smoothstep(.02,.4,y)*(.5+.5*h(q+1.));}
        gl_FragColor=vec4(col,1.);${OUT}
        #ifndef ENV_SKY
          gl_FragColor.rgb = mix(linearToOutputTexel(vec4(mist,1.)).rgb, gl_FragColor.rgb, smoothstep(0.,.12,y));
        #endif
        }`
    });
    const sph = new T.Mesh(new T.SphereGeometry(4000, 48, 24), m);
    sph.frustumCulled = false; sph.renderOrder = -1000;
    S.add(sph);
    S.scene.fog = new T.Fog(C(o.fog || o.mid), o.near || 400, o.far || 2600);
    S.skyMesh = sph;
    S.skyKey = JSON.stringify(o);
  }

  function lights(S, o) {
    const h = new T.HemisphereLight(C(o.sky), C(o.ground || '#2a2622'), o.hemi ?? 1);
    if((o.sun??2.4)<1 && h.intensity>0) {
      h.intensity*=1.19;
      h.color.lerp(C('#887e77'),.18);
      h.groundColor.lerp(C('#574336'),.24);
    }
    const d = new T.DirectionalLight(C(o.sunCol || '#fff3e0'), o.sun ?? 2.4);
    const sz = o.size || 320, tgt = o.at || [0, 0, 0];
    d.position.set(...o.dir).normalize().multiplyScalar(sz + 500).add(new T.Vector3(...tgt));
    d.target.position.set(...tgt);
    d.castShadow = true; d.shadow.mapSize.setScalar(window.innerWidth < 760 ? 1024 : 2048);
    Object.assign(d.shadow.camera, { left: -sz, right: sz, top: sz, bottom: -sz, near: 5, far: 2 * sz + 600 });
    d.shadow.camera.updateProjectionMatrix();
    d.shadow.bias = -.000045; d.shadow.normalBias = .55 * (2 * sz / d.shadow.mapSize.x);
    S.add(h, d, d.target);
    S.sunLight = d; S.hemiLight = h; S.sunSize = sz;
    // The event builder assigns its camera after building the neighbourhood.
    // Preserve the sun vector and never widen a hand-tuned shadow volume.
    const offset=d.position.clone().sub(d.target.position);
    S.fitSun = () => {
      // look.js refits the shadow to each view every frame.
      if (window.LOOK || !S.cam?.t || !S.cam.p) return;
      const target = new T.Vector3(...S.cam.t);
      const distance = target.distanceTo(new T.Vector3(...S.cam.p));
      const r = Math.min(sz, Math.max(38, distance * .74), 270);
      d.target.position.copy(target); d.position.copy(target).add(offset);
      Object.assign(d.shadow.camera,{left:-r,right:r,top:r,bottom:-r});
      d.shadow.camera.updateProjectionMatrix();
      d.shadow.normalBias = 1.25*r/d.shadow.mapSize.x;
      d.shadow.bias = -.000018;
    };
  }

  function ground(S, o = {}) {
    const g = cv(256, 256, (c) => { c.fillStyle = o.col || '#2b2c2f'; c.fillRect(0, 0, 256, 256); const R = rng(9); for (let i = 0; i < 5000; i++) { const v = R() < .5 ? 0 : 255; c.fillStyle = `rgba(${v},${v},${v},.05)`; c.fillRect(R() * 256, R() * 256, 2, 2); } });
    const t = tex(g); t.repeat.set(160, 160);
    const m = new T.Mesh(new T.PlaneGeometry(8000, 8000), new T.MeshStandardMaterial({ map: t, roughness: o.rough ?? .92, metalness: o.metal || 0 }));
    m.rotation.x = -Math.PI / 2; m.receiveShadow = true; m.position.y = o.y || 0;
    return S.add(m);
  }

  // ---------- city generator: returns lots
  function city(S, o) {
    const R = rng(o.seed || 7), walls = {}, roof = new Batch(), mech = new Batch(), side = new Batch(), lots = [], towers = [];
    const BW = o.bw || 110, BD = o.bd || 46, AV = o.av || 22, ST = o.st || 14;
    const styles = o.styles || ['glass', 'stone', 'deco', 'brick', 'dark'];
    const wall = n => walls[n] || (walls[n] = new Batch());
    for (let bx = o.x0; bx < o.x1; bx += BW + AV) for (let bz = o.z0; bz < o.z1; bz += BD + ST) {
      const cx = bx + BW / 2, cz = bz + BD / 2;
      if (o.skipBlock && o.skipBlock(cx, cz)) continue;
      side.box(cx, cz, BW + 5, BD + 5, 0, .25);
      for (const half of [0, 1]) {
        let x = bx; const dd = BD / 2 - .6, zc = bz + (half ? BD * .75 : BD * .25);
        while (x < bx + BW - 2) {
          let w = Math.min(7 + R() * (o.lotMax || 18), bx + BW - x); if (bx + BW - x - w < 6) w = bx + BW - x;
          const lx = x + w / 2; x += w;
          if (o.skip && o.skip(lx, zc, w, dd)) continue;
          let h = o.h(lx, zc, R);
          const st = o.pick ? o.pick(h, R, lx, zc) : styles[(R() * styles.length) | 0];
          const uo = R() * 4 | 0;
          if (h > 70 && R() < .55) {
            const b = h * (.55 + R() * .2);
            wall(st).box(lx, zc, w - .4, dd, 0, b, 0, uo, roof);
            const w2 = w * (.6 + R() * .25), d2 = dd * (.6 + R() * .25);
            wall(R() < .5 ? st : styles[(R() * styles.length) | 0]).box(lx, zc, w2, d2, b, h - b, 0, uo, roof);
            towers.push([lx, zc, w2, d2, h]);
          } else wall(st).box(lx, zc, w - .4, dd, 0, h, 0, uo, roof);
          if (R() < .6) mech.box(lx + (R() - .5) * w * .4, zc + (R() - .5) * dd * .4, 2 + R() * 3, 2 + R() * 3, h, 1.2 + R() * 2.4);
          lots.push({ x: lx, z: zc, w: w - .4, d: dd, h, st, half });
          if (h < 40 && R() < (o.tanks ?? .35)) towers.push(['tank', lx + (R() - .5) * w * .3, zc + (R() - .5) * dd * .3, h]);
        }
      }
    }
    const em = o.lit ?? 1;
    const group = new T.Group();
    for (const n in walls) group.add(walls[n].mesh(facadeMat(n, em)));
    group.add(roof.mesh(new T.MeshStandardMaterial({ color: o.roofCol || '#55524d', roughness: .95 })));
    group.add(mech.mesh(new T.MeshStandardMaterial({ color: '#7d7a74', roughness: .7, metalness: .3 })));
    group.add(side.mesh(new T.MeshStandardMaterial({ color: o.walk || '#6e6b66', roughness: .95 })));
    const tanks = towers.filter(t => t[0] === 'tank');
    if (tanks.length) {
      const tg = new T.CylinderGeometry(2.2, 2.2, 4.4, 14); tg.translate(0, 4.6, 0);
      const cg = new T.ConeGeometry(2.5, 1.8, 14); cg.translate(0, 7.7, 0);
      const lg = new T.CylinderGeometry(.18, .18, 2.4, 5);
      const wood = new T.MeshStandardMaterial({ color: '#5d4636', roughness: .9 });
      const steel = new T.MeshStandardMaterial({ color: '#2b2b2b', roughness: .6, metalness: .5 });
      const it = new T.InstancedMesh(tg, wood, tanks.length), ic = new T.InstancedMesh(cg, wood, tanks.length), il = new T.InstancedMesh(lg, steel, tanks.length * 4);
      const M = new T.Matrix4();
      tanks.forEach(([, x, z, h], i) => {
        M.makeTranslation(x, h, z); it.setMatrixAt(i, M); ic.setMatrixAt(i, M);
        [[1.4, 1.4], [-1.4, 1.4], [1.4, -1.4], [-1.4, -1.4]].forEach(([a, b], k) => { M.makeTranslation(x + a, h + 1.2, z + b); il.setMatrixAt(i * 4 + k, M); });
      });
      [it, ic, il].forEach(m => { m.castShadow = true; group.add(m); });
    }
    S.add(group);
    return { lots, group };
  }

  // ---------- props
  const box = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
  const cyl = (rt, rb, h, mat, seg = 16) => { const m = new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg), mat); m.castShadow = m.receiveShadow = true; return m; };
  const std = (color, rough = .6, metal = 0, extra = {}) => new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
  const emis = (color, k = 2) => new T.MeshStandardMaterial({ color: '#000', emissive: color, emissiveIntensity: k });

  function glow(S, color, size, x, y, z, op = 1) {
    const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
    s.scale.set(size, size, 1); s.position.set(x, y, z); S.add(s); return s;
  }

  // cars: list of [x,z,rot,(chaos)]
  function cars(S, list, o = {}) {
    const n = list.length; if (!n) return;
    const R = rng(o.seed || 3);
    const body = new T.BoxGeometry(4.6, 1.05, 1.95); body.translate(0, .75, 0);
    const cab = new T.BoxGeometry(2.5, .85, 1.75); cab.translate(-.2, 1.7, 0);
    const pal = o.pal || ['#f2c318', '#f2c318', '#f2c318', '#1d1f23', '#c9ccd1', '#6b0f14', '#22344f', '#e8e6e0', '#3d4246'];
    const mb = new T.InstancedMesh(body, std('#fff', .35, .5), n), mc = new T.InstancedMesh(cab, std('#0f1419', .1, .8), n);
    const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), Sc = new T.Vector3(1, 1, 1);
    list.forEach(([x, z, r, ch], i) => {
      E.set(ch ? (R() - .5) * ch : 0, r, ch ? (R() < ch * .3 ? Math.PI : (R() - .5) * ch) : 0); Q.setFromEuler(E);
      P.set(x, ch && E.z > 2 ? 2.2 : 0, z); M.compose(P, Q, Sc); mb.setMatrixAt(i, M); mc.setMatrixAt(i, M);
      mb.setColorAt(i, C(o.color || pal[(R() * pal.length) | 0]));
    });
    mb.castShadow = mc.castShadow = mb.receiveShadow = true;
    S.add(mb, mc);
    return mb;
  }
  // scatter cars along avenue / street lines
  function traffic(S, o) {
    const R = rng(o.seed || 5), L = [];
    for (const ax of o.avenues || []) for (let z = o.z0; z < o.z1; z += 7 + R() * 18) if (!o.skip || !o.skip(ax, z)) L.push([ax + (R() < .5 ? -3 : 3) + (R() - .5), z, Math.PI / 2 + (R() - .5) * (o.chaos ? 1.5 : .04), o.chaos && R() < o.chaos ? 1.2 : 0]);
    for (const sz of o.streets || []) for (let x = o.x0; x < o.x1; x += 8 + R() * 22) if (!o.skip || !o.skip(x, sz)) L.push([x, sz + (R() < .5 ? -2.4 : 2.4), (R() - .5) * (o.chaos ? 1.5 : .04), o.chaos && R() < o.chaos ? 1.2 : 0]);
    return cars(S, L, o);
  }

  function streetlights(S, pts, col = '#ffd9a0') {
    const pole = new T.CylinderGeometry(.12, .16, 8, 6); pole.translate(0, 4, 0);
    const head = new T.BoxGeometry(1.6, .25, .5); head.translate(.6, 8, 0);
    const mp = new T.InstancedMesh(pole, std('#2a2d31', .5, .6), pts.length), mh = new T.InstancedMesh(head, emis(col, 3), pts.length);
    const M = new T.Matrix4();
    pts.forEach(([x, z, r], i) => { M.makeRotationY(r || 0); M.setPosition(x, 0, z); mp.setMatrixAt(i, M); mh.setMatrixAt(i, M); });
    S.add(mp, mh);
  }

  function trees(S, pts, o = {}) {
    const R = rng(o.seed || 11), n = pts.length;
    const tr = new T.CylinderGeometry(.25, .4, 4, 6); tr.translate(0, 2, 0);
    const cn = window.K.leaves.clump(true).clone(); cn.scale(3.2, 3.2, 3.2); cn.translate(0, 6, 0);
    const mt = new T.InstancedMesh(tr, std('#3b2d22', .9), n), mc = new T.InstancedMesh(cn, window.K.leaves.mat, n);
    const M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), Sc = new T.Vector3();
    const cols = o.cols || ['#3f5b2c', '#4d6a33', '#36502a', '#5a7438'];
    pts.forEach(([x, z, s = 1], i) => {
      const k = s * (.8 + R() * .5); Sc.set(k, k * (.9 + R() * .4), k); Q.setFromAxisAngle(new T.Vector3(0, 1, 0), R() * 6); P.set(x, 0, z);
      M.compose(P, Q, Sc); mt.setMatrixAt(i, M); mc.setMatrixAt(i, M); mc.setColorAt(i, C(cols[(R() * cols.length) | 0]));
    });
    mt.castShadow = mc.castShadow = mc.receiveShadow = true; S.add(mt, mc);
  }

  // water with moving normals
  let wn;
  function waterNormals() {
    if (wn) return wn;
    const N=256, r=rng(438);
    // Periodic crossing wave trains. Integer frequencies keep the edges
    // seamless while varying direction and phase breaks up parallel stripes.
    const waves=Array.from({length:17},(_,i)=>{
      const freq=2+i*1.31, angle=.53+(r()-.5)*1.8;
      return [Math.round(freq*Math.cos(angle)),Math.round(freq*Math.sin(angle)),r()*6.28,.38/freq];
    });
    const hgt=(x,y)=>{
      const a=2*Math.PI/N;
      let h=0;
      for(const [u,v,phase,amp] of waves)
        h+=amp*Math.sin((u*x+v*y)*a+phase+.78*Math.sin((2*y-x)*a+phase));
      return h;
    };
    // every height once: the slopes read their neighbours, and the pattern repeats at the edges
    const H=new Float64Array(N*N); for(let y=0;y<N;y++)for(let x=0;x<N;x++)H[y*N+x]=hgt(x,y);
    const at=(x,y)=>H[(y&N-1)*N+(x&N-1)];
    wn = tex(cv(N, N, g => { const d = g.createImageData(N, N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = at(x + 1, y) - at(x - 1, y), dy = at(x, y + 1) - at(x, y - 1); const v = new T.Vector3(-dx * 2.2, -dy * 2.2, 1).normalize(); const i = (y * N + x) * 4; d.data[i] = (v.x * .5 + .5) * 255; d.data[i + 1] = (v.y * .5 + .5) * 255; d.data[i + 2] = (v.z * .5 + .5) * 255; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }), false);
    return shared(wn);
  }
  function water(S, o) {
    const n = waterNormals().clone(); n.needsUpdate = true; n.repeat.set(o.rep || 90, o.rep || 90);
    const m = new T.Mesh(new T.PlaneGeometry(o.w || 8000, o.d || 8000), new T.MeshPhysicalMaterial({ color: o.col || '#0d2230', roughness: o.rough ?? .215, metalness: .08, normalMap: n, normalScale: new T.Vector2(.69, .56), clearcoat: .22, envMapIntensity: .72 }));
    m.rotation.x = -Math.PI / 2; m.position.set(o.x || 0, o.y ?? -.6, o.z || 0); m.receiveShadow = true;
    S.add(m); S.up(t => { n.offset.set(t * .006, t * .01); });
    return m;
  }

  // particles: fire / smoke / snow / rain / embers
  function fire(S, x, y, z, k = 1, o = {}) {
    const n = (o.n || 70) * k | 0, R = rng((x * 13 + z * 7) | 0), pos = new Float32Array(n * 3), life = [];
    for (let i = 0; i < n; i++) life.push([R(), (R() - .5) * 3 * k, (R() - .5) * 3 * k, .6 + R() * .8]);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
    const pts = new T.Points(g, new T.PointsMaterial({ map: dotTex, color: o.col || '#ff8a2a', size: 2.6 * k, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
    S.add(pts);
    const gl = glow(S, o.glow || '#ff6a1a', 16 * k, x, y + 2 * k, z, .9);
    const L = new T.PointLight(o.glow || '#ff7a2a', 3 * k, 60 * k, 1.6); L.position.set(x, y + 3 * k, z); S.add(L);
    let sm;
    if (o.smoke !== false) {
      const sn = 26, sp = new Float32Array(sn * 3), sl = []; for (let i = 0; i < sn; i++) sl.push([R(), (R() - .5) * 4, (R() - .5) * 4]);
      const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3));
      sm = new T.Points(sg, new T.PointsMaterial({ map: smokeTex, color: o.smokeCol || '#1a1715', size: 26 * k, transparent: true, opacity: .55, depthWrite: false }));
      S.add(sm);
      S.up(t => { for (let i = 0; i < sn; i++) { const [p, a, b] = sl[i], u = (p + t * .05) % 1; sp[i * 3] = x + a * (1 + u * 5) + u * 30 * k; sp[i * 3 + 1] = y + 4 * k + u * 70 * k; sp[i * 3 + 2] = z + b * (1 + u * 5); } sg.attributes.position.needsUpdate = true; });
    }
    S.up(t => {
      for (let i = 0; i < n; i++) { const [p, a, b, sp] = life[i], u = (p + t * sp * .8) % 1; pos[i * 3] = x + a * (1 - u); pos[i * 3 + 1] = y + u * 7 * k; pos[i * 3 + 2] = z + b * (1 - u); }
      g.attributes.position.needsUpdate = true;
      const f = .85 + Math.sin(t * 13 + x) * .08 + Math.sin(t * 7.3 + z) * .07; gl.material.opacity = f; L.intensity = 3 * k * f;
    });
  }
  function precip(S, o) {
    const n = o.n || 3000, R = rng(21), pos = new Float32Array(n * 3), [x0, x1, z0, z1, top] = o.box;
    for (let i = 0; i < n; i++) { pos[i * 3] = x0 + R() * (x1 - x0); pos[i * 3 + 1] = R() * top; pos[i * 3 + 2] = z0 + R() * (z1 - z0); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
    const p = new T.Points(g, new T.PointsMaterial({ map: dotTex, color: o.col || '#fff', size: o.size || .7, transparent: true, opacity: o.op || .9, depthWrite: false }));
    S.add(p);
    const sp = o.speed || 3, drift = o.drift || .6;
    S.up((t, dt) => { for (let i = 0; i < n; i++) { let y = pos[i * 3 + 1] - sp * dt * (1 + (i % 7) * .08); if (y < 0) y += top; pos[i * 3 + 1] = y; pos[i * 3] += Math.sin(t + i) * drift * dt; } g.attributes.position.needsUpdate = true; });
  }
  function rain(S, o) {
    const n = o.n || 2500, R = rng(31), [x0, x1, z0, z1, top] = o.box, pos = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) { const x = x0 + R() * (x1 - x0), y = R() * top, z = z0 + R() * (z1 - z0); pos.set([x, y, z, x + .15, y + 2.2, z], i * 6); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
    S.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: o.col || '#9fb2c8', transparent: true, opacity: .35 })));
    S.up((t, dt) => { for (let i = 0; i < n; i++) { let y = pos[i * 6 + 1] - 60 * dt; if (y < 0) y += top; pos[i * 6 + 1] = y; pos[i * 6 + 4] = y + 2.2; } g.attributes.position.needsUpdate = true; });
  }
  function haze(S, pts, col = '#c9b8a0', size = 90, op = .35) {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts.flat(), 3));
    S.add(new T.Points(g, new T.PointsMaterial({ map: smokeTex, color: col, size, transparent: true, opacity: op, depthWrite: false })));
  }

  // text on a canvas texture
  function sign(text, o = {}) {
    const W = o.w || 512, H = o.h || 128;
    const c = cv(W, H, g => {
      g.fillStyle = o.bg || 'rgba(0,0,0,0)'; g.fillRect(0, 0, W, H);
      if (o.draw) return o.draw(g, W, H);
      g.fillStyle = o.col || '#fff'; g.font = `${o.weight || 700} ${o.size || H * .7}px ${o.font || 'Anton, Impact, sans-serif'}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      if (o.vertical) { const ch = text.split(''), step = H / ch.length; ch.forEach((l, i) => g.fillText(l, W / 2, step * (i + .5))); }
      else g.fillText(text, W / 2, H / 2 + (o.dy || 0));
    });
    return tex(c);
  }
  // A single texture still returns one mesh with one material. For stacked
  // LEDs pass rows top to bottom, each a texture or {front, back}. Batch by
  // texture, so repeated sheets on either face cost a single draw.
  function panel(S, t, w, h, x, y, z, ry = 0, k = 1.6) {
    const rows=Array.isArray(t)?t:[t], grouped=new Map(), b=new Batch();
    const dh=h/rows.length;
    rows.forEach((row,i)=>{
      const front=row.front||row, back=row.back||front;
      for(const side of [1,-1]){
        const map=side>0?front:back;
        if(!grouped.has(map))grouped.set(map,[]);
        grouped.get(map).push([side,h/2-i*dh]);
      }
    });
    const materials=[], groups=[];
    for(const [map,list] of grouped){
      const start=b.i.length;
      for(const [side,top] of list){
        const a=w*side/2, base=top-dh;
        b.quad([-a,base,0],[a,base,0],[a,top,0],[-a,top,0],[0,0,side],
          [[0,0],[1,0],[1,1],[0,1]]);
      }
      groups.push([start,b.i.length-start,materials.length]);
      materials.push(std('#fff',.4,0,{map,emissiveMap:map,emissive:0xffffff,
        emissiveIntensity:k,transparent:true,side:T.FrontSide}));
    }
    const m=b.mesh(materials.length===1?materials[0]:materials,false);
    if(materials.length>1)for(const group of groups)m.geometry.addGroup(...group);
    m.name='LED panel';
    m.position.set(x,y,z);m.rotation.y=ry;S.add(m);return m;
  }

  // jagged light line (energy cracks, webs)
  function lines(S, segs, color, op = 1, add = true) {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(segs.flat(), 3));
    return S.add(new T.LineSegments(g, new T.LineBasicMaterial({ color, transparent: true, opacity: op, blending: add ? T.AdditiveBlending : T.NormalBlending, depthWrite: false })));
  }

  // magic circle (sorcery mandala) texture
  let mandT;
  function mandala() {
    if (mandT) return mandT;
    mandT = tex(cv(512, 512, g => {
      g.translate(256, 256); g.strokeStyle = '#fff'; g.fillStyle = '#fff';
      const ring = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); };
      ring(246, 6); ring(226, 3); ring(150, 4); ring(130, 2); ring(60, 3);
      for (let i = 0; i < 72; i++) { g.save(); g.rotate(i / 72 * Math.PI * 2); g.fillRect(-1, -246, 2, i % 6 ? 14 : 22); g.restore(); }
      for (let k = 0; k < 2; k++) { g.save(); g.rotate(k * Math.PI / 4); g.lineWidth = 3; g.strokeRect(-150 / Math.SQRT2 * 1.4, -150 / Math.SQRT2 * 1.4, 150 * 1.98, 150 * 1.98); g.restore(); }
      for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * Math.PI / 4); g.beginPath(); g.moveTo(0, -60); g.lineTo(0, -130); g.lineWidth = 2; g.stroke(); g.beginPath(); g.arc(0, -188, 18, 0, 7); g.lineWidth = 2.5; g.stroke(); g.restore(); }
    }));
    return shared(mandT);
  }
  function spell(S, x, y, z, r, o = {}) {
    const m = new T.Mesh(new T.PlaneGeometry(r * 2, r * 2), new T.MeshBasicMaterial({ map: mandala(), color: o.col || '#ffa53a', transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }));
    m.position.set(x, y, z); if (o.rx != null) m.rotation.x = o.rx; if (o.ry != null) m.rotation.y = o.ry;
    S.add(m); const sp = o.spin ?? .4; S.up(t => { m.rotation.z = t * sp; });
    glow(S, o.col || '#ff9a2a', r * 2.6, x, y, z, .45);
    return m;
  }

  // helicopter
  function heli(o = {}) {
    const g = new T.Group(), body = std(o.col || '#2f3529', .55, .3), dark = std('#111', .4, .6);
    const f = new T.Mesh(new T.SphereGeometry(1, 20, 14), body); f.scale.set(4.2, 1.7, 1.6); f.castShadow = true; g.add(f);
    const glass = new T.Mesh(new T.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), std('#0c1218', .05, .9)); glass.scale.set(1.6, 1.1, 1.3); glass.position.set(2.6, .4, 0); glass.rotation.z = -.5; g.add(glass);
    const tail = cyl(.35, .7, 9, body); tail.rotation.z = Math.PI / 2; tail.position.set(-7.5, .5, 0); g.add(tail);
    const fin = box(1.6, 2.6, .25, body, -11.6, 1.6, 0); fin.rotation.z = -.3; g.add(fin);
    g.add(box(1, .5, 5.8, dark, -.2, 2, 0));
    const rot = new T.Group(); rot.position.set(0, 2.5, 0);
    for (let i = 0; i < 4; i++) { const b = box(8.2, .08, .5, dark); b.position.x = 4.1; const p = new T.Group(); p.rotation.y = i * Math.PI / 2; p.add(b); rot.add(p); }
    g.add(rot);
    const tr = new T.Group(); tr.position.set(-11.8, 1.8, .35); for (let i = 0; i < 2; i++) { const b = box(.2, 3, .3, dark); b.rotation.z = i * Math.PI / 2; tr.add(b); } g.add(tr);
    g.userData.spin = t => { rot.rotation.y = t * 22; tr.rotation.z = t * 30; };
    return g;
  }

  // simple human silhouette texture (for crowds / Void shadows)
  let silT;
  function silhouette() {
    if (silT) return silT;
    silT = tex(cv(128, 256, g => {
      g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 34, 20, 0, 7); g.fill();
      g.beginPath(); g.moveTo(40, 62); g.quadraticCurveTo(64, 54, 88, 62); g.lineTo(96, 140); g.lineTo(84, 142); g.lineTo(82, 250); g.lineTo(68, 250); g.lineTo(64, 160); g.lineTo(60, 250); g.lineTo(46, 250); g.lineTo(44, 142); g.lineTo(32, 140); g.closePath(); g.fill();
    }));
    return shared(silT);
  }

  function crowd(S, pts, o = {}) {
    const R = rng(o.seed || 17), n = pts.length;
    const g = new T.CapsuleGeometry(.28, 1.1, 3, 6); g.translate(0, .85, 0);
    const m = new T.InstancedMesh(g, std('#fff', .8), n), M = new T.Matrix4();
    const pal = o.pal || ['#1d1f24', '#3b3f47', '#6c5a48', '#8f2c2c', '#2e4a6b', '#c9c3b6', '#4c5a3a'];
    pts.forEach(([x, z], i) => { M.makeTranslation(x, 0, z); m.setMatrixAt(i, M); m.setColorAt(i, C(pal[(R() * pal.length) | 0])); });
    m.castShadow = true; S.add(m);
  }

  // smooth path helper
  const curve = (pts, closed = false) => new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), closed, 'catmullrom', .5);

  // trail (glowing hero streak) following a function of time
  function streak(S, f, color, n = 40) {
    const pos = new Float32Array(n * 3), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
    const ln = new T.Line(g, new T.LineBasicMaterial({ color, transparent: true, opacity: .9, blending: T.AdditiveBlending, depthWrite: false }));
    S.add(ln);
    const head = glow(S, color, 14, 0, 0, 0, 1), V = new T.Vector3();
    S.up(t => { for (let i = 0; i < n; i++) { f(t - i * .03, V); pos.set([V.x, V.y, V.z], i * 3); } g.attributes.position.needsUpdate = true; f(t, V); head.position.copy(V); });
  }

  // ---------- real city (NYC Open Data footprints)
  Batch.prototype.tri = function (a, b, c, n) { const o = this.p.length / 3; for (const v of [a, b, c]) { this.p.push(v[0], v[1], v[2]); this.n.push(...n); this.u.push(v[0] / 20, v[2] / 20); } this.i.push(o, o + 1, o + 2); };
  const area = r => { let s = 0; for (let i = 0, n = r.length; i < n; i++) { const a = r[i], b = r[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
  const toPts = f => { const p = []; for (let i = 0; i < f.length; i += 2) p.push([f[i] / 10, f[i + 1] / 10]); return p; };
  function pickStyle(h, y, R) {
    const r = R();
    // -1 is a demolition flag, not a construction date.
    if (y === -1) return h > 60 ? (r < .5 ? 'stone' : 'dark') : (r < .62 ? 'brick' : 'white');
    if (y && y < 1900) return h > 40 ? 'stone' : r < .5 ? 'brown' : r < .8 ? 'brick' : 'red';
    if (y && y < 1946) return h > 55 ? (r < .5 ? 'deco' : 'stone') : r < .45 ? 'brick' : r < .7 ? 'red' : r < .85 ? 'stone' : 'brown';
    if (y && y < 1970) return h>45 ? (r<.3?'stone':r<.6?'glass':r<.94?'dark':'white') : r<.65?'brick':'stone';
    if (y && y < 1995) return h>45 ? (r<.56?'dark':r<.83?'glass':r<.94?'stone':'blue') : r<.45?'brick':r<.85?'stone':'dark';
    if (y) return h>45 ? (r<.38?'glass':r<.60?'blue':'dark') : r<.17?'white':r<.64?'brick':r<.8?'stone':'glass';
    return h > 60 ? (r < .5 ? 'stone' : r < .78 ? 'glass' : 'deco')
      : r < .4 ? 'brick' : r < .62 ? 'brown' : r < .86 ? 'red' : 'stone';
  }
  // Quantization can collapse edges. Clean before computing hole offsets, since
  // ShapeUtils also removes closing duplicates from the arrays it receives.
  function cleanRing(r) {
    let n = 0;
    for (const p of r) {
      if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue;
      if (!n || p[0] !== r[n-1][0] || p[1] !== r[n-1][1]) r[n++] = p;
    }
    if (n && r[0][0] === r[n-1][0] && r[0][1] === r[n-1][1]) n--;
    r.length = n;
    return n >= 3 && Math.abs(area(r)) > .001;
  }
  function extrude(walls, roof, rings, y0, h, skin) {
    if (!(h > 0) || !Number.isFinite(h) || !rings.length || !cleanRing(rings[0])) return false;
    const y1 = y0 + h, bottom = y0 === 0 ? -.12 : y0;
    const floors = Math.max(1, Math.round(h / (TH / 6)));
    const v0 = y0 / TH, v1 = v0 + (h < 2.7 ? h / TH : floors / 6);
    const contours = [rings[0], ...rings.slice(1).filter(cleanRing)];
    contours.forEach((r, k) => {
      if ((area(r) > 0) === (k === 0)) r.reverse();
      let u = 0;
      for (let i = 0; i < r.length; i++) {
        const a = r[i], b = r[(i + 1) % r.length], dx = b[0] - a[0], dz = b[1] - a[1];
        const L = Math.hypot(dx, dz), nn = [-dz / L, 0, dx / L], u1 = u + L / TW;
        const uv = skin && wallUV(skin, nn, [a[0],y0,a[1]], L, y0, y1);
        if(skin)skin.profile(y1,4);
        walls.quad([a[0], bottom, a[1]], [b[0], bottom, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], nn,
          uv ? [uv(0,y0),uv(L,y0),uv(L,y1),uv(0,y1)] : [[u, v0], [u1, v0], [u1, v1], [u, v1]]);
        u = u1;
      }
    });
    const vectors = contours.map(r => r.map(([x,z]) => new T.Vector2(x,z)));
    const tris = T.ShapeUtils.triangulateShape(vectors[0], vectors.slice(1));
    const all = vectors.flat(), P = v => [v.x, y1, v.y];
    for (const [i, j, k] of tris) {
      const a = all[i], b = all[j], c = all[k];
      const s = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y);
      if (Math.abs(s) < 1e-9) continue;
      roof.tri(P(a), P(s < 0 ? b : c), P(s < 0 ? c : b), [0, 1, 0]);
    }
    return true;
  }
  Batch.prototype.triUV = function (a, b, c, n, ua, ub, uc) { const o = this.p.length / 3; for (const v of [a, b, c]) { this.p.push(v[0], v[1], v[2]); this.n.push(...n); } this.u.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]); this.i.push(o, o + 1, o + 2); };
  // Measured building from the NYC 3D model: m = [roofs, facades], flat decimetre x,z,y triples.
  // Python winds facades outward in (x, z, height) space; swapping to three's (x, height, z) mirrors
  // the winding, so the outward normal here comes from the reversed polygon.
  function wallUV(skin, n, a, len, low, high) {
    const bays = Math.max(1, Math.round(len / skin.pitch));
    if (skin.faces && len > 1.8) skin.faces.push({
      x:a[0], z:a[2], nx:n[0], nz:n[2], len, low, high, bays
    });
    // Offset by whole bays so adjacent walls have different offices while
    // the physical frames still line up exactly with their atlas windows.
    const start=skin.u+Math.floor(Math.abs(a[0]*.79+a[2]*.27))%101;
    return (u,y) => [(start + u*bays/len)/4, (skin.v + y/skin.floor)/6];
  }
  function lod2(walls, roof, m, uo, hk = 1, skin) {
    const [roofs, facs] = m; let n = 0;
    // Distant CityGML tiers and raised LiDAR clusters use sections in decimetres.
    // Use the same batches, profile attributes and wall UVs as near models.
    if (m[2]) {
      for (const [low, high, ...rings] of m[2]) {
        if (extrude(walls, roof, rings.map(toPts), low * hk / 10, (high - low) * hk / 10, skin)) n++;
      }
    }
    const V2 = T.Vector2;
    for (const f of facs) {
      const p = []; for (let i = 0; i < f.length; i += 3) p.push([f[i] / 10, f[i + 2] / 10 * hk, f[i + 1] / 10]);
      if (p.length < 3) continue;
      p.reverse();
      let nx = 0, nz = 0;
      for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; nx += (a[1] - b[1]) * (a[2] + b[2]); nz += (a[0] - b[0]) * (a[1] + b[1]); }
      const nl = Math.hypot(nx, nz); if (nl < 1e-6) continue;
      const nn = [nx / nl, 0, nz / nl], ex = -nn[2], ez = nn[0];
      const s2 = p.map(q => new V2((q[0] - p[0][0]) * ex + (q[2] - p[0][2]) * ez, q[1]));
      let tris; try { tris = T.ShapeUtils.triangulateShape(s2, []); } catch (e) { continue; }
      const base = (p[0][0] * ex + p[0][2] * ez);
      let uv = i => [(base + s2[i].x) / TW + uo, s2[i].y / TH];
      if (skin) {
        // s2.x runs right to left when viewed from outside.
        let l=0, r=0, low=Infinity, high=-Infinity;
        for (let j=0;j<s2.length;j++) {
          if (s2[j].x>s2[l].x) l=j;
          if (s2[j].x<s2[r].x) r=j;
          low=Math.min(low,s2[j].y); high=Math.max(high,s2[j].y);
        }
        const w=s2[l].x-s2[r].x;
        if(w<.001) continue;
        const map=wallUV(skin,nn,p[l],w,low,high);
        uv = i => map(s2[l].x-s2[i].x,s2[i].y);
        skin.profile(high,tris.length*3);
      }
      for (const [a, b, c] of tris) {
        // keep each triangle facing out
        const A = p[a], B = p[b], C = p[c];
        const cx = (B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]), cz = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
        if (cx * nn[0] + cz * nn[2] >= 0) walls.triUV(A, B, C, nn, uv(a), uv(b), uv(c)); else walls.triUV(A, C, B, nn, uv(a), uv(c), uv(b));
        n++;
      }
    }
    for (const f of roofs) {
      const p = []; for (let i = 0; i < f.length; i += 3) p.push([f[i] / 10, f[i + 2] / 10 * hk, f[i + 1] / 10]);
      if (p.length < 3) continue;
      let tris; try { tris = T.ShapeUtils.triangulateShape(p.map(q => new V2(q[0], q[2])), []); } catch (e) { continue; }
      for (const [a, b, c] of tris) {
        const A = p[a], B = p[b], C = p[c];
        let nx = (B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]), ny = (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]), nz = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
        const l = Math.hypot(nx, ny, nz); if (l < 1e-9) continue;
        if (ny < 0) roof.tri(A, C, B, [-nx / l, -ny / l, -nz / l]); else roof.tri(A, B, C, [nx / l, ny / l, nz / l]);
        n++;
      }
    }
    return n > 0;
  }
  // Roadbed and sidewalks from the NYC Planimetric Database.
  const asphaltTex = (() => { const R = rng(21); const t = tex(cv(256, 256, c => { c.fillStyle = '#3a3b3e'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 9000; i++) { const v = 40 + R() * 50 | 0; c.fillStyle = `rgba(${v},${v},${v + 3},.35)`; c.fillRect(R() * 256, R() * 256, 1 + R() * 2, 1 + R() * 2); } for (let i = 0; i < 14; i++) { c.strokeStyle = 'rgba(20,20,22,.35)'; c.lineWidth = 1 + R() * 2; c.beginPath(); let x = R() * 256, y = R() * 256; c.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (R() - .5) * 60; y += (R() - .5) * 60; c.lineTo(x, y); } c.stroke(); } })); t.repeat.set(1, 1); return t; })();
  const concreteTex = (() => { const R = rng(22); const t = tex(cv(256, 256, c => { c.fillStyle = '#9d9a93'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 6000; i++) { const v = 130 + R() * 60 | 0; c.fillStyle = `rgba(${v},${v - 2},${v - 6},.3)`; c.fillRect(R() * 256, R() * 256, 2, 2); } c.strokeStyle = 'rgba(60,58,54,.45)'; c.lineWidth = 2; for (let k = 0; k <= 256; k += 64) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k, 256); c.stroke(); c.beginPath(); c.moveTo(0, k); c.lineTo(256, k); c.stroke(); } })); return t; })();
  [asphaltTex, concreteTex].forEach(shared);
  // streets in steps, as realCityParts below.
  function* streetsParts(S, D, o = {}) {
    const mk = (list, map, rep, col, y, rough) => {
      if (!list || !list.length) return null;
      const g = new T.ShapeGeometry(list.map(polyShape), 1);
      const uv = g.attributes.uv, pos = g.attributes.position;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / rep, pos.getY(i) / rep);
      // Sidewalk slabs follow the dominant local curb, even where the
      // Village streets turn away from the Manhattan grid. ShapeGeometry
      // emits a separate group of triangle indices for each polygon.
      if (map === concreteTex) for (const group of g.groups) {
        const ring=toPts(list[group.materialIndex][0]);
        let len=0, c=1, s=0;
        ring.forEach(([x,z],j)=>{
          const [a,b]=ring[(j+1)%ring.length], length=Math.hypot(a-x,b-z);
          if(length>len){ len=length; c=(a-x)/len; s=(z-b)/len; }
        });
        for(let j=group.start;j<group.start+group.count;j++){
          const i=g.index.getX(j), x=pos.getX(i), y=pos.getY(i);
          uv.setXY(i,(x*c+y*s)/rep,(y*c-x*s)/rep);
        }
      }
      const mt = new T.MeshStandardMaterial({ map, color: col, roughness: rough, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
      if (o.wet) { if (window.LOOK && map === asphaltTex) LOOK.wet(mt); else { mt.roughness = .18; mt.metalness = .25; } }
      const m = new T.Mesh(g, edgeMist(mt,D)); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; S.add(m); return m;
    };
    const road = mk(D.road, asphaltTex, 9, o.road || '#ffffff', .04, .93);
    yield;
    const walk = mk(D.walk, concreteTex, 6, o.walk || '#ffffff', .16, .9);
    const parts = { road, walk };
    const det = window.K.detail;
    if (det?.streetsParts) { yield; yield* det.streetsParts(S,D,o,parts); } else det?.streets(S,D,o,parts);
    return parts;
  }
  function streets(S, D, o) { const it = streetsParts(S, D, o); let r; while (!(r = it.next()).done); return r.value; }
  let tarMap, lawnMap;
  function roofSurface() {
    if (!tarMap) tarMap=shared(tex(cv(1024,1024,g=>{
      // One 20 m tile of a built-up roof, neutral so each lot's own colour shows through: laps of
      // roll roofing, patches cut in over the years, ponding rings, stains, loose aggregate.
      const r=rng(812), N=1024;
      g.fillStyle='#f1f0ed';g.fillRect(0,0,N,N);
      const wrap=(x,y,w,h,f)=>{for(const dx of [-N,0,N])for(const dy of [-N,0,N]){if(x+dx+w<0||x+dx>N||y+dy+h<0||y+dy>N)continue;g.save();g.translate(dx,dy);f();g.restore();}};
      // the laps: a metre apart, a shadow line and the lighter edge of the sheet above it
      for(let y=0;y<N;y+=N/20){
        const wob=(r()-.5)*5;
        g.fillStyle='rgba(30,26,22,.2)';g.fillRect(0,y+wob,N,1.6);g.fillStyle='rgba(255,255,255,.3)';g.fillRect(0,y+wob+1.6,N,1.2);
        const band=g.createLinearGradient(0,y+wob,0,y+wob+N/20);band.addColorStop(0,`rgba(40,34,28,${.02+.07*r()})`);band.addColorStop(1,'rgba(40,34,28,0)');g.fillStyle=band;g.fillRect(0,y+wob+2,N,N/20);
        for(let x=r()*400;x<N;x+=380+r()*500){g.fillStyle='rgba(30,26,22,.16)';g.fillRect(x,y+wob,1.4,N/20);}       // end laps
      }
      for(let i=0;i<93;i++){
        const x=r()*N,z=r()*N, radius=16+r()*100;
        const stain=g.createRadialGradient(x,z,0,x,z,radius);
        stain.addColorStop(0,'rgba(46,42,38,.1)');
        stain.addColorStop(1,'rgba(46,42,38,0)');
        g.fillStyle=stain;
        wrap(x-radius,z-radius,2*radius,2*radius,()=>g.fillRect(x-radius,z-radius,2*radius,2*radius));
      }
      // patches: newer felt, tarred at the edges; a few silvered with aluminium coating
      for(let i=0;i<22;i++){
        const x=r()*N,y=r()*N,w=40+r()*170,h=30+r()*120,k=r();
        wrap(x,y,w,h,()=>{
          g.fillStyle=k<.4?'rgba(24,22,20,.16)':k<.75?'rgba(255,255,255,.2)':'rgba(70,60,48,.12)';g.fillRect(x,y,w,h);
          g.strokeStyle='rgba(20,18,16,.3)';g.lineWidth=2.2;g.strokeRect(x,y,w,h);
          if(k>=.4&&k<.75){g.fillStyle='rgba(120,125,130,.1)';for(let q=0;q<w;q+=7)g.fillRect(x+q,y,3,h);}
        });
      }
      // ponding: the tide marks where water stands after rain
      for(let i=0;i<9;i++){
        const x=r()*N,y=r()*N,a=30+r()*70,b=20+r()*46;
        wrap(x-a,y-b,2*a,2*b,()=>{g.strokeStyle='rgba(60,52,42,.2)';g.lineWidth=2.5;g.beginPath();g.ellipse(x,y,a,b,r()*3,0,6.283);g.stroke();g.fillStyle='rgba(50,44,36,.07)';g.fill();g.strokeStyle='rgba(255,255,255,.14)';g.lineWidth=1.2;g.beginPath();g.ellipse(x,y,a*.8,b*.8,0,0,6.283);g.stroke();});
      }
      // drips of tar round a flashing, tracks worn by feet
      for(let i=0;i<60;i++){g.fillStyle='rgba(18,16,15,.3)';const x=r()*N,y=r()*N;g.beginPath();g.ellipse(x,y,2+r()*7,1.5+r()*4,r()*3,0,6.283);g.fill();}
      for(let i=0;i<60000;i++){
        g.fillStyle=r()<.5?'#352f2939':'#ffffffcb';
        g.fillRect(r()*N,r()*N,.8+r()*2,.8+r()*1.8);
      }
    })));
    return tarMap;
  }
  function grassSurface() {
    if(!lawnMap){
      lawnMap=shared(tex(cv(256,256,g=>{
        const r=rng(721);
        g.fillStyle='#f7f7ed';g.fillRect(0,0,256,256);
        for(let i=0;i<5700;i++){
          g.fillStyle=i%2?'#494d2b21':'#ffe69628';
          const w=i<80?22:2;
          g.fillRect(r()*256,r()*256,w,w*1.32);
        }
      })));
      lawnMap.repeat.set(.09,.09);
    }
    return lawnMap;
  }
  function roofTint(st,year,built,rand) {
    const newer=built>=1980 || STY[st].cw;
    if (year>=2000 && newer && rand()<.033) return C('#566453');
    const cool=year>=1980 && rand() < (newer ? .46 : year>=2010 ? .19 : .07);
    const options=cool ? ['#c4c5c1','#d2d2cc','#b7bbba'] :
      newer ? ['#868885','#777b80','#51585e','#95958f'] :
      ['#484847','#62615d','#674d42','#36393c','#797871','#484e50'];
    return C(options[Math.floor(rand()*options.length)]).multiplyScalar(.86+.29*rand());
  }
  // The look of one shared-city building, from its id alone: facade style, wall tone, roof tint,
  // and the flat colour the far boxes use. Same answer in every scene and every layer.
  function lotLook(pid, h, y, yr, out = {}) {
    const r = rng(pid ^ 0x51f15eed);
    const st = pickStyle(h, y || (yr<1960 ? yr : 0), r), cw = STY[st].cw ? 1 : 0;
    const k=.57+r()*.63, warmth=r()*.32-.16;
    const tone=cw ? [[.73,.98,.93],[1.33,1,.64],[1,.94,.98],[.77,.86,1.1],[1.38,1.03,.83]]
      : [[1,.93,.8],[1,.97,.99],[.87,.95,1.07],[.93,.84,.79],[1.06,.96,.86]];
    const [red,green,blue]=tone[Math.floor(r()*tone.length)];
    out.st=st; out.cw=cw; out.tone=[red*k*(1+warmth),green*k,blue*k*(1-warmth)];
    out.tint=roofTint(st,yr??2025,y,r);
    const base=baseColor[st] || (baseColor[st]=C(STY[st].base));
    out.rgb=[base.r*out.tone[0],base.g*out.tone[1],base.b*out.tone[2]];
    out.roof=[out.tint.r,out.tint.g,out.tint.b];
    const F=window.K.facades;
    if(F){
      // The far boxes take the same type and colour the building wears up close.
      const type=F.classify({h, year:y>0 ? y : yr && yr<1960 ? yr : 0, seed:pid});
      out.type=type; out.st=FACADE_ST[type]; out.cw=type==='curtain'||type==='glass' ? 1 : 0; out.rgb=F.color(type,pid);
    }
    return out;
  }
  // facades.js, when loaded, decides what a building is made of: its type, wall colour, bay and
  // storey. The old style name is kept for everything else that asks for one (roofs, street trim).
  const FACADE_ST={prewar:'brick',brownstone:'brown',castiron:'white',deco:'deco',curtain:'dark',glass:'glass',whitebrick:'white'};
  const FACADE_OF={glass:'glass',blue:'glass',dark:'curtain',stone:'prewar',deco:'deco',brick:'prewar',red:'prewar',brown:'brownstone',white:'whitebrick'};
  function facadeLook(D, seed, h, y, yr, ring, cx, cz, style) {
    const F=window.K.facades; if(!F) return null;
    const built=y>0 ? y : yr && yr<1960 ? yr : 0;
    const borough=D?.c ? F.borough(D.c[0]-cz/110574, D.c[1]+cx/(Math.cos(D.c[0]*Math.PI/180)*111320)) : undefined;
    const type=style ? FACADE_OF[style] || 'prewar' : F.classify({h, year:built, area:Math.abs(area(ring)), borough, seed});
    const rgb=F.color(type,seed), spec=F.spec(type);
    return {type, st:FACADE_ST[type], rgb, spec};
  }
  const baseColor={};
  // realCity in steps (engine.js slices long builds): a generator that yields every few buildings; realCity runs it
  // through at once. Same work, same order, same random draws.
  function* realCityParts(S, D, o = {}) {
    const walls = new Map(), roofs = [new Batch(),new Batch()];
    const R = rng(o.seed || 1), cut = o.cut || [], lots = [], trim=[];
    const roofColors=[[],[]];
    const yr = o.year ?? S.year, standing = window.K.city?.standing;
    // Materials can be shared by every piece of city in one scene (the streamed rings pass a Map).
    const materials = o.materials || new Map();
    const DET = o.detail === false ? null : window.K.detail;   // detail: false, the bare blocks (no facade trim)
    const siteOut = o.far ? null : window.K.city?.nearOut?.(S, D, o, yr);
    const one = (b, idx) => {
      const h = b[0] / 10 * (o.hk || 1), y = b[1], rings = b.slice(2).map(toPts), out = rings[0];
      if (!out || out.length < 3) return;
      // y = -1: in the 2014 survey but gone from today's footprints (demolished since).
      // Shared-city records carry the year they came down in D.gone: one filter for every layer.
      if (D.gone && standing) { if (!standing(y, D.gone[idx], yr)) return; }
      else if (yr && (y === -1 ? (yr >= 2019 || yr < 1990) : y > yr + .5)) return;
      let cx = 0, cz = 0; out.forEach(p => { cx += p[0]; cz += p[1]; }); cx /= out.length; cz /= out.length;
      if (cut.some(([x, z, r]) => (cx - x) ** 2 + (cz - z) ** 2 < r * r)) return;
      if (o.filter && !o.filter(cx, cz, h, y)) return;
      // An MCU site stands on this lot (mcu-sites.js) and this scene does not build its own.
      if (siteOut && siteOut(D.pid?.[idx], cx, cz)) return;
      // A shared-city building has one identity (pid) in every scene and at every distance,
      // so its material, colour and roof agree wherever it is seen from.
      const pid = D.pid?.[idx], look = pid!=null && !o.style ? lotLook(pid, h, y, yr) : null;
      const st0 = look ? look.st : o.style ? o.style(h, y, R) : pickStyle(h, y || (yr<1960 ? yr : 0), R);
      const fac = o.plain ? null : facadeLook(D, pid ?? (Math.imul(b[2][0],73856093) ^ Math.imul(b[2][1],19349663)), h, y, yr, out, cx, cz, o.style && st0);
      const st = fac ? fac.st : st0;
      const m = D.m?.[idx], measured = m && !o.noLod, dist = Math.hypot(cx,cz);
      const near = dist < 275 && !o.far ? 1 : 0;
      const rand = look ? rng(pid ^ 0x2545f491) : rng(Math.imul(b[2][0],73856093) ^ Math.imul(b[2][1],19349663) ^ (o.seed || 1));
      const variant = o.far ? 0 : Math.floor(rand()*3), key=fac ? fac.type+near : st+variant+near;
      if (!walls.has(key)) walls.set(key,{batch:new Batch(),rgb:[],profile:[],st,variant,near,type:fac?.type});
      const {batch,rgb,profile}=walls.get(key), roof=roofs[near], start=batch.p.length, roofStart=roof.p.length;
      const jf = rand()*.34, jp = .91+.18*rand();
      const floor = fac ? fac.spec.floor*(.95+.3*jf) : (STY[st].cw ? 3.85 : y && y<1946 ? 3.3 : 3.12) + jf;
      const skin = {variant, pitch:fac ? fac.spec.bay*jp : [3.65,2.62,4.12][variant]*jp,
        floor:h>2.6 ? h/Math.max(1,Math.round(h/floor)) : floor,
        u:rand()*4|0, v:rand()*6|0, faces:near && DET ? [] : null};
      if (fac) skin.v = 0;  // storeys count from the street: ground floor, typical floors, crown
      const phase=rand()*192;
      skin.profile=(top,count)=>{
        for(let i=0;i<count;i++)profile.push(skin.floor,h/skin.floor,phase,top/skin.floor);
      };
      if (measured) {
        if (!lod2(batch, roof, m, look ? rand() : R(), o.hk || 1, skin)) return;
      } else {
        // Only approximate setbacks for broad, rectangular, unsurveyed towers.
        const tier = h>67 && out.length===4 && rings.length===1 && Math.abs(area(out))>430 &&
          (!y || y>=1916) && dist<750 && out.every(([x,z])=>Math.hypot(x-cx,z-cz)>8);
        const baseH=tier ? Math.round(h*.68/skin.floor)*skin.floor : h;
        if (!extrude(batch,roof,rings,0,baseH,skin)) return;
        if(tier) extrude(batch,roof,[out.map(([x,z])=>[cx+.78*(x-cx),cz+.78*(z-cz)])],baseH,h-baseH,skin);
      }
      const k=.57+rand()*.63, warmth=rand()*.32-.16;
      const tone=STY[st].cw ? [[.73,.98,.93],[1.33,1,.64],[1,.94,.98],[.77,.86,1.1],[1.38,1.03,.83]]
        : [[1,.93,.8],[1,.97,.99],[.87,.95,1.07],[.93,.84,.79],[1.06,.96,.86]];
      const [red,green,blue]=tone[Math.floor(rand()*tone.length)];
      if (fac) for(let i=start;i<batch.p.length;i+=3) rgb.push(fac.rgb[0],fac.rgb[1],fac.rgb[2]);
      else if (look) for(let i=start;i<batch.p.length;i+=3) rgb.push(look.tone[0],look.tone[1],look.tone[2]);
      else for(let i=start;i<batch.p.length;i+=3) rgb.push(red*k*(1+warmth),green*k,blue*k*(1-warmth));
      const tint=o.roofCol!=null ? C(o.roofCol) : look ? look.tint : roofTint(st,yr??2025,y,rng(b[2][0]*1013+b[2][1]));
      const colors=roofColors[near];
      for(let i=roofStart;i<roof.p.length;i+=3)colors.push(tint.r,tint.g,tint.b);
      const lot={ x: cx, z: cz, h, y, ring: out, st, lod: !!m };
      lots.push(lot);
      // Avoid placing procedural equipment on top of scanned roof structures: the loose pieces go by the tiers instead.
      // The painted windows carry their own sills and lintels: street trim keeps cornices, piers and shops.
      const wallHex = fac && '#' + new T.Color().fromArray(fac.rgb).getHexString();
      const trimLook = fac && skin.faces ? { s: { ...STY[st], base: wallHex, ...(STY[st].piers ? { frame: wallHex } : null) }, panes: [] } : null;
      if (skin.faces) trim.push({ lot, skin, trimLook, roofs: measured ? (m[3] === 'lidar' ? [] : m[0]) : null, planes: measured ? m[0] : null, tiers: measured && m[2] || null, rings, dist, rand });
    };
    for (let idx = 0; idx < D.b.length; idx++) { one(D.b[idx], idx); if ((idx & 15) === 15) yield; }
    const g = new T.Group();
    g.name=o.far ? 'City ring' : 'Neighbourhood';
    let wi = 0;
    for (const {batch,rgb,profile,st,variant,near,type} of walls.values()) {
      if (!(++wi & 7)) yield;
      if (!batch.i.length) continue;
      const k=type ? 'facade-'+type : st+variant;
      if (!materials.has(k)) {
        const mat=type ? window.K.facades.material(type,0,{batched:true,uvScale:[4,6],lit:o.lit??1}) : districtMaterial(st,variant,o.lit??1);
        materials.set(k,edgeMist(mat,D));
      }
      const mesh=batch.mesh(materials.get(k),!!near);
      mesh.geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      mesh.geometry.setAttribute('district',new T.Float32BufferAttribute(profile,4));
      mesh.name='Building walls'; g.add(mesh);
    }
    roofs.forEach((roof,i)=>{
      if(!roof.i.length)return;
      if(!materials.has('roof'))materials.set('roof',edgeMist(std('#fff',.92,0,{map:roofSurface(),vertexColors:true}),D));
      const mesh=roof.mesh(materials.get('roof'),!!i);
      mesh.geometry.setAttribute('color',new T.Float32BufferAttribute(roofColors[i],3));
      mesh.name='Building roofs'; g.add(mesh);
    });
    yield;
    const det = o.far ? null : DET;
    if (det?.buildingsParts) yield* det.buildingsParts(S,D,o,g,trim); else det?.buildings(S,D,o,g,trim);
    S.add(g);
    return { lots, group: g };
  }
  function realCity(S, D, o) { const it = realCityParts(S, D, o); let r; while (!(r = it.next()).done); return r.value; }
  function polyShape(p) {
    const s = new T.Shape(toPts(p[0]).map(([x, z]) => new T.Vector2(x, -z)));
    for (const h of p.slice(1)) s.holes.push(new T.Path(toPts(h).map(([x, z]) => new T.Vector2(x, -z))));
    return s;
  }
  // Seamless value noise in world metres. Mipmaps integrate tree crowns and
  // ripples into larger swaths of colour as the camera rises.
  function terrainMap(size, metres, seed, paint) {
    const random = rng(seed);
    const values = Float32Array.from({length:256*256}, () => random()-.5);
    const at = (i,j) => values[(i&255) + ((j&255)<<8)];
    const smooth = a => a*a*(3-2*a);
    function noise(x,y,count) {
      x *= count/size; y *= count/size;
      const i = Math.floor(x), j = Math.floor(y);
      const a = smooth(x-i), b = smooth(y-j);
      const u = (i+1)%count, v = (j+1)%count;
      return (1-b)*((1-a)*at(i,j)+a*at(u,j))+b*((1-a)*at(i,v)+a*at(u,v));
    }
    const map = tex(cv(size,size,g => {
      const pixels = g.createImageData(size,size);
      for (let y=0; y<size; y++) for (let x=0; x<size; x++) {
        const rgb = paint(x,y,noise,random);
        const i = 4*(x+size*y);
        pixels.data[i] = rgb[0]; pixels.data[i+1] = rgb[1];
        pixels.data[i+2] = rgb[2]; pixels.data[i+3] = 255;
      }
      g.putImageData(pixels,0,0);
    }));
    map.repeat.setScalar(1/metres);
    return map;
  }

  // Overview only. A 64 m roof tile stores membrane reflectance in R and
  // neutral fittings in G. The two contributions add in linear light so a
  // galvanized fan box stays the same colour over tar or a white roof.
  function overviewRoof() {
    return tex(cv(1024,1024,g => {
      const r=rng(1249);
      const rect=(x,y,w,h,col)=>{
        g.fillStyle=col; g.fillRect(x,y,w,h);
      };
      rect(0,0,1024,1024,'#c80000');
      for (let j=0; j<1024; j+=32) {
        rect(0,j,1024,32,'rgba(255,0,0,'+r()*.32+')');
        rect(0,j,1024,1,'#660000');
        rect(0,j+1,1024,1,'#ed0000');
        for (let x=r()*224; x<1024; x+=224) rect(x,j,1,32,'#920000');
      }
      for (let i=0; i<200; i++)
        rect(r()*1024,r()*1024,8+r()*124,4+r()*52,r()<.5?'#3a000020':'#ff00002a');
      for (let i=0; i<64; i++) {
        const x=8+i%8*128+r()*42, y=32+(i>>3)*128+r()*43;
        if (r()<.66) continue;
        const count=1+Math.floor(r()*3), w=24*count;
        rect(x+12,y-12,w+7,38,'#100000aa');
        rect(x-3,y-4,w+6,38,'#000900');
        rect(x,y,w,32,'#004900');
        rect(x,y+29,w,3,'#009700');
        for (let j=0; j<count; j++) {
          const u=x+j*24;
          rect(u,y,2,32,'#002600');
          if (i%3) {
            for (const [radius,col] of [[10,'#001700'],[8,'#000800'],[3,'#006400']]) {
              g.beginPath(); g.arc(u+12,y+14,radius,0,2*Math.PI); g.fillStyle=col; g.fill();
            }
          } else for(let k=0;k<6;k++) rect(u+4,y+3+k*4,17,2,'#001a00');
        }
        if (r()<.5) {
          rect(x+7,y+32,9,41,'#340000');
          rect(x+3,y+32,9,40,'#006400');
        }
      }
    }),false);
  }

  function canopyMap() {
    return terrainMap(1024, 1780, 716, (x,y,n,r) => {
      const crown = n(x,y,256);
      const mass = n(x,y,8)+.75*n(x,y,32)+.53*n(x,y,64)+.43*crown;
      const trees = T.MathUtils.smoothstep(mass,-.35,.09);
      // Bright southwest faces and a darker northeast edge on each crown.
      const light = crown-n(x+1.6,y+1.2,256);
      const v = 228 + 21*mass + 12*r() + trees*(-79+52*crown+55*light);
      return [v-20*trees,v,v+13*trees];
    });
  }

  let currents;
  function estuary(material) {
    // The ripples move on an 80 m repeat. Broad colour variation has a
    // separate, fixed projection so the entire harbour doesn't slide.
    currents ??= shared(terrainMap(512, 4096, 118, (x,y,n) => {
      const tide = n(x,y,4)+.6*n(x,y,8)+.35*n(x,y,32)+.17*n(x,y,128);
      return [220+43*tide,224+28*tide,226+12*tide];
    }));
    material.onBeforeCompile = shader => {
      shader.uniforms.estuary = {value:currents};
      shader.vertexShader = 'varying vec2 estuaryUV;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', `#include <begin_vertex>
        estuaryUV = position.xy/4096.;`);
      // A second, rotated sample nine times larger hides the 4 km repeat
      // from whole-city altitude, where mipmaps have averaged the first.
      shader.fragmentShader = 'varying vec2 estuaryUV; uniform sampler2D estuary;\n' + shader.fragmentShader.replace(
        '#include <map_fragment>', `
        vec2 reach = mat2(.8,.6,-.6,.8)*estuaryUV*.113 + .37;
        diffuseColor.rgb *= mix(texture2D(estuary,estuaryUV).rgb,texture2D(estuary,reach).rgb,.62);`);
    };
  }

  // Citywide street colour layer. One pair of overlapping ribbons per
  // segment, with pavement below asphalt so crossings stay continuous.
  // Endpoints are delta-coded integer metres (tools/overview.py).
  function streetSurface(S, encoded, shade) {
    const tiles = new Map(), point = new T.Vector3();
    let cursor = 0, x = 0, z = 0;
    function read() {
      let value = 0, shift = 0, digit;
      do {
        digit = encoded.charCodeAt(cursor++)-63;
        value |= (digit&31)<<shift;
        shift += 5;
      } while (digit>=32);
      return (value>>>1)^-(value&1);
    }
    while (cursor<encoded.length) {
      const width = read(), count = read();
      for (let j=0; j<count; j++) {
        const a=x, b=z;
        x+=read(); z+=read();
        if (!j || (x===a && z===b) || window.K.districts?.paved((a+x)/20,(b+z)/20)) continue;   // districts.js: ground a district paves
        const walk = width>0 && width<=32;
        const key = 2*(Math.floor(a/8000)*16 + Math.floor(b/8000)) + Number(walk);
        if (!tiles.has(key)) tiles.set(key, {segments:[], bounds:new T.Box3(), walk});
        const {segments,bounds} = tiles.get(key);
        segments.push(a,b,x-a,z-b,width);
        bounds.expandByPoint(point.set(a,0,b));
        bounds.expandByPoint(point.set(x,0,z));
      }
    }
    const mat = new T.MeshLambertMaterial({vertexColors:true});
    mat.onBeforeCompile = shader => {
      shader.vertexShader = 'attribute vec4 street; attribute float section;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', `
        vec2 axis = normalize(street.zw);
        float lane = position.y;
        float w = section>32. ? section-32. : abs(section);
        float walk = section>0. && section<=32. ? clamp(.26*w,2.2,4.6) : 0.;
        float halfWidth = .5*w + (1.-lane)*walk;
        vec2 p = street.xy + position.x*street.zw + halfWidth*(
          axis*(position.x-.5)*1.4 + vec2(-axis.y,axis.x)*position.z);
        vec3 transformed = vec3(p.x,.41+.17*lane,p.y);
      `).replace('#include <color_vertex>', `#include <color_vertex>
        if (section<0.) vColor = vec3(.196,.176,.142);`);
    };
    shade?.apply(mat);
    const corners = [], normals = [], colors = [];
    for (const lane of [0,1]) {
      const col = C(lane ? '#404449' : '#898983');
      for (const [i,j] of [[0,1],[1,1],[1,-1],[0,-1]]) {
        corners.push(i,lane,j); normals.push(0,1,0);
        colors.push(col.r,col.g,col.b);
      }
    }
    for (const {segments,bounds,walk} of tiles.values()) {
      const g = new T.InstancedBufferGeometry();
      g.setIndex(walk ? [0,1,2,0,2,3,4,5,6,4,6,7] : [4,5,6,4,6,7]);
      g.setAttribute('position',new T.Float32BufferAttribute(corners,3));
      g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      const buffer = new T.InstancedInterleavedBuffer(new Float32Array(segments),5);
      g.setAttribute('street',new T.InterleavedBufferAttribute(buffer,4,0));
      g.setAttribute('section',new T.InterleavedBufferAttribute(buffer,1,4));
      g.instanceCount = buffer.count;
      g.boundingBox = bounds.expandByScalar(32);
      g.boundingSphere = bounds.getBoundingSphere(new T.Sphere());
      const mesh = new T.Mesh(g,mat);
      mesh.name = 'Street surfaces';
      S.add(mesh);
    }
  }

  // Depth fog alone misses map boundaries seen from high above or across a
  // corner of the frustum. Fade by horizontal map radius in output space,
  // matching the sky's horizon. Leave harbour landmarks and the overview alone.
  const ranges=new WeakMap();
  function edgeMist(mat,D) {
    // The shared city runs on to the fog: it has no edge to hide.
    if(!D?.r || D.shared)return mat;
    if(!ranges.has(D)){
      // The far band contains only towers. Infer its extent from the actual
      // data, since some residential neighbourhoods lack a skyline ring.
      let outer=D.r;
      for(const b of D.b||[])if(b[2]?.length)outer=Math.max(outer,Math.hypot(b[2][0],b[2][1])/10);
      const harbour=D.r>=900;
      const end=harbour ? outer : Math.max(D.r*1.18,Math.min(outer*.91,D.r*2.24));
      ranges.set(D,new T.Vector2(D.r*(harbour?1.32:.73),Math.max(end,D.r*(harbour?1.8:1))));
    }
    const range=ranges.get(D);
    const compile=mat.onBeforeCompile, key=mat.customProgramCacheKey();
    mat.onBeforeCompile=function(shader,renderer){
      compile.call(this,shader,renderer);
      shader.uniforms.nycRange={value:range};
      shader.vertexShader='varying vec2 vMapPoint;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>',`#include <begin_vertex>
        vMapPoint=(modelMatrix*vec4(transformed,1.)).xz;`);
      shader.fragmentShader='varying vec2 vMapPoint; uniform vec2 nycRange;\n'+shader.fragmentShader.replace(
        '#include <fog_fragment>',`#include <fog_fragment>
        #ifdef USE_FOG
          float mist=smoothstep(nycRange.x,nycRange.y,length(vMapPoint));
          gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,mist);
        #endif`);
    };
    Object.assign(mat.onBeforeCompile,{batchSafe:true,prev:compile});   // world-space only: K.batch may merge
    mat.customProgramCacheKey=()=>key+'-edgeMist';
    return mat;
  }

  function landSea(S, D, o) { const it = landSeaParts(S, D, o); while (!it.next().done); }
  // In steps, as realCityParts.
  function* landSeaParts(S, D, o = {}) {
    waterNormals(); yield;
    const wy = o.wy ?? -1.2, size = o.size || 8000;
    // Extend beyond the fully fogged range, preserving the ripple wavelength.
    const width = Math.max(size, (S.scene.fog?.far || 4000) * 6);
    const river=water(S, { col: o.water || '#172e39', y: wy, rep: (o.rep || 125) * width / size, w: width, d: width });
    river.name = 'Harbour';
    estuary(river.material);
    if (o.overview) {
      Object.assign(river.material, {roughness:.68, envMapIntensity:.3, clearcoat:0, specularIntensity:.5, depthWrite:false});
      river.material.normalScale.set(.43,.36);
      // The sea is the lowest surface and hundreds of km wide. Interpolated
      // depth across it is too coarse to sort against land 3 m above from
      // a low camera, so draw it first and let everything else cover it.
      river.renderOrder = -900;
    } else edgeMist(river.material,D);
    const shore = new Batch(), edge = [];
    const add = (list, mat, y, coast = false) => {
      if (!list?.length) return;
      const g = new T.ShapeGeometry(list.map(polyShape), 1);
      if(!o.overview)edgeMist(mat,D);
      else o.shade?.apply(mat);
      const m = new T.Mesh(g, mat);
      m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; S.add(m);
      if (!coast) return;
      for (const polygon of list) for (const flat of polygon) {
        const r = toPts(flat);
        r.forEach(([x,z], i) => {
          const [a,b] = r[(i+1) % r.length], len = Math.hypot(a-x, b-z);
          if (!len) return;
          if (o.overview) edge.push([x,y+.06,z,a,y+.06,b]);
          shore.quad([x,wy-.25,z], [a,wy-.25,b], [a,y,b], [x,y,z],
            [(z-b)/len,0,(a-x)/len], [[0,0],[1,0],[1,1],[0,1]]);
        });
      }
    };
    const lt = cv(256, 256, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 256); const R = rng(9); for (let i = 0; i < 6000; i++) { const v = R() < .5 ? 0 : 255; c.fillStyle = `rgba(${v},${v},${v},.06)`; c.fillRect(R() * 256, R() * 256, 2, 2); } });
    const t = tex(lt); t.repeat.set(.05, .05);
    yield;
    // A mottled ground plane in the spaces between footprints, with
    // courtyards and verges breaking up otherwise uniform grey blocks.
    const baseMap = o.overview ? terrainMap(512,1180,13,(x,y,n,r)=>{
      const patch = n(x,y,32) + .6*n(x,y,128);
      const green = T.MathUtils.smoothstep(patch,.12,.55);
      const v = 220 + 24*n(x,y,8) + 16*r() - green*23;
      return [v-green*30,v,v-green*32];
    }) : t;
    add(D.land, new T.MeshStandardMaterial({ color: o.land || '#3b3c3f', map: baseMap, roughness: o.rough ?? .93, metalness: o.metal || 0 }), 0, true);
    yield;
    if (shore.i.length) S.add(shore.mesh(edgeMist(new T.MeshLambertMaterial({ color: '#283941', side: T.DoubleSide }),o.overview?null:D), false));
    if (edge.length) lines(S, edge, '#152f3c', .45, false);
    const green = o.park || (S.key==='rockefeller' ? '#665f50' : '#46593a');
    if (!o.overview) {
      add(D.parks, std(green,.95,0,{map:grassSurface()}), o.py ?? .045);
      return;
    }
    yield;
    const trees = canopyMap(); yield;
    add(D.parks, std(green,.96,0,{map:trees}), o.py ?? .08);
    add(D.cemetery, std('#69775a',.97,0,{map:trees}), .12);
    yield;
    add(D.wood, std('#455d40',.98,0,{map:trees}), .16);
    add(D.meadow, std('#657553',.96,0,{map:grassSurface()}), .18);
    add(D.beaches, std('#a49a83',.98,0,{map:t}), .22);
    add(D.lakes, std('#263e41',.5,.08,{envMapIntensity:.28}), .29);
    yield;
    if (D.streets) streetSurface(S,D.streets,o.shade);
  }
  // lat/lon -> scene-local metres
  const ll = (D, lat, lon) => [(lon - D.c[1]) * Math.cos(D.c[0] * Math.PI / 180) * 111320, -(lat - D.c[0]) * 110574];
  // Manhattan street grid: avenues run 29 degrees east of true north
  const GRID = -0.506, UP = [Math.sin(.506), -Math.cos(.506)], EAST = [Math.cos(.506), Math.sin(.506)];
  const mg = (o, east, up) => [o[0] + EAST[0] * east + UP[0] * up, o[1] + EAST[1] * east + UP[1] * up];

  return { realCity, realCityParts, lotLook, streets, streetsParts, lod2, landSea, landSeaParts, overviewRoof, ll, mg, GRID, UP, EAST, pickStyle, extrude, polyShape, toPts, area,
    T, rng, cv, tex, C, OUT, shared, batch, facade, facadeMat, Batch, ctx, sky, lights, ground, city, box, cyl, std, emis, glow, cars, traffic, streetlights, trees, water, fire, precip, rain, haze, sign, panel, lines, spell, heli, silhouette, crowd, curve, streak, glowTex, dotTex, smokeTex, TW, TH };
})();
