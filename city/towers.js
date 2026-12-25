// 616 NYC | 200 Park Avenue. Load after landmarks.js (three.js r147).
(() => {
  'use strict';
  const { THREE: T, K, L } = window;
  const { sin, cos, PI, hypot } = Math, TAU = 2 * PI, sides = [-1, 1];
  const seq = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n, i));
  const lerp = (a, b, t) => a + (b - a) * t;
  const arc = (x, z, w, d, a, b, n) =>
    seq(n, t => [x + w * cos(lerp(a, b, t)), z + d * sin(lerp(a, b, t))]);
  const at = ([x, z], y) => [x, y, z];
  const circle = (x, z, r, n = 64) => arc(x, z, r, r, 0, -TAU, n).slice(0, -1);
  const scale = (p, k) => p.map(([x, z]) => [k*x, k*z]);
  const closed = p => p.concat([p[0]]);

  // A 16 x 16 sheet of offices. Keep the lighting mask independent of the
  // daylight tint so turning down the lights never turns off reflections.
  let offices;
  function windows() {
    if (offices) return offices;
    const rng = K.rng(200616);
    const paint = K.cv(1024, 1024, () => {}), lights = K.cv(1024, 1024, () => {});
    const c = paint.getContext('2d'), e = lights.getContext('2d');
    for (const g of [c,e]) {
      g.fillStyle = g === c ? '#243746' : '#000';
      g.fillRect(0,0,1024,1024);
    }
    for (let y = 0; y < 1024; y += 64) {
      const occupancy = .14 + rng() * .32;
      let on = false, warm = false;
      for (let x = 0; x < 1024; x += 64) {
        if (!x || rng() < .64) { on = rng() < occupancy; warm = rng() < .68; }
        const blind = rng() < .35 ? 5 + 38*rng() : 0;
        const gradient = c.createLinearGradient(0,y,0,y+62);
        gradient.addColorStop(0, '#a3b9ca');
        gradient.addColorStop(.32, '#63869b');
        gradient.addColorStop(1, '#43667b');
        c.fillStyle = gradient;
        c.fillRect(x+1,y+3,62,57);
        c.fillStyle = 'rgba(11,30,48,' + rng()*.38 + ')';
        c.fillRect(x+1,y+3,62,57);
        c.fillStyle = 'rgba(201,207,207,.28)';
        c.fillRect(x+1,y+3,62,blind);
        if (on) {
          e.globalAlpha = .35 + rng()*.54;
          e.fillStyle = warm ? '#ffcf8e' : '#cde8ff';
          e.fillRect(x+2,y+4+blind,60,53-blind);
          e.fillStyle = '#fff4ce';
          e.fillRect(x+7,y+6+blind,45,3);
          e.globalAlpha = .54;
          e.fillStyle = '#000';
          e.fillRect(x+5+rng()*32,y+29,10,31);
          e.globalAlpha = 1;
        }
        c.fillStyle = '#304657';
        c.fillRect(x+31,y+3,2,57);
        e.fillStyle = '#000';
        e.fillRect(x+31,y+3,2,57);
      }
    }
    return offices = { map: K.tex(paint), emissiveMap: K.tex(lights) };
  }

  // All components are built directly in tower coordinates. Each material
  // owns one indexed batch, including the bevels and the backs of signs.
  function workshop(group) {
    const batches = new Map();
    function batch(m) {
      if (!batches.has(m)) batches.set(m, new K.Batch());
      return batches.get(m);
    }
    const plain = [[0,0],[1,0],[1,1],[0,1]];
    const vec = p => new T.Vector3(...p);
    function quad(m,a,b,c,d,uv = plain) {
      const normal = vec(c).sub(vec(a)).cross(vec(d).sub(vec(b))).normalize();
      batch(m).quad(a,b,c,d,normal.toArray(),uv);
    }
    // A strip between two profiles. Clockwise in plan when viewed on paper
    // with +z down. u follows the perimeter.
    function wall(m, lo, hi, start = 0, end = lo.length - 1) {
      let u = 0;
      for (let i = start; i < end; ++i) {
        const a = lo[i], b = lo[i+1], c = hi[i+1], d = hi[i];
        const v = u + hypot(b[0]-a[0],b[2]-a[2])/48;
        quad(m,a,b,c,d,[[u,a[1]/64],[v,b[1]/64],[v,c[1]/64],[u,d[1]/64]]);
        u = v;
      }
    }
    function curtain(m,p,y,h) {
      wall(m,p.map(q => at(q,y)),p.map(q => at(q,y+h)));
    }
    function slab(m,p,y,h) {
      // Convex floor plates and trim, including the exposed soffit.
      curtain(m,closed(p),y,h);
      const b = batch(m);
      for (let i = 1; i < p.length-1; i++) {
        b.tri(at(p[0],y+h),at(p[i],y+h),at(p[i+1],y+h),[0,1,0]);
        b.tri(at(p[0],y),at(p[i+1],y),at(p[i],y),[0,-1,0]);
      }
    }
    function box(m,x,y,z,w,h,d,angle = 0) {
      const b = batch(m);
      b.box(x,z,w,d,y-h/2,h,angle);
      const a = cos(angle), s = sin(angle);
      const p = (i,j) => [x+i*w*a/2-j*d*s/2,y-h/2,z+i*w*s/2+j*d*a/2];
      b.quad(p(-1,-1),p(1,-1),p(1,1),p(-1,1),[0,-1,0],plain);
    }
    function beam(m,a,b,w,d = w) {
      const v = vec(b).sub(vec(a)).normalize();
      const u = new T.Vector3(0,0,1);
      if (Math.abs(v.z) > .98) u.set(0,1,0);
      const x = u.cross(v).normalize().multiplyScalar(w/2);
      const z = v.clone().cross(x).normalize().multiplyScalar(d/2);
      const corners = p => [[1,1],[-1,1],[-1,-1],[1,-1]].map(([i,j]) =>
        vec(p).addScaledVector(x,i).addScaledVector(z,j).toArray());
      const l = corners(a), r = corners(b);
      for (let i=0; i<4; i++) quad(m,l[i],l[(i+1)%4],r[(i+1)%4],r[i]);
      quad(m,...r);
      quad(m,...l.reverse());
    }
    function rail(m,p,w,d) {
      for (let i=1; i<p.length; i++) beam(m,p[i-1],p[i],w,d);
    }
    function relief(m,outline,z,depth,bevel = .08,holes = [],face = m,front = 0) {
      const path = p => p.map(([x,y]) => new T.Vector2(x,y));
      const shape = new T.Shape(path(outline));
      shape.holes = holes.map(p => new T.Path(path(p)));
      const geo = new T.ExtrudeGeometry(shape,{
        depth, bevelEnabled: !!bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2
      });
      const {position,normal} = geo.attributes;
      for (const part of geo.groups) {
        for (let i=part.start; i<part.start+part.count; i++) {
          const back = front && normal.getZ(i)*front < 0;
          const b = batch(part.materialIndex || back ? m : face);
          b.i.push(b.p.length/3);
          b.p.push(position.getX(i),position.getY(i),position.getZ(i)+z);
          b.n.push(normal.getX(i),normal.getY(i),normal.getZ(i));
          b.u.push(position.getX(i)/48,position.getY(i)/64);
        }
      }
      geo.dispose();
    }
    function finish() {
      batches.forEach((b,m) => {
        const mesh = b.mesh(m);
        mesh.name = m.name;
        group.add(mesh);
      });
    }
    return {batch,quad,wall,curtain,slab,box,beam,rail,relief,finish};
  }

  L.tower = function tower(S, x, z, {ry=0, variant, sign, logo, lit=1, reactor=true} = {}) {
    variant = variant || (logo ? 'avengers' : 'stark2012');
    const avengers = variant === 'avengers', rebrand = variant === 'newavengers';
    const watch = variant === 'watchtower' || rebrand, stark = !watch && !avengers;
    const g = new T.Group();
    g.name = '200 Park Avenue / ' + variant;
    g.position.set(x,0,z);
    g.rotation.y = ry;
    const {batch,quad,wall,curtain,slab,box,beam,rail,relief,finish} = workshop(g);
    const named = (name, mat) => Object.assign(mat,{name});
    const metal = (name,col,r=.32,k=.58) => named(name,K.std(col,r,k));
    const lamps = [];
    function light(name,color,base,gain) {
      const m = named(name,K.std(color,.26,.25,{emissive:color}));
      lamps.push([m,base,gain]);
      return m;
    }
    function glass(name, color, k, power, pattern=true, daylight=0) {
      const m = named(name,new T.MeshPhysicalMaterial({
        color, metalness:k, roughness:.145, clearcoat:.3, clearcoatRoughness:.11,
        ...(pattern ? windows() : {}), emissive:0xffffff, envMapIntensity:watch ? .74 : 1
      }));
      lamps.push([m,daylight,power]);
      return m;
    }
    const stone = watch ? metal('Graphite piers','#404d57',.38,.55) : metal('Precast piers','#b7b3a9',.74,.1);
    const trim = metal('Satin aluminium',watch ? '#c0ccce' : '#c1c9cc');
    const girder = metal('Spandrels','#495664',.44,.46);
    const black = metal('Recesses','#17232d',.52,.38);
    const paving = metal('Granite','#696e72',.81,.08);
    const edge = metal('Spine',stark ? '#b99775' : watch ? '#a3b1b7' : '#a8b2bc',.25,.64);
    const brass = metal('Brass','#c59659');
    const office = glass('Office bays',watch ? '#596772' : '#bfc6cc',.31,watch ? .3 : .92);
    const skin = glass('Curtain wall',watch ? '#52616c' : stark ? '#8597a4' : '#b3d4e3',.5,watch ? .22 : .4);
    const tint = glass('Canopy glazing',watch ? '#142531' : '#2e5268',.47,0,false);
    const warm = light('Cove lights','#ffd49a',.06,1.3);
    const ice = light('Deck lights','#a1e8ff',.18,1.45);
    const slot = watch && glass('Amber atrium','#df9a4e',.36,.44,true,.31);
    if (watch) {
      slot.emissive.set('#ff9429');
      slot.envMapIntensity=.42;
      // Continuous warm light behind the mullions, with brighter ceilings.
      slot.emissiveMap=K.tex(K.cv(256,256,c=>{
        c.fillStyle='#b59c84';
        c.fillRect(0,0,256,256);
        for (let j=0;j<16;j++) {
          c.fillStyle='#fff5dc';
          c.fillRect(0,j*16,256,3);
          c.fillStyle='#46362a';
          c.fillRect(j*16,0,1.5,256);
        }
      }));
    }
    const beacon = light('Obstruction lights','#ff5234',.95,1.6);
    g.userData.setLit = value => {
      for (const [m,base,gain] of lamps) m.emissiveIntensity = base + gain*value;
    };

    function hvac(x,y,z,n) {
      box(girder,x,y+.85,z,4,1.7,n*3.5+.5);
      for (let j=0;j<n;j++) {
        const f = z+(j-(n-1)*.5)*3.5;
        slab(trim,circle(x,f,1.52,20),y+1.7,.18);
        slab(black,circle(x,f,1.35,20),y+1.88,.05);
        for (let i=-3;i<=3;i++) box(girder,x+i*.34,y+1.97,f,.09,.09,2*Math.sqrt(1.8-(i*.34)**2));
      }
    }
    function parapet(p,y) {
      rail(trim,p.map(q=>at(q,y+1.1)),.09);
      for (const q of p) beam(girder,at(q,y),at(q,y+1.1),.1);
    }

    // The avenue passes through the podium. The viaduct's road level
    // matches the one at Grand Central, 9.45 m above the street.
    function parkAvenue() {
      box(girder,0,8.55,0,22,1.5,63);
      box(paving,0,9.375,0,22,.15,63);
      for (let j=-28;j<=28;j+=7) box(brass,0,9.47,j,.18,.04,3.5);
      for (const s of sides) {
        box(office,30*s,8.5,0,36,17,54);
        box(stone,11.8*s,8.5,0,1.2,17,61);
        box(trim,10.6*s,9.95,0,.55,1,63);
        box(warm,10.9*s,15.4,0,.25,.22,60);
        for (const f of sides) {
          for (let j=0;j<8;j++) box(stone,s*(13+5.1*j),8.5,f*28,1.2,17,2.5);
          box(girder,s*31,6.2,f*29,38,.7,5);
          box(warm,s*31,5.81,f*31,37,.12,.3);
          for (let j=0;j<7;j++) {
            box(trim,s*(15.5+5.1*j),2.6,f*27.1,.14,5.2,.2);
            box(warm,s*(15.5+5.1*j),5.1,f*27.2,3.5,.14,.22);
          }
        }
      }
      const oct = (w,d,a,b) => [[-a,d],[a,d],[w,b],[w,-b],[a,-d],[-a,-d],[-w,-b],[-w,b]];
      function grid(p,y,floors,spacing) {
        const h = floors*4;
        curtain(office,closed(p),y,h);
        for (let i=0;i<p.length;i++) {
          const [ax,az]=p[i], [bx,bz]=p[(i+1)%p.length];
          const angle = Math.atan2(bz-az,bx-ax);
          const n = Math.round(hypot(bx-ax,bz-az)/spacing);
          for (let j=0;j<n;j++)
            box(stone,lerp(ax,bx,j/n),y+h/2,lerp(az,bz,j/n),j%5 ? .42 : .84,h,1.1,angle);
        }
        for (let i=0;i<=floors;i++) slab(stone,scale(p,1.009),y+i*4-.31,.62);
      }
      const base = oct(51,30,46,26), slabPlan = oct(44,23,24,11);
      slab(stone,scale(base,1.02),16,1.9);
      grid(base,18,4,2.65);
      slab(paving,scale(base,1.02),34.32,.65);
      slab(black,slabPlan,34.97,3.03);
      grid(slabPlan,38,9,2.45);
      slab(girder,slabPlan,74.32,3.68);
      for (let j=0;j<6;j++) slab(trim,scale(slabPlan,1.012),74.6+j*.55,.14);
      slab(paving,scale(slabPlan,1.024),78,1);
      for (const s of sides) {
        // The west plant bay becomes the foot of the glass blade.
        if (watch && s<0) continue;
        hvac(s*47,35,0,5);
        hvac(s*38,79,0,4);
        for (let j=0;j<3;j++) box(girder,s*(41+j*.5),35.35,0,.28,.6,34);
      }
    }

    // A rounded back and a raking window wall. The side wings
    // peel away from the office grid into the underside of the flight deck.
    const rear = (w,d) => arc(-15,0,w,d,-PI/2,-3*PI/2,32);
    const joint = 181, tipX = stark ? 44 : 41;
    const lowerWing = y => -14.97+55.97*(1-Math.sqrt(Math.max(0,1-((y-79)/125)**4)));
    function wing(y) {
      if (!stark || y<=joint) return lowerWing(y);
      // A deeper haunch carries the sign across the 2012 deck edge.
      const t=(y-joint)/(204-joint);
      return lerp(lowerWing(joint),tipX,.34*t+.54*t*t+.12*(1-Math.sqrt(1-t*t)));
    }
    function wingHeight(x) {
      if (!stark || x<=lowerWing(joint)) return 79+125*Math.pow(1-(1-(x+14.97)/55.97)**2,.25);
      let lo=joint, hi=204;
      for (let i=0;i<16;i++) {
        const y=(lo+hi)/2;
        if (wing(y)<x) lo=y;
        else hi=y;
      }
      return hi;
    }
    // The wider steel shoulders of the conversion flank the amber slot.
    const toe=watch ? 30 : 26, slope=.26+(toe-26)/(joint-79);
    const rake = y => toe-(y-79)*slope;
    function shaft() {
      const back = rear(15,18);
      curtain(watch ? edge : skin,back,79,125);
      const bow = seq(24,t => [4+2.8*sin(t*PI),10*cos(t*PI)]);
      const face = y => [[rake(y),y,15.8],...bow.map(([x,z]) => [rake(y)+x,y,z]),[rake(y),y,-15.8]];
      wall(edge,face(79),face(joint),0,1);
      wall(stark ? tint : skin,face(79),face(joint),1,25);
      wall(edge,face(79),face(joint),25,26);
      for (let i=1;i<=25;i+=4) beam(i===1||i===25 ? trim : girder,face(79)[i],face(joint)[i],.32);
      for (let y=80;y<joint;y+=4) rail(stark ? edge : girder,face(y).slice(1,-1),stark ? .32 : .16);
      // Behind the arch the taper terminates in a dark vaulted soffit.
      const arch = seq(28,t=>joint+(204-joint)*(2*t-t*t));
      const ys = [...seq(26,t=>lerp(79,joint,t)),...arch.slice(1)];
      const progress = y => (wing(y)-wing(joint))/(tipX-wing(joint));
      const vault = y => face(joint).map(([x,,z])=>[lerp(x,tipX+.12,progress(y)),y,z]);
      for (const j of [1,7,19,25])
        rail(j===1||j===25 ? edge : girder,arch.map(y=>vault(y)[j]),.82,1.1);
      for (let i=1;i<ys.length;i++) {
        const y=ys[i-1], h=ys[i];
        if (y>=joint) {
          wall(black,vault(y),vault(h));
          if (i%3===0) rail(girder,vault(h),.24);
        }
        for (const s of sides) {
          const strip = (m,p,q) => {
            const row = Y => (s>0 ? [p(Y),q(Y)] : [q(Y),p(Y)]).map(([x,z])=>[x,Y,s*z]);
            const u = t => [t[0]/48,t[1]/64];
            const [a,b]=row(y), [d,c]=row(h);
            quad(m,a,b,c,d,[u(a),u(b),u(c),u(d)]);
          };
          const tip = Y => [wing(Y),18];
          strip(watch ? edge : skin,()=>[-15,18],tip);
          strip(edge,tip,Y=>[wing(Y),15.8]);
          if (y<joint) strip(watch ? (y<119 ? skin : slot) : office,Y=>[wing(Y),15.8],Y=>[rake(Y),15.8]);
          else strip(girder,Y=>[wing(Y),15.8],Y=>[lerp(rake(joint),tipX+.12,progress(Y)),15.8]);
        }
      }
      for (const s of sides) {
        rail(edge,ys.map(y=>[wing(y),y,s*17.95]),1.42,1.2);
        rail(trim,ys.map(y=>[wing(y)-.48,y,s*18.55]),.24,.22);
        beam(edge,[toe,79,s*15.8],[rake(joint),joint,s*15.8],watch ? 4.1 : 2.55,1.6);
        beam(trim,[toe-1.3,79,s*16.48],[rake(joint)-1.3,joint,s*16.48],.32);
        for (let i=-14;i<toe;i+=2.5) {
          const end = Math.min(joint,79+(toe-i)/slope,wingHeight(i));
          box(watch ? black : stone,i,(79+end)/2,s*15.95,watch ? .21 : .38,end-79,.55);
        }
        if (watch) continue;
        for (let i=-14;i<tipX-1;i+=stark ? 3.85 : 4) {
          const y = wingHeight(i);
          box(stark ? edge : girder,i,(y+204)/2,s*18.12,stark ? 2.5 : .13,204-y,stark ? .98 : .28);
        }
      }
      if (!watch) for (let i=0;i<32;i+=2) {
        const [x,z]=back[i];
        box(stark ? edge : girder,x,141.5,z,stark ? 2.08 : .18,125,stark ? .98 : .25,-i*PI/32);
      }
      for (let y=80;y<204;y+=4) {
        const w=wing(y);
        const path=[[w,-18],...back,[w,18]];
        if (!watch) rail(stark ? girder : trim,path.map(q=>at(q,y)),stark ? .14 : .22);
        else if (y%12===0 && y<180) rail(girder,path.map(q=>at(q,y)),.075);
        if (y<joint) for (const s of sides)
          beam(watch ? girder : stone,[w,y,s*15.87],[rake(y),y,s*15.87],.46,.41);
      }
      if (!watch) return;
      // Recessed black band and horizontal metal blades below the deck.
      const collar = (y,k) => [[wing(y)-.35,-18-k],...rear(15+k,18+k),[wing(y)-.35,18+k]].map(q=>at(q,y));
      for (let i=0;i<18;i++) {
        const y=181.5+i*1.2;
        wall(black,collar(y,.12),collar(y+1.2,.12));
        rail(trim,collar(y,.43),.29,.46);
      }
      for (const s of sides) for (const x of [-14,-5,4,13,22]) {
        const bottom=Math.max(181.5,wingHeight(x+.6));
        box(edge,x,(bottom+203.35)/2,s*18.25,.32,203.35-bottom,.48);
      }
    }

    function flightDeck() {
      const nose = stark ? 40 : 43;
      const plate = (r,d) => [...rear(r,d),...arc(nose,0,d,d,PI/2,-PI/2,40)];
      slab(girder,plate(15.4,18.5),203.35,.7);
      slab(trim,plate(16,19),204.05,.57);
      slab(black,plate(15.8,18.8),204.62,.38);
      slab(stark ? paving : girder,plate(15.45,18.45),205,.1);
      const path = arc(nose,0,18.6,18.6,PI/2,-PI/2,48);
      rail(watch ? warm : ice,path.map(p=>at(p,204.8)),.16);
      for (let i=0;i<=48;i+=2) {
        const [x,z]=path[i];
        box(i%12 ? ice : beacon,x,205.19,z,.39,.16,.39);
      }
      for (const s of sides) {
        beam(edge,[32,203.1,s*10],[nose+12,203.4,s*10],.97,1.1);
        for (let i=0;i<7;i++) box(black,30+i*2.5,203.14,s*8,.58,.44,15.8);
        parapet(seq(13,t=>[-15+48*t,s*18.32]),205.1);
      }
      if (watch) {
        // Clear helicopter apron, with flush landing lights and steps
        // up to the recessed doors under the bridge.
        slab(paving,circle(44,0,15.6),205.1,.08);
        rail(trim,closed(circle(44,0,13.9)).map(p=>at(p,205.19)),.14);
        for (let i=0;i<20;i++) {
          const a=i*TAU/20;
          box(warm,44+14.8*cos(a),205.2,14.8*sin(a),.23,.1,.56,a);
        }
        for (let i=0;i<6;i++)
          box(girder,28-i*.85,205.2+i*.18,0,.9,.2+i*.36,15);
        for (const s of sides) {
          beam(trim,[28,206,s*7.5],[23.5,207.8,s*7.5],.14);
          for (let j=0;j<3;j++) box(edge,24+j*2,206.4-j*.55,s*7.5,.12,1.42,.12);
        }
        return;
      }
      const cx = stark ? 41.5 : 45, r = stark ? 15.2 : 14;
      slab(black,circle(cx,0,r),205.1,.14);
      slab(girder,circle(cx,0,r-1),205.24,.06);
      const rings = stark ? [[.48,.18,trim],[3.35,.67,trim],[8.6,.98,brass]] :
        [[.48,.18,trim],[1.4,.28,trim],[3.25,.12,brass]];
      for (const [delta,w,m] of rings)
        rail(m,closed(circle(cx,0,r-delta,80)).map(p=>at(p,205.34)),w,.08);
      for (let i=0;i<32;i++) {
        const a=i*TAU/32;
        box(i%4 ? trim : ice,cx+(r-2.3)*cos(a),205.35,(r-2.3)*sin(a),i%4 ? .45 : 1.25,.09,.19,a);
      }
      if (stark) {
        // Interrupted outer guard and the three spokes of the landing target.
        parapet(arc(40,0,18.1,18.1,1.14,-1.14,28),205.1);
        for (const a of [-.56,2.54,3.47])
          box(brass,cx+9.1*cos(a),205.37,9.1*sin(a),4.95,.09,.94,a);
        if (sign==='STARK') {
          const mark = letters[0][1].map(([x,y])=>new T.Vector2(x*.54,y*.54));
          const outline = mark.map(v=>[cx+v.x,205.4,-v.y]);
          for (const [a,b,c] of T.ShapeUtils.triangulateShape(mark,[]))
            batch(trim).tri(outline[a],outline[b],outline[c],[0,1,0]);
        }
        // The gantry runs flush with the apron and stops at the white circle.
        box(black,20.5,205.22,0,18,.24,6.8);
        for (let j=0;j<20;j++) box(trim,12+j*.9,205.37,0,.81,.09,2.45);
        for (const s of sides) {
          for (const dz of [1.5,3.1]) box(edge,20.5,205.41,s*dz,18,.27,.21);
          box(ice,20.5,205.45,s*1.78,17.5,.1,.12);
          for (let j=0;j<6;j++) {
            const x=14+j*2.65;
            box(girder,x,205.65,s*2.55,1.8,.55,.82);
            beam(brass,[x,205.8,s*2.55],[x+.8,206.42,s*2],.31);
            box(trim,x+.9,206.42,s*1.8,.62,.28,.55);
          }
        }
      } else {
        for (const s of sides) {
          box(black,17,205.15,s*7,34,.1,1.1);
          box(trim,17,205.22,s*7,34,.05,.24);
          for (let j=0;j<10;j++) {
            box(ice,4+j*3,205.19,s*9,1.8,.14,.18);
            box(brass,4+j*3,205.2,s*6.2,1.2,.16,.35,.68*s);
          }
        }
        for (let j=0;j<14;j++) box(trim,3+j*3,205.35,0,1.5,.12,.19);
      }
    }

    // 2012 deck fascia, traced in elevation. The T has a separate stem.
    // The slant is in the outlines, including the long left leg of the A.
    // Entries are [centre offset, outline, optional counter].
    const letters = [
      [-20.1, [[4.45,4],[-.35,4],[-1.5,3.84],[-2.37,3.36],[-2.94,2.59],
        [-3.15,1.74],[-3.02,.87],[-2.55,.14],[-.37,-1.76],[-.33,-2.04],
        [-.58,-2.28],[-4.02,-2.28],[-4.55,-4],[.42,-4],[1.5,-3.81],
        [2.35,-3.33],[2.91,-2.58],[3.13,-1.71],[2.99,-.9],[2.56,-.24],
        [.41,1.65],[.32,1.94],[.6,2.23],[3.92,2.23]]],
      [-10.2, [[-3.85,4],[4.71,4],[4.13,2.2],[-4.43,2.2]]],
      [-10.2, [[-.84,1.38],[1.98,1.38],[.31,-4],[-2.51,-4]]],
      [0, [[-6.87,-6.92],[.3,4],[3.25,4],[4.61,-4],[1.88,-4],[1.69,-2.82],
        [-1.96,-2.82],[-4.46,-6.92]], [[-.96,-1.12],[1.18,2.42],[1.55,-1.12]]],
      [10.45, [[-4.53,-4],[-2.12,4],[1.22,4],[2.55,3.82],[3.48,3.28],
        [4.03,2.5],[4.18,1.47],[3.98,.55],[3.43,-.26],[2.48,-.84],
        [4.21,-4],[1.09,-4],[-.86,-.19],[.41,-.19],[1.21,.23],[1.65,1.03],
        [1.54,1.83],[.87,2.27],[.02,2.27],[-1.86,-4]]],
      [20.7, [[-4.86,-4],[-2.4,4],[.36,4],[-.51,1.15],[2.83,4],[6.15,4],
        [.87,-.34],[3.98,-4],[.62,-4],[-1.36,-1.65],[-2.09,-4]]]
    ];
    function lettering() {
      if (sign !== 'A' && sign !== 'STARK') return;
      const white = light('STARK faces','#fff4dc',.46,1.9);
      for (const s of sides) {
        // Rotate the word as a whole on the far side, so both elevations
        // read left to right. Damage removes pieces without moving the A.
        for (const [offset,outline,hole] of letters) {
          if (sign==='A' && offset!==0) continue;
          const site = path => path.map(([x,y])=>[8+s*(offset+x)*.97,202.05+y]);
          relief(black,site(outline),s>0 ? 19.55 : -21.1,1.55,.085,hole ? [site(hole)] : [],white,s);
        }
        for (const u of [-20.1,-10.2,0,10.45,20.7]) {
          const x=8+s*u*.97;
          box(girder,x,204.05,s*19,5.5,.43,1.76);
          if (sign==='STARK' || u===0) {
            beam(black,[x,204,s*18.8],[x-.8*s,199.1,s*19.62],.54,.57);
            box(black,x-.8*s,199.1,s*19.62,4.3,.37,.39);
          }
        }
      }
    }
    function emblem() {
      const blue = light('Avengers enamel','#168dc1',.4,1.75);
      const white = light('Halo','#e1f3ff',.28,1.52);
      for (const s of sides) {
        const place = p => p.map(([x,y])=>[-1.2+s*x,219+y]);
        const ring = (r,a,b) => arc(0,0,r,r,a,b,88);
        const band = [...ring(11.8,-PI*.65,PI*1.22),...ring(10.26,PI*1.22,-PI*.65)];
        relief(girder,place(band),s>0 ? 18.2 : -20.05,1.85,.16,[],white);
        // Offset legs and a pointed crossbar breaking out of the ring.
        const A = [[-12,-13.1],[1.6,13.5],[5.25,13.5],[5.25,.9],[2.03,3.76],[2.03,6.78],[-2.33,-2.05],[2.1,-2.05],[2.1,.7],[7.88,-3.42],[2.1,-7.57],[2.1,-5.22],[-3.97,-5.22],[-8.03,-13.1]];
        relief(trim,place(A),s>0 ? 20.18 : -21.69,1.51,.24,[],blue);
        relief(trim,place([[2,-8.45],[5.25,-6.08],[5.25,-9.63],[2,-9.63]]),s>0 ? 20.18 : -21.69,1.51,.13,[],blue);
        for (const y of [208,230]) box(black,-1.2,y,s*18.04,3,.84,2.2);
      }
    }

    // Screen the plant on the back of the stepped spine. The bronze blades
    // turn into paired silver blades on the rebuilt tower.
    function serviceWall(x,base,top,width) {
      const h=top-base, y=(base+top)/2;
      box(black,x-.38,y,0,.26,h,width);
      for (let j=-5;j<=5;j++) {
        const z=j*width/11;
        box(stark ? edge : trim,x-.68,y,z,.58,h,.4);
        if (!stark) box(girder,x-.56,y,z+.49,.33,h,.25);
      }
      for (let j=0;j<4;j++) {
        const level=base+j*h/4;
        box(girder,x-.54,level,0,.31,.33,width);
        for (const s of sides) box(warm,x-.57,level+1,s*width*.34,.1,.14,width*.19);
      }
    }

    function starkCrown() {
      const lounge = [...rear(12.5,14.5),...arc(-1,0,14,14.5,PI/2,-PI/2,28)];
      const glazing = tint.clone();
      glazing.name = 'Penthouse glass';
      glazing.emissive.set('#ffb967');
      lamps.push([glazing,0,.24]);
      curtain(glazing,closed(lounge),205.1,9.74);
      for (let i=0;i<lounge.length;i+=2) {
        const [x,z]=lounge[i];
        box(trim,x,210,z,.24,9.8,.24);
      }
      slab(warm,scale(lounge,1.01),205.2,.25);
      slab(edge,scale(lounge,1.008),212,.22);
      for (const [y,h,m,r] of [[214.7,.54,black,20],[215.24,.35,trim,20.4],[215.59,.38,girder,20]])
        slab(m,[...rear(13,15.6),...arc(-1,0,r,15.6,PI/2,-PI/2,32)],y,h);
      parapet(arc(-1,0,19.65,15.35,PI/2,-PI/2,30),215.97);
      rail(trim,arc(-1,0,14.2,14.7,PI/2,-PI/2,30).map(p=>at(p,209.5)),.26);
      // Bar running along the curved glass with a lit kick and stools.
      const bar = arc(-1,0,15.6,16.3,1.04,.26,14);
      rail(black,bar.map(p=>at(p,205.7)),1.08,1.04);
      rail(warm,bar.map(p=>at(p,206.1)),.14,1.15);
      rail(brass,bar.map(p=>at(p,206.28)),.21,1.25);
      for (const [x,z] of arc(-1,0,17.3,17.8,1,.28,6)) {
        box(trim,x,205.49,z,.18,.78,.18);
        slab(black,circle(x,z,.4,12),205.88,.16);
      }
      // The back blade rises unbroken from the apron. A broader bronze
      // housing stops short of the terrace, shading the upper lounge.
      relief(black,[[-29,205.1],[-26.6,267.6],[-20,267.6],[-17,205.1]],-8.5,17,.19);
      relief(tint,[[-21,216],[-21,266],[-7,266],[5,216]],-10.6,21.2,.22);
      relief(edge,[[-25.8,229],[-25.8,267.4],[-6.7,267.4],[2.5,229]],-12.2,24.4,.31);
      for (const s of sides) {
        // Fine grooves read as one dark, inclined panel at street scale.
        relief(girder,[[-25.6,229.1],[-25.6,267.2],[-16.8,267.2],[-9,229.1]],
          s>0 ? 12.55 : -12.83,.28,.06);
        for (let i=0;i<12;i++) {
          const x=-25.35+i*.73;
          beam(black,[x+i*.68,229.3,s*12.9],[x,267.1,s*12.9],.24,.17);
        }
        beam(trim,[-9,229,s*12.98],[-16.8,267.3,s*12.98],.3);
        beam(edge,[-25.35,205.2,s*9.1],[-24.2,267.3,s*9.1],1.84,1.62);
        for (let j=0;j<4;j++)
          box(edge,-14,217.4+j*3.3,s*10.77,14,.26,.37);
      }
      for (let i=-4;i<=4;i++)
        beam(i%2 ? girder : edge,[-29.12,205.2,i*1.94],[-26.72,267.5,i*1.94],.68,1.08);

      // Overlapping barrel windows, with a setback at the top of the
      // larger window and a dark band below its bottom transom.
      function barrel(y0,y1,x0,x1,r,bulge,bays) {
        const arch = y => seq(24,t=>[lerp(x0,x1,(y-y0)/(y1-y0))+bulge*sin(PI*t),y,r*cos(PI*t)]);
        const lo=arch(y0), hi=arch(y1);
        wall(tint,lo,hi);
        for (let j=0;j<=bays;j++) {
          const rim=arch(lerp(y0,y1,j/bays));
          rail(j===0 || j===bays ? edge : trim,rim,j===0 || j===bays ? .54 : .26);
        }
        for (let j=4;j<24;j+=4) beam(girder,lo[j],hi[j],.14);
        for (const s of sides) {
          const cheek=[[x0-5.6,y0],[x1-5.6,y1],[x1+.58,y1],[x0+.58,y0]];
          relief(edge,cheek,s>0 ? r-.17 : -r-1.84,2.01,.16);
          beam(trim,[x0+.62,y0,s*r],[x1+.62,y1,s*r],.17);
        }
        slab(girder,hi.map(([x,,z])=>[x,z]),y1-.12,.12);
        slab(black,lo.map(([x,,z])=>[x,z]),y0,.12);
      }
      barrel(218,256,9.85,.2,10.8,4.9,6);
      barrel(256,266,-2.1,-4.2,8.55,3.4,4);
      slab(black,[[-26,11.8],...arc(-7,0,10.35,11.8,PI/2,-PI/2,28),[-26,-11.8]],266.2,1.28);
      for (const s of sides) {
        box(girder,-18,267.7,s*6.4,10,.55,4.6);
        for (let j=0;j<13;j++) box(trim,-22.5+j*.75,268,s*6.4,.28,.15,4.25);
      }
      if (reactor) {
        // Recess the small cap between the roof shoulders.
        const core=light('Arc reactor','#82e4ff',3.6,.85);
        for (const [r,y,h,m] of [[5.25,267.48,.46,black],[4.91,267.94,.26,trim],
          [4.55,268.2,.24,core],[4.21,268.44,.29,girder],[3.62,268.73,.2,core],
          [3.14,268.93,.32,black],[2.65,269.25,.75,core]])
          slab(m,circle(-2,0,r),y,h);
        for (let j=0;j<24;j++) {
          const a=j*TAU/24;
          box(edge,-2+4.05*cos(a),268.92,4.05*sin(a),1.1,.42,.36,a);
        }
        const halo = new T.Sprite(new T.SpriteMaterial({map:K.glowTex,color:'#74d9ff',opacity:.72,
          blending:T.AdditiveBlending,depthWrite:false}));
        halo.position.set(-2,270,0);
        halo.scale.set(16,16,1);
        g.add(halo);
      }
      lettering();
    }

    function headquarters() {
      // The bridge projects over a clear-span hangar. Its long side walls
      // flare out toward the top, leaving the approach from +x open.
      const base = [...rear(14,17),[-4,17],[-4,-17]];
      curtain(skin,closed(base),205.1,11.9);
      for (let j=0;j<=32;j+=2) {
        const [x,z]=base[j];
        box(girder,x,211,z,.33,11.8,.33);
      }
      for (const y of [208,211,214])
        rail(trim,rear(14.08,17.08).map(q=>at(q,y)),.19);
      for (const s of sides) {
        box(black,10,210.95,s*14,29,11.7,1);
        relief(girder,[[-6,205.15],[19,205.15],[26,217],[-6,217]],s>0 ? 14.2 : -16.8,2.6,.12);
        for (let j=0;j<5;j++) {
          const y=206.2+2.25*j;
          box(black,7+j*.6,y,s*16.9,23+j*1.2,1.65,.2);
          box(trim,7+j*.6,y-.64,s*17.2,23+j*1.2,.18,.52);
        }
        for (let j=0;j<6;j++) {
          box(girder,-2+j*4.55,210.8,s*13.3,.38,11.4,.56);
          box(warm,-2+j*4.55,212.6,s*12.99,.23,4,.22);
        }
        beam(trim,[18.6,205.4,s*17],[25.4,216.9,s*17],1.5,.6);
        beam(edge,[9,205.4,s*17],[4,216.9,s*17],1,.6);
      }
      box(black,11,216.43,0,31,1.13,29);
      for (let i=0;i<6;i++) {
        box(girder,-1+i*4.7,215.58,0,1,.61,27);
        box(ice,-1+i*4.7,215.25,0,.34,.09,19);
      }
      if (watch) {
        box(tint,22.85,210.44,0,.24,10.6,27);
        for (let i=-4;i<=4;i++) box(edge,23,210.5,i*3.1,.46,10.8,.35);
        for (let i=0;i<4;i++) box(trim,23.32,206.3+i*2.5,0,.66,.28,27);
      } else {
        box(black,-3.4,210.5,0,1,11,26);
        for (let i=-5;i<=5;i++) {
          box(girder,-2.75,210.4,i*2.3,.42,10.55,.35);
          box(ice,-2.5,213.3,i*2.3,.15,1.82,.17);
        }
      }
      const plan = (x,d,r) => [...rear(r,d),[x-3,d],[x,d-3],[x,3-d],[x-3,-d]];
      slab(edge,plan(29,18,14.3),216.75,1.07);
      slab(trim,plan(29.3,18.2,14.5),217.82,.35);
      const lower = closed(plan(28.8,17.55,14.1)), upper = closed(plan(34,18,14.4));
      const bridge = watch ? glass('Command level','#476479',.5,.46) : skin;
      wall(bridge,lower.map(q=>at(q,218.17)),upper.map(q=>at(q,232)));
      for (let i=0;i<lower.length-1;i++) {
        const [x,z]=lower[i], [u,v]=lower[i+1];
        const count=Math.ceil(hypot(u-x,v-z)/3);
        for (let j=0;j<count;j++) {
          const p=(r,y)=>at(r[i].map((a,k)=>lerp(a,r[i+1][k],j/count)),y);
          beam(i>=32 && !j ? trim : girder,p(lower,218),p(upper,232),i>=32 && !j ? .82 : .22);
        }
      }
      for (const s of sides) {
        for (const x of [7,20]) beam(edge,[x,218,s*18],[x+5.2,232,s*18.35],1.34,.9);
        if (watch) {
          relief(edge,[[-15,218.15],[2.4,218.15],[-4,232.15],[-15,232.15]],s>0 ? 17.96 : -18.64,.68,.07);
          beam(trim,[7,218,s*18.25],[.5,232,s*18.5],1.34,.92);
          beam(trim,[2.4,218,s*18.3],[-4,232,s*18.55],1.32,.91);
          beam(warm,[25.9,231.6,s*18.5],[30.8,231.6,s*18.5],.35);
        }
        for (let i=0;i<4;i++) box(trim,12+i*4,216.51,s*15,2.8,.44,.82);
      }
      if (!watch) for (let j=1;j<4;j++) {
        const y=218+j*3.5;
        rail(girder,closed(plan(28.8+1.3*j,17.7+.115*j,14.29)).map(q=>at(q,y)),.26);
      }
      slab(black,plan(34.3,18.3,14.8),232,.74);
      slab(trim,plan(35,18.7,15),232.74,1.52);
      slab(trim,plan(35.2,18.83,15.1),234.26,.44);
      slab(girder,plan(34.5,18.35,14.85),234.7,.54);
      if (watch) {
        watchRoof();
        if (rebrand) newInsignia();
        return;
      }
      // Glazed roof lights with a raised perimeter curb.
      for (let i=0;i<3;i++) {
        const x=15+i*6;
        box(edge,x,235.52,0,5.95,.6,25);
        box(tint,x,235.87,0,5.6,.14,24.4);
        for (let j=-3;j<=3;j++) box(trim,x,235.98,j*3,5.68,.09,.13);
      }
      for (const s of sides) hvac(30.5,235.24,s*8,3);
      sweepRoof();
      if (avengers) emblem();
    }

    function sweepRoof() {
      // Twin rails sweep up into the high, offset back of the crown.
      const height = 268;
      const sweep = seq(28,t=>[10-19*sin(t*PI/2),235.24+(height-235.24)*(1-cos(t*PI/2))]);
      const cheek = [[-28,235.24],...sweep,[-22,height],[-22,height-9],[-28,height-11]];
      relief(edge,cheek,-15.6,31.2,.36);
      for (const s of sides) {
        relief(skin,[[-27,235.55],...sweep.map(([x,y])=>[x-1.2,y+.31]),[-21.3,height+.31],[-21.3,height-9.3],[-27,height-11.3]],s>0 ? 16 : -16.25,.25,0);
        rail(trim,sweep.map(([x,y])=>[x,y,s*16.12]),.82,.57);
        rail(trim,sweep.map(([x,y])=>[x,y+.35,s*10.4]),.64,.53);
        for (let j=0;j<5;j++) box(girder,-19.5+j*2.2,(235+height)/2,s*16.3,.21,height-235,.18);
      }
      for (let i=1;i<sweep.length;i++) {
        const [x,y]=sweep[i-1], [u,v]=sweep[i];
        quad(tint,[x+.39,y+.39,10],[x+.39,y+.39,-10],[u+.39,v+.39,-10],[u+.39,v+.39,10]);
        if (i%3===0) box(trim,u+.52,v+.52,0,.22,.22,20.5);
      }
      serviceWall(-28,235.8,256.5,28);
      serviceWall(-22,259.5,267.7,28);
      for (const s of sides) box(beacon,-20,268.6,s*14,.43,.58,.43);
    }

    function watchRoof() {
      // Low silver cowl over the command room. Its upturned heel meets
      // the narrower tower of glass behind it.
      const sweep=seq(24,t=>[13-22*sin(t*PI/2),235.25+17.5*(1-cos(t*PI/2))]);
      relief(edge,[[-21,235.25],...sweep,[-17,252.75]],-16.6,33.2,.27);
      for (const s of sides) {
        rail(trim,sweep.map(([x,y])=>[x,y+.24,s*16.5]),.42);
        for (let j=0;j<6;j++) {
          const [x,y]=sweep[12+j*2];
          beam(girder,[x,235.32,s*16.9],[x,y,s*16.9],.09);
        }
        hvac(28,235.24,s*9,2);
      }
      for (let j=3;j<24;j+=3) {
        const [x,y]=sweep[j];
        box(girder,x+.25,y+.26,0,.13,.13,32.8);
      }
      box(girder,19,235.44,0,11,.4,25);
      for (let j=-3;j<=3;j++) box(tint,19,235.7,j*3.5,10.6,.15,3.27);

      const obsidian=glass('West blade glass','#637f91',.53,.14);
      obsidian.roughness=.105;
      obsidian.envMapIntensity=1.22;
      const crystal=glass('Spire glass',rebrand ? '#b6d3e3' : '#486777',.4,0,false);
      crystal.roughness=.12;
      crystal.envMapIntensity=1.08;
      const graphite=metal('Fin edges','#293d49',.22,.65);
      const mullion=metal('Blade mullions','#6a8291',.26,.63);

      // The west blade grows out of the podium, then pulls away from the
      // shaft. Keep the inner edge clear even at the widest floor (25 m).
      const lens=closed([[-1,0],[-.84,.57],[-.48,.9],[.03,1],[.53,.87],[.86,.56],
        [1,.08],[.94,-.43],[.65,-.83],[.12,-1],[-.43,-.88],[-.81,-.55]]);
      function bladeSection(y) {
        const t=Math.max(0,(y-79)/(285-79));
        const width=y<79 ? lerp(16,25,(y-34.97)/(79-34.97)) : 25*(1-t**1.55);
        const east=-34.8-3.3*t, depth=11.6*(1-t*t);
        return lens.map(([x,z])=>[east+(x-1)*width/2,y,z*depth]);
      }
      // Asymmetric planes meeting at a single vertex keep the glazed
      // crown sharp, with broad uninterrupted reflections on its faces.
      const apex=[-22.4,289,-2.5];
      const foot=closed([[-29,5],[-26,14],[-16,15],[-9,8],[-9,-9],[-17,-15],[-27,-13],[-29,-6]]);
      const spireSection=y=>foot.map(([x,z])=>{
        const t=(y-235.24)/(apex[1]-235.24);
        return [lerp(x,apex[0],t),y,lerp(z,apex[2],t)];
      });
      function glaze(section,levels,tip,material,openFrom) {
        const fin=material===obsidian;
        let a=section(levels[0]);
        for (let j=1;j<levels.length;j++) {
          const y=levels[j-1], b=section(levels[j]);
          const open=!rebrand && y>=openFrom;
          // Each bay spans two panes until the section narrows near the tip.
          const panes=y<212 ? 2 : 1;
          for (let k=0;k<a.length-1;k++) {
            if (open && (k+j)%3!==0) {
              beam(graphite,a[k],b[k+1],.22);
            } else {
              const u=k*panes/16, v=j/16, w=u+panes/16, h=v+1/16;
              quad(material,a[k],a[k+1],b[k+1],b[k],[[u,v],[w,v],[w,h],[u,h]]);
            }
            if (fin || open) beam(open ? girder : graphite,a[k],a[k+1],open ? .36 : .17);
            beam(open ? girder : fin ? mullion : edge,a[k],b[k],open ? .39 : fin ? .2 : .14);
            if (fin && panes===2) {
              const mid=p=>p[k].map((c,i)=>(c+p[k+1][i])/2);
              beam(graphite,mid(a),mid(b),.12);
            }
          }
          a=b;
        }
        for (let k=0;k<a.length-1;k++) {
          const p=new T.Vector3(...a[k]);
          const n=new T.Vector3(...a[k+1]).sub(p).cross(new T.Vector3(...tip).sub(p)).normalize();
          batch(material).tri(a[k],a[k+1],tip,n.toArray());
        }
      }
      glaze(bladeSection,[34.97,...seq(9,t=>38+t*36),79,...seq(48,t=>84+192*t)],
        [-38.1,285,0],obsidian,240);
      glaze(spireSection,[235.24,252,257,262,267,272,277,282],apex,crystal,252);
      for (const y of [91,143,198]) {
        box(graphite,-33,y,0,11.4,2.5,4.5);
        box(tint,-33,y+.18,0,11.35,1.7,4.6);
        for (const s of sides) box(warm,-33,y-.8,2.33*s,10.8,.11,.08);
      }
    }

    // The later exterior uses a drum and a long silver A. The crossbar
    // tapers out on the left, unlike the 2015 right-facing arrow.
    function newInsignia() {
      const red=light('Crimson enamel','#a31820',.17,.57);
      const silver=light('New Avengers silver','#eef3f6',.19,.89);
      silver.metalness=.53;
      silver.roughness=.2;
      const rim=metal('Oxidised steel bezel','#25262b',.29,.65);
      const chrome=metal('Logo bevel','#c7d4dc',.17,.74);
      const cx=.5, cy=116;
      const disc=r=>circle(cx,cy,r,80);
      const outline=[[-19,-24],[-1.6,23.7],[-.5,24.6],[6.9,24.6],[7.6,-14.1],
        [.7,-16.7],[.7,-12.2],[-6.82,-12.2],[-11.2,-24]];
      const counter=[[-6,-9.65],[.16,4.25],[.65,-9.65]];
      for (const s of sides) {
        const place=points=>points.map(([x,y])=>[cx+s*x,cy+y]);
        function layer(material,shape,start,depth,bevel,holes=[],face=material) {
          relief(material,shape,s===1 ? start : -start-depth,depth,bevel,holes,face,s);
        }
        // Structural backing reaches into the window recess. Three stepped
        // circular sections create a deep shadow line around the inset red face.
        for (let i=-1;i<=1;i++) {
          box(girder,cx+i*9,cy-5,s*16.8,5.7,34-Math.abs(i)*3,3.5);
          box(black,cx+i*9,cy-4,s*18.4,6.2,32-Math.abs(i)*3,1.5);
        }
        for (const [x,y] of [[2,11],[4,-6],[-8,-7],[-2,-11]])
          box(rim,cx+s*x,cy+y,21.58*s,2,2,1.14);
        layer(black,disc(18.15),17,3.82,.31);
        layer(rim,disc(17.95),20.8,.96,.18,[disc(16.98)]);
        layer(red,disc(17.1),20.78,.61,.12);
        layer(chrome,disc(17.15),21.76,.13,.045,[disc(16.99)]);
        // Project the polished face beyond a deeper, dark metal return.
        const letter=place(outline), holes=[place(counter)];
        const arrow=place([[-22.4,-9.68],[-10.9,-9.68],[-11.84,-12.15]]);
        layer(rim,letter,22.1,1.96,.4,holes);
        layer(chrome,letter,24.21,.43,.24,holes,silver);
        layer(rim,arrow,22.05,2,.17);
        layer(chrome,arrow,24.1,.48,.1,[],silver);
        // The fine circular joint continues across the upper and lower strokes.
        for (const [a,b] of [[1.15,1.82],[3.81,4.29]]) {
          const line=arc(0,0,17,17,a,b,18);
          rail(rim,place(line).map(([x,y])=>[x,y,24.89*s]),.16,.13);
        }
      }
    }

    parkAvenue();
    shaft();
    flightDeck();
    if (stark) starkCrown();
    else headquarters();
    g.userData.setLit(lit);
    finish();
    S.add(g);
    return g;
  };
})();
