// P4.4-H6 · Simula la conversión GLB → USDZ de model-viewer 4.3.1 (Quick Look, iOS) para los graneros,
// con el exportador de three.js r0.183. Comprueba cada malla y la escala 1:1. No sustituye la prueba en iPhone/iPad.
// Uso: THREE_DIR=/ruta/a/node_modules/three node PRUEBAS/test_h6_usdz.mjs
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
const T = process.env.THREE_DIR; if (!T) { console.log('USDZ_H6 NO EJECUTADA: defina THREE_DIR (three@0.183)'); process.exit(2); }
const THREE = await import(path.join(T, 'build/three.module.js'));
const {GLTFLoader} = await import(path.join(T, 'examples/jsm/loaders/GLTFLoader.js'));
const {USDZExporter} = await import(path.join(T, 'examples/jsm/exporters/USDZExporter.js'));
const {unzipSync, strFromU8} = await import(path.join(T, 'examples/jsm/libs/fflate.module.js'));
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'modelos_glb_h6');
const ESPERADO = {granero_codo_cubico: [0.525, 0.525], granero_cilindro_rhind41: [5.25, 4.725], granero_colmena_generico: [5.25, 4.725]};
let n = 0; const fallos = []; const ok = (c, m) => { n++; if (!c) fallos.push(m); };
for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.glb')).sort()) {
  const b = fs.readFileSync(path.join(dir, f));
  const gltf = await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '');
  const caja = new THREE.Box3().setFromObject(gltf.scene); const t = caja.getSize(new THREE.Vector3());
  const [alto, fondo] = ESPERADO[f.replace('.glb', '')];
  ok(Math.abs(t.y - alto) < 1e-3 && Math.abs(t.z - fondo) < 1e-3, `${f}: escala 1:1 en metros (${t.y.toFixed(3)} × ${t.z.toFixed(3)})`);
  const avisos = []; const w = console.warn; console.warn = (...a) => avisos.push(a.join(' '));
  const usdz = await new USDZExporter().parseAsync(gltf.scene); console.warn = w;
  const files = unzipSync(usdz);
  const geos = Object.keys(files).filter(k => k.includes('Geometry')).map(k => strFromU8(files[k]));
  const main = strFromU8(files[Object.keys(files).find(k => k.endsWith('.usda') && !k.includes('Geometry'))]);
  let mallas = 0; gltf.scene.traverse(o => { if (o.isMesh) mallas++; });
  ok(geos.length === mallas, `${f}: una geometría USD por malla (${geos.length}/${mallas})`);
  ok(!avisos.some(a => /Normals missing/.test(a)), `${f}: sin aviso de normales ausentes`);
  for (const g of geos) {
    const nor = (g.match(/normal3f\[\] normals = \[([^\]]*)\]/) || [])[1] || '';
    ok(nor && !/^(\(0, 0, 0\)(, )?)+$/.test(nor.trim()), `${f}: normales no nulas`);
  }
  const difs = [...main.matchAll(/diffuseColor = \(([^)]*)\)/g)].map(m => m[1].replace(/\s/g, ''));
  ok(difs.length === mallas && difs.every(d => d !== '1,1,1'), `${f}: colores de material conservados`);
}
console.log(`USDZ_H6 ${n - fallos.length} / ${n}`, fallos.length ? 'FAIL' : 'PASS'); fallos.forEach(x => console.log('FALLA:', x));
process.exit(fallos.length ? 1 : 0);
