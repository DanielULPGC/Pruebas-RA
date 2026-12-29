/* P4.4-H5 · Núcleo geométrico puro del laboratorio 3D (sin DOM, sin red, sin three.js).
 * Unidades: centímetros. Eje Y vertical; los sólidos se apoyan en y = 0.
 * Las medidas de cubo, ortoedro, prisma triangular y pirámide cuadrangular coinciden con catalogo.json. */

const P = (x, y, z) => Object.freeze([x, y, z]);

const DEFINICIONES = {
  cubo: { nombre: 'Cubo', vertices: [P(-6,0,-6),P(6,0,-6),P(6,0,6),P(-6,0,6),P(-6,12,-6),P(6,12,-6),P(6,12,6),P(-6,12,6)],
    caras: [[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]] },
  ortoedro: { nombre: 'Ortoedro', vertices: [P(-8,0,-4),P(8,0,-4),P(8,0,4),P(-8,0,4),P(-8,10,-4),P(8,10,-4),P(8,10,4),P(-8,10,4)],
    caras: [[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]] },
  prisma_triangular: { nombre: 'Prisma triangular', vertices: [P(-6,0,-8),P(6,0,-8),P(0,10,-8),P(-6,0,8),P(6,0,8),P(0,10,8)],
    caras: [[0,1,2],[3,4,5],[0,1,4,3],[1,2,5,4],[2,0,3,5]] },
  piramide_cuadrangular: { nombre: 'Pirámide cuadrangular', vertices: [P(-7,0,-7),P(7,0,-7),P(7,0,7),P(-7,0,7),P(0,12,0)],
    caras: [[0,1,2,3],[0,1,4],[1,2,4],[2,3,4],[3,0,4]] },
  piramide_triangular: { nombre: 'Pirámide triangular', vertices: [P(-6,0,-4),P(6,0,-4),P(0,0,6),P(0,12,0)],
    caras: [[0,1,2],[0,1,3],[1,2,3],[2,0,3]] },
  tronco_piramide: { nombre: 'Tronco de pirámide cuadrangular', vertices: [P(-7,0,-7),P(7,0,-7),P(7,0,7),P(-7,0,7),P(-3.3,8.5,-3.3),P(3.3,8.5,-3.3),P(3.3,8.5,3.3),P(-3.3,8.5,3.3)],
    caras: [[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]] },
};
export const ORDEN_SOLIDOS = Object.freeze(Object.keys(DEFINICIONES));

const resta = (a, b) => a.map((v, i) => v - b[i]);
const cruz = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const punto = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const norma = (a) => Math.hypot(...a);
export const distancia = (a, b) => norma(resta(a, b));
const centro = (pts) => pts.reduce((s, p) => s.map((v, i) => v + p[i] / pts.length), [0, 0, 0]);
const redondear = (n, d = 1) => Math.round(n * 10 ** d) / 10 ** d;

function normalNewell(pts) {
  const n = [0, 0, 0];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]);
  }
  const l = norma(n); return n.map((v) => v / l);
}

function forma(pts) {
  const n = pts.length; if (n === 3) return 'triangular';
  const lados = pts.map((p, i) => distancia(p, pts[(i + 1) % n]));
  const dir = pts.map((p, i) => { const d = resta(pts[(i + 1) % n], p); return d.map((v) => v / norma(d)); });
  const paralelos = (i, j) => Math.abs(Math.abs(punto(dir[i], dir[j])) - 1) < 1e-9;
  const pares = (paralelos(0, 2) ? 1 : 0) + (paralelos(1, 3) ? 1 : 0);
  if (pares === 2) {
    const recto = Math.abs(punto(dir[0], dir[1])) < 1e-9;
    if (recto) return lados.every((l) => Math.abs(l - lados[0]) < 1e-9) ? 'cuadrada' : 'rectangular';
    return 'paralelogramo';
  }
  return pares === 1 ? 'trapezoidal' : 'cuadrilátera';
}

function posicion(n) {
  const [x, y, z] = n;
  if (y > 0.999) return 'superior';
  if (y < -0.999) return 'inferior (base de apoyo)';
  const ejes = [['derecha', x], ['izquierda', -x], ['frontal', z], ['posterior', -z]].sort((a, b) => b[1] - a[1]);
  const lateral = Math.abs(y) > 0.05;
  return (lateral ? 'lateral ' : '') + ejes[0][0];
}

/** Construye la topología completa de un poliedro convexo: caras orientadas hacia fuera, aristas únicas y vértices. */
export function construir(id) {
  const d = DEFINICIONES[id]; if (!d) throw new Error('Sólido no definido: ' + id);
  const V = d.vertices, c0 = centro(V);
  const caras = d.caras.map((idx) => {
    let ix = [...idx]; let n = normalNewell(ix.map((i) => V[i]));
    if (punto(n, resta(centro(ix.map((i) => V[i])), c0)) < 0) { ix.reverse(); n = n.map((v) => -v); }
    const pts = ix.map((i) => V[i]);
    return { indices: ix, normal: n, forma: forma(pts), posicion: posicion(n), centro: centro(pts) };
  });
  const mapa = new Map();
  caras.forEach((c, ci) => c.indices.forEach((a, k) => {
    const b = c.indices[(k + 1) % c.indices.length]; const clave = a < b ? `${a}-${b}` : `${b}-${a}`;
    if (!mapa.has(clave)) mapa.set(clave, { a: Math.min(a, b), b: Math.max(a, b), caras: [] });
    mapa.get(clave).caras.push(ci);
  }));
  const aristas = [...mapa.values()].sort((p, q) => p.a - q.a || p.b - q.b)
    .map((e) => ({ ...e, longitud: redondear(distancia(V[e.a], V[e.b])) }));
  const vertices = V.map((p, i) => ({ posicion: p, caras: caras.map((c, ci) => c.indices.includes(i) ? ci : -1).filter((x) => x >= 0),
    aristas: aristas.map((e, ei) => (e.a === i || e.b === i) ? ei : -1).filter((x) => x >= 0) }));
  const max = V.reduce((m, p) => p.map((v, i) => Math.max(m[i], v)), [-Infinity, -Infinity, -Infinity]);
  const min = V.reduce((m, p) => p.map((v, i) => Math.min(m[i], v)), [Infinity, Infinity, Infinity]);
  return { id, nombre: d.nombre, vertices, caras, aristas, dimensiones: max.map((v, i) => redondear(v - min[i], 2)) };
}

export const euler = (s) => s.vertices.length - s.aristas.length + s.caras.length;

const nombreCara = (s, i) => `cara ${s.caras[i].posicion}`;

/** Textos accesibles para cada elemento: la misma información que se resalta en 3D. */
export function describir(s, modo, i, conTotal = true) {
  const de = (n) => (conTotal ? ` de ${n}` : '');
  if (modo === 'cara') {
    const c = s.caras[i];
    return `Cara ${i + 1}${de(s.caras.length)}: ${c.forma}, situada en la posición ${c.posicion}. Tiene ${c.indices.length} aristas y ${c.indices.length} vértices.`;
  }
  if (modo === 'arista') {
    const e = s.aristas[i];
    return `Arista ${i + 1}${de(s.aristas.length)}: une los vértices ${e.a + 1} y ${e.b + 1} y separa la ${nombreCara(s, e.caras[0])} de la ${nombreCara(s, e.caras[1])}. Longitud del modelo: ${String(e.longitud).replace('.', ',')} cm.`;
  }
  const v = s.vertices[i];
  return `Vértice ${i + 1}${de(s.vertices.length)}: en él concurren ${v.caras.length} caras y ${v.aristas.length} aristas.`;
}

/** Pirámide cuadrangular del módulo «altura y arista»: mismos datos escolares que la guía H4 (6 cm y 10 cm). */
export function medidasPiramide(lado = 6, altura = 10) {
  if (![lado, altura].every((n) => typeof n === 'number' && Number.isFinite(n) && n > 0)) throw new Error('Medidas inválidas');
  const m = lado / 2;
  return {
    lado, altura,
    alturaCara: Math.hypot(altura, m),          // altura de una cara triangular (apotema de la pirámide)
    aristaLateral: Math.hypot(altura, m, m),   // arista inclinada
    areaBase: lado * lado, volumen: lado * lado * altura / 3,
    vertices: { base: [[-m, 0, -m], [m, 0, -m], [m, 0, m], [-m, 0, m]], cuspide: [0, altura, 0], pieAltura: [0, 0, 0], medioLado: [0, 0, m] },
  };
}

export const formatear = (n, d = 1) => Number(n.toFixed(d)).toLocaleString('es-ES', { maximumFractionDigits: d });
