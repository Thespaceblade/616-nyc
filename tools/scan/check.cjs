// Run from the repository root with a local copy of Three r147.
const fs = require('fs'), path = require('path');
global.window = global;
global.THREE = require(path.resolve(process.argv[2] || '.cache/scan/three.cjs'));
if (THREE.REVISION !== '147') throw Error('Expected three r147');
const context = new Proxy({
  createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  measureText:()=>({width:30})
}, {get:(o,k)=>o[k] || (()=>context)});
global.document = {createElement:()=>({getContext:()=>context})};
Object.assign(global,{innerWidth:1440, innerHeight:900, devicePixelRatio:1});
for (const [,file] of fs.readFileSync('index.html','utf8').matchAll(/<script src="([^"]+)"/g)) {
  if (file === 'core/engine.js') break;
  if (fs.existsSync(file)) require(path.resolve(file));
}
// Exercise even lots excluded by builder cuts, scene year and skyline overrides.
for (const file of fs.readdirSync('data/s').filter(name=>name.endsWith('.json'))) {
  const d = JSON.parse(fs.readFileSync('data/s/'+file));
  if (d.b.length !== d.m?.length) throw Error('Model index mismatch in '+file);
  d.m.forEach((model,i)=>{
    if (!model) return;
    const walls = new K.Batch(), roof = new K.Batch();
    const valid = K.lod2(walls,roof,model,0);
    if (!valid || !walls.i.length || !roof.i.length ||
        !walls.p.every(Number.isFinite) || !roof.p.every(Number.isFinite))
      throw Error('Invalid surface in '+file+' lot '+i);
    let top = 0;
    for (let j=1;j<roof.p.length;j+=3) top=Math.max(top,roof.p[j]);
    if (Math.abs(top-d.b[i][0]/10)>.11) throw Error('Roof height mismatch in '+file+' lot '+i);
  });
}
for (const [key, def] of Object.entries(SC)) {
  if (!def.build) continue;
  try {
    const S = K.ctx({seed:key.length*31}), data = JSON.parse(fs.readFileSync('data/s/'+def.data+'.json'));
    def.build(S,data);
    for (const up of S.ups) up(.05,.05);
    S.scene.updateMatrixWorld(true);
    const walls = [], bounds = new THREE.Box3();
    let triangles=0, city=0;
    S.scene.traverse(m=>{
      const g=m.geometry;
      if (!g || !m.isMesh) return;
      for (const a of [m.matrixWorld.elements,m.instanceMatrix?.array,m.instanceColor?.array,
        ...Object.values(g.attributes).map(a=>a.array)])
        if (a && !a.every(Number.isFinite)) throw Error('Nonfinite geometry '+m.name);
      const n=(g.index||g.attributes.position).count/3*(m.isInstancedMesh?m.count:1);
      triangles+=n;
      if (/^Building (walls|roofs)$/.test(m.name)) {
        walls.push(m);
        city+=n;
        bounds.expandByObject(m);
      }
    });
    const {p,t}=S.cam, target=new THREE.Vector3(...t), offset=new THREE.Vector3(...p).sub(target);
    if (![...p,...t,...bounds.min,...bounds.max].every(Number.isFinite)) throw Error('Invalid camera or city bounds');
    const hits=[];
    for (let i=-8;i<=8;i++) {
      const v=offset.clone().applyAxisAngle(new THREE.Vector3(0,1,0),i*.1);
      const ray=new THREE.Raycaster(target.clone().add(v),v.normalize().negate(),.1,offset.length()-.1);
      if (ray.intersectObjects(walls,false).length) hits.push(i);
    }
    console.log(key,def.data,Math.round(triangles),city,Math.round(bounds.max.y),hits.join(',')||'-');
    if (triangles>1500000) throw Error('Triangle budget exceeded');
    S.dispose?.();
  } catch (error) { console.error(key,error); process.exitCode=1; }
}
