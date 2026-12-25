// cad.js — your own CAD model as the look of your robot. The file stays in this browser (IndexedDB) and is never uploaded.
// Only the look changes: size, speed and mechanisms still come from the robot's settings.
// GLB, GLTF (one file), STL and OBJ. STEP files have to be exported from the CAD program first.
import * as THREE from 'three';

const DB = 'gforce-sim', STORE = 'cad', MAX = 60e6;
export const TYPES = ['glb', 'gltf', 'stl', 'obj'];
const open = () => new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(STORE); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = async (mode, f) => { const db = await open(); try { return await new Promise((ok, no) => { const t = db.transaction(STORE, mode), q = f(t.objectStore(STORE)); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); } finally { db.close(); } };
export const saveFile = (key, v) => tx('readwrite', s => s.put(v, key));
export const readFile = key => tx('readonly', s => s.get(key));
export const dropFile = key => tx('readwrite', s => s.delete(key));

const cache = new Map();
async function parse({ type, buf }) {
  if (type === 'glb' || type === 'gltf') { const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'); return (await new GLTFLoader().parseAsync(buf, '')).scene; }
  if (type === 'stl') { const { STLLoader } = await import('three/addons/loaders/STLLoader.js'); const g = new STLLoader().parse(buf); g.computeVertexNormals(); const o = new THREE.Group(); o.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xc9ccd1, roughness: 0.5, metalness: 0.35 }))); return o; }
  const { OBJLoader } = await import('three/addons/loaders/OBJLoader.js'); const o = new OBJLoader().parse(new TextDecoder().decode(buf));
  o.traverse(m => { if (m.isMesh) m.material = new THREE.MeshStandardMaterial({ color: 0xc9ccd1, roughness: 0.5, metalness: 0.35 }); }); return o;
}
// reads a file the user picked: checks it really opens, stores it and returns { key, name, w, l, h, tris }
export async function importFile(file, key) {
  const type = (file.name.split('.').pop() || '').toLowerCase();
  if (['step', 'stp', 'sldprt', 'sldasm', 'ipt', 'iam', 'f3d', 'x_t'].includes(type)) throw new Error('This file cannot be opened in a browser. Export it from your CAD program as GLB, STL or OBJ first.');
  if (!TYPES.includes(type)) throw new Error('Use a GLB, GLTF, STL or OBJ file.');
  if (file.size > MAX) throw new Error('That file is over 60 MB. Export it with less detail.');
  const rec = { type, buf: await file.arrayBuffer(), name: file.name.slice(0, 60) };
  let o; try { o = await parse(rec); } catch { throw new Error(type === 'gltf' ? 'Could not open it. A .gltf often needs extra files: export one .glb instead.' : 'Could not open that file.'); }
  let tris = 0; o.traverse(m => { if (m.isMesh && m.geometry) tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
  if (!tris) throw new Error('There is no 3D shape in that file.');
  await saveFile(key, rec); cache.set(key, o);
  return { key, name: rec.name, tris: Math.round(tris) };
}
const UNIT = { mm: 1 / 25.4, cm: 1 / 2.54, m: 39.3701, in: 1 };
// a group in inches, standing on the tiles, front towards -z. cad: { key, unit, turn, up }
export async function cadObject(cad, width, length) {
  let o = cache.get(cad.key);
  if (!o) { const rec = await readFile(cad.key); if (!rec) return null; o = await parse(rec); cache.set(cad.key, o); }
  const c = o.clone(), spin = new THREE.Group(), out = new THREE.Group(); spin.add(c); out.add(spin);
  if (cad.up === 'z') c.rotation.x = -Math.PI / 2;
  spin.rotation.y = (cad.turn || 0) * Math.PI / 180; out.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(out), s = b.getSize(new THREE.Vector3());
  const k = UNIT[cad.unit] || Math.min(width / (s.x || 1), length / (s.z || 1));
  out.scale.setScalar(k); out.position.set(-(b.min.x + b.max.x) / 2 * k, -b.min.y * k, -(b.min.z + b.max.z) / 2 * k);
  out.traverse(m => { if (m.isMesh) m.castShadow = true; });
  const box = new THREE.Group(); box.add(out); box.userData.size = [s.x * k, s.z * k, s.y * k]; return box;
}
