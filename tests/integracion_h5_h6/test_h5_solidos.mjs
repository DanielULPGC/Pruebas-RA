// P4.4-H5 · Pruebas del núcleo geométrico del laboratorio 3D (Node, sin navegador).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ORDEN_SOLIDOS, construir, euler, describir, medidasPiramide, distancia } from '../../solidos-datos.mjs';

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const ESPERADO = {
  cubo: { V: 8, A: 12, C: 6, formas: { cuadrada: 6 } },
  ortoedro: { V: 8, A: 12, C: 6, formas: { rectangular: 6 } },
  prisma_triangular: { V: 6, A: 9, C: 5, formas: { triangular: 2, rectangular: 3 } },
  piramide_cuadrangular: { V: 5, A: 8, C: 5, formas: { cuadrada: 1, triangular: 4 } },
  piramide_triangular: { V: 4, A: 6, C: 4, formas: { triangular: 4 } },
  tronco_piramide: { V: 8, A: 12, C: 6, formas: { cuadrada: 2, trapezoidal: 4 } },
};
ok(JSON.stringify(ORDEN_SOLIDOS) === JSON.stringify(Object.keys(ESPERADO)), 'seis poliedros previstos');
const catalogo = Object.fromEntries(JSON.parse(fs.readFileSync(new URL('../../catalogo.json', import.meta.url))).map((c) => [c.id, c]));

for (const id of ORDEN_SOLIDOS) {
  const s = construir(id), e = ESPERADO[id];
  ok(s.vertices.length === e.V && s.aristas.length === e.A && s.caras.length === e.C, `${id}: V, A y C`);
  ok(euler(s) === 2, `${id}: relación de Euler`);
  ok(s.aristas.every((a) => a.caras.length === 2), `${id}: cada arista separa dos caras`);
  ok(s.vertices.every((v) => v.caras.length >= 3 && v.aristas.length >= 3), `${id}: cada vértice une al menos tres caras`);
  const formas = {}; s.caras.forEach((c) => { formas[c.forma] = (formas[c.forma] || 0) + 1; });
  ok(JSON.stringify(Object.entries(formas).sort()) === JSON.stringify(Object.entries(e.formas).sort()), `${id}: forma de las caras ${JSON.stringify(formas)}`);
  const c0 = s.vertices.reduce((m, v) => m.map((x, i) => x + v.posicion[i] / s.vertices.length), [0, 0, 0]);
  for (const c of s.caras) {
    const pts = c.indices.map((i) => s.vertices[i].posicion);
    ok(pts.every((p) => Math.abs(c.normal.reduce((acc, x, i) => acc + x * (p[i] - pts[0][i]), 0)) < 1e-9), `${id}: cara plana`);
    ok(c.normal.reduce((acc, x, i) => acc + x * (c.centro[i] - c0[i]), 0) > 0, `${id}: normal hacia fuera`);
  }
  ok(Math.min(...s.vertices.map((v) => v.posicion[1])) === 0, `${id}: apoyado en y = 0`);
  if (catalogo[id]) ok(JSON.stringify(s.dimensiones) === JSON.stringify(catalogo[id].dimensiones_cm), `${id}: medidas = catálogo y GLB`);
  ok(!/ de \d/.test(describir(s, 'arista', 0, false)) && describir(s, 'arista', 0).includes(` de ${e.A}`), `${id}: el total se oculta hasta comprobar`);
  ok(/^Vértice 1/.test(describir(s, 'vertice', 0)) && /^Cara 1/.test(describir(s, 'cara', 0)), `${id}: descripciones`);
}
ok(construir('cubo').aristas.every((a) => a.longitud === 12), 'cubo: 12 aristas de 12 cm');
assert.throws(() => construir('esfera')); n++;

const M = medidasPiramide(6, 10);
ok(Math.abs(M.alturaCara - Math.sqrt(109)) < 1e-12 && Math.abs(M.aristaLateral - Math.sqrt(118)) < 1e-12, 'pirámide: longitudes exactas');
ok(M.altura < M.alturaCara && M.alturaCara < M.aristaLateral, 'pirámide: altura < altura de la cara < arista lateral');
ok(M.areaBase === 36 && M.volumen === 120, 'pirámide: 36 cm² y 120 cm³ (guía de pilotaje)');
ok(Math.abs(distancia(M.vertices.cuspide, M.vertices.base[2]) - M.aristaLateral) < 1e-12, 'pirámide: arista dibujada = calculada');
ok(Math.abs(distancia(M.vertices.cuspide, M.vertices.medioLado) - M.alturaCara) < 1e-12, 'pirámide: altura de cara dibujada = calculada');
for (const malo of [0, -1, NaN, Infinity, '6']) { assert.throws(() => medidasPiramide(malo, 10)); n++; }
console.log(`H5_SOLIDOS_PASS ${n}/${n}`);
