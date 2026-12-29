/* P4.4-H5 · Laboratorio 3D con three.js 0.183.2 autoalojado.
 * La lógica geométrica está en solidos-datos.mjs y geometria-cubo.mjs (módulos puros y probados);
 * este archivo solo dibuja y conecta controles. Sin almacenamiento, analítica ni peticiones de datos. */
import * as THREE from './vendor/three/three.module.min.js';
import { ORDEN_SOLIDOS, construir, describir, euler, medidasPiramide, formatear } from './solidos-datos.mjs';
import { CARAS, carasEn } from './geometria-cubo.mjs';

const $ = (id) => document.getElementById(id);
const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const COLOR = { cara: 0x8fc7d6, caraActiva: 0xf6b73c, arista: 0x23414e, activa: 0xd9480f, altura: 0xc2410c, aristaLat: 0x6d28d9, alturaCara: 0x0f766e };

/* ---------- utilidades de dibujo ---------- */
const EJE_Y = new THREE.Vector3(0, 1, 0);
function barra(radio, color) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 14), new THREE.MeshStandardMaterial({ color, roughness: 0.5 }));
  m.userData.radio = radio; return m;
}
function colocarBarra(m, a, b, radio = m.userData.radio) {
  const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), d = Bv.clone().sub(A), l = d.length();
  m.position.copy(A).addScaledVector(d, 0.5);
  m.scale.set(radio, Math.max(l, 1e-6), radio);
  m.quaternion.setFromUnitVectors(EJE_Y, d.normalize());
}
function etiqueta(texto, fondo = '#ffffff', tinta = '#163344') {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = fondo; g.strokeStyle = tinta; g.lineWidth = 8; g.beginPath(); g.arc(64, 64, 54, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = tinta; g.font = `bold ${texto.length > 1 ? 54 : 64}px system-ui,Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(texto, 64, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.renderOrder = 10; return s;
}
function poligono(puntos, color, opciones = {}) {
  const pos = []; for (let k = 1; k < puntos.length - 1; k++) pos.push(...puntos[0], ...puntos[k], ...puntos[k + 1]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...opciones }));
}
function vaciar(grupo) {
  grupo.traverse((o) => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } });
  grupo.clear();
}

/* ---------- visor con órbita accesible ---------- */
class Visor {
  constructor(canvas, { objetivo, radio, theta = 0.75, phi = 1.05 }) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.escena = new THREE.Scene();
    this.camara = new THREE.PerspectiveCamera(35, 1, 0.1, 1000);
    this.escena.add(new THREE.HemisphereLight(0xffffff, 0x8aa3ad, 1.7));
    const sol = new THREE.DirectionalLight(0xffffff, 1.7); sol.position.set(25, 40, 30); this.escena.add(sol);
    const relleno = new THREE.DirectionalLight(0xffffff, 0.55); relleno.position.set(-30, 12, -20); this.escena.add(relleno);
    this.grupo = new THREE.Group(); this.escena.add(this.grupo);
    this.inicial = { objetivo: new THREE.Vector3(...objetivo), radio, theta, phi };
    this.restablecer();
    new ResizeObserver(() => this.ajustar()).observe(canvas);
    this.eventos();
  }
  restablecer() { Object.assign(this, { objetivo: this.inicial.objetivo.clone(), radio: this.inicial.radio, theta: this.inicial.theta, phi: this.inicial.phi }); this.render(); }
  encuadrar(objetivo, radio) { this.inicial.objetivo.set(...objetivo); this.inicial.radio = radio; this.restablecer(); }
  ajustar() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return;
    this.renderer.setSize(w, h, false); this.camara.aspect = w / h; this.camara.updateProjectionMatrix(); this.render();
  }
  girar(dt, dp, dr = 1) {
    this.theta += dt; this.phi = Math.min(Math.PI / 2 - 0.02, Math.max(0.12, this.phi + dp)); this.radio = Math.min(this.inicial.radio * 2.2, Math.max(this.inicial.radio * 0.45, this.radio * dr)); this.render();
  }
  render() {
    if (!this.camara) return;
    const o = this.objetivo, r = this.radio;
    this.camara.position.set(o.x + r * Math.sin(this.phi) * Math.sin(this.theta), o.y + r * Math.cos(this.phi), o.z + r * Math.sin(this.phi) * Math.cos(this.theta));
    this.camara.lookAt(o);
    this.renderer.render(this.escena, this.camara);
    this.alRenderizar?.();
  }
  eventos() {
    let previo = null;
    this.canvas.addEventListener('pointerdown', (e) => { previo = [e.clientX, e.clientY, e.pointerType]; this.canvas.setPointerCapture(e.pointerId); });
    this.canvas.addEventListener('pointermove', (e) => {
      if (!previo) return; const dx = e.clientX - previo[0], dy = e.clientY - previo[1];
      this.girar(-dx * 0.01, previo[2] === 'touch' ? 0 : -dy * 0.01); previo = [e.clientX, e.clientY, previo[2]];
    });
    const fin = () => { previo = null; };
    this.canvas.addEventListener('pointerup', fin); this.canvas.addEventListener('pointercancel', fin);
    this.canvas.addEventListener('keydown', (e) => {
      const m = { ArrowLeft: [0.2, 0], ArrowRight: [-0.2, 0], ArrowUp: [0, -0.15], ArrowDown: [0, 0.15] }[e.key];
      if (m) { e.preventDefault(); this.girar(m[0], m[1]); }
      else if (e.key === '+' || e.key === '=') { e.preventDefault(); this.girar(0, 0, 0.88); }
      else if (e.key === '-') { e.preventDefault(); this.girar(0, 0, 1.14); }
    });
  }
}

function crearVisor(id, opciones) {
  try { const v = new Visor($(id), opciones); if (!v.renderer.getContext()) throw new Error('sin contexto'); return v; }
  catch (e) { return null; }
}
const visores = {
  elementos: crearVisor('lienzo-elementos', { objetivo: [0, 6, 0], radio: 46 }),
  plegado: crearVisor('lienzo-plegado', { objetivo: [0, 2.5, -2.5], radio: 40, theta: 0.55, phi: 0.9 }),
  alturas: crearVisor('lienzo-alturas', { objetivo: [0, 4.6, 0], radio: 30, theta: -0.95, phi: 1.22 }),
};
const hayWebGL = Object.values(visores).every(Boolean);
if (!hayWebGL) {
  $('aviso-webgl').hidden = false;
  // Sin WebGL: se retiran los lienzos y sus controles; las tareas continúan con texto y botones.
  document.querySelectorAll('.lienzo-wrap, .opciones').forEach((w) => { w.hidden = true; });
}
document.documentElement.dataset.webgl = hayWebGL ? 'si' : 'no';
document.querySelectorAll('[data-giro]').forEach((b) => b.addEventListener('click', () => {
  const v = visores[b.dataset.lienzo]; if (!v) return;
  ({ izq: () => v.girar(0.35, 0), der: () => v.girar(-0.35, 0), arriba: () => v.girar(0, -0.2), abajo: () => v.girar(0, 0.2),
     cerca: () => v.girar(0, 0, 0.85), lejos: () => v.girar(0, 0, 1.18), inicio: () => v.restablecer() })[b.dataset.giro]();
}));

/* ---------- 1 · caras, aristas y vértices ---------- */
const NOMBRES = { cara: ['cara', 'caras'], arista: ['arista', 'aristas'], vertice: ['vértice', 'vértices'] };
const estado = { solido: 'cubo', modo: 'cara', indice: 0, visitados: new Set(), comprobado: false };
let S = construir('cubo'); let objetos = null;
const total = () => ({ cara: S.caras.length, arista: S.aristas.length, vertice: S.vertices.length })[estado.modo];

const selector = $('selector-solido');
for (const id of ORDEN_SOLIDOS) {
  const b = document.createElement('button'); b.type = 'button'; b.dataset.solido = id; b.textContent = construir(id).nombre;
  b.setAttribute('aria-pressed', String(id === estado.solido)); b.addEventListener('click', () => elegirSolido(id)); selector.append(b);
}

function dibujarSolido() {
  const v = visores.elementos; if (!v) return;
  vaciar(v.grupo); objetos = { caras: [], aristas: [], vertices: [], numeros: [] };
  const transparente = $('transparente').checked;
  const c0 = S.vertices.reduce((s, p) => s.map((x, i) => x + p.posicion[i] / S.vertices.length), [0, 0, 0]);
  for (const c of S.caras) {
    const m = poligono(c.indices.map((i) => S.vertices[i].posicion), COLOR.cara, transparente ? { transparent: true, opacity: 0.3, depthWrite: false } : {});
    objetos.caras.push(m); v.grupo.add(m);
  }
  for (const e of S.aristas) { const m = barra(0.2, COLOR.arista); colocarBarra(m, S.vertices[e.a].posicion, S.vertices[e.b].posicion); objetos.aristas.push(m); v.grupo.add(m); }
  S.vertices.forEach((p, i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 14), new THREE.MeshStandardMaterial({ color: COLOR.arista, roughness: 0.5 }));
    m.position.set(...p.posicion); objetos.vertices.push(m); v.grupo.add(m);
    const n = etiqueta(String(i + 1)); const fuera = new THREE.Vector3(...p.posicion).sub(new THREE.Vector3(...c0)).normalize().multiplyScalar(1.6);
    n.position.set(...p.posicion).add(fuera); n.scale.set(1.9, 1.9, 1); n.visible = $('numeros').checked; objetos.numeros.push(n); v.grupo.add(n);
  });
  const alto = S.dimensiones[1], ancho = Math.max(...S.dimensiones);
  v.encuadrar([0, alto * 0.42, 0], ancho * 3.7);
}

function resaltar() {
  const { modo, indice } = estado;
  if (objetos) {
    objetos.caras.forEach((m, i) => m.material.color.setHex(modo === 'cara' && i === indice ? COLOR.caraActiva : COLOR.cara));
    objetos.aristas.forEach((m, i) => { const act = modo === 'arista' && i === indice; m.material.color.setHex(act ? COLOR.activa : COLOR.arista); m.userData.radio = act ? 0.42 : 0.2; });
    S.aristas.forEach((e, i) => colocarBarra(objetos.aristas[i], S.vertices[e.a].posicion, S.vertices[e.b].posicion));
    objetos.vertices.forEach((m, i) => { const act = modo === 'vertice' && i === indice; m.material.color.setHex(act ? COLOR.activa : COLOR.arista); m.scale.setScalar(act ? 2 : 1); });
    visores.elementos.render();
  }
  estado.visitados.add(indice);
  const n = total(), [sing, plur] = NOMBRES[modo];
  const conTotal = estado.comprobado || estado.visitados.size === n;
  $('descripcion-elemento').textContent = describir(S, modo, indice, conTotal);
  $('progreso').textContent = estado.visitados.size === n
    ? `Has recorrido las ${n} ${plur}. Compara este número con tu predicción.`
    : `Llevas ${estado.visitados.size} ${estado.visitados.size === 1 ? sing : plur} distint${modo === 'vertice' ? 'o' : 'a'}${estado.visitados.size === 1 ? '' : 's'}.`;
  $('lienzo-elementos').setAttribute('aria-label', `${S.nombre} en tres dimensiones; resaltado: ${sing} ${indice + 1}.`);
  avisoOculto();
}

/* Aviso cuando el elemento resaltado queda en la parte trasera y las caras son opacas. */
function avisoOculto() {
  const v = visores.elementos, aviso = $('aviso-oculto'); if (!v || !aviso) return;
  const cam = v.camara.position, frente = (ci) => { const c = S.caras[ci]; return c.normal[0] * (cam.x - c.centro[0]) + c.normal[1] * (cam.y - c.centro[1]) + c.normal[2] * (cam.z - c.centro[2]) > 0; };
  const { modo, indice } = estado;
  if (indice >= total()) return;
  const visible = modo === 'cara' ? frente(indice) : modo === 'arista' ? S.aristas[indice].caras.some(frente) : S.vertices[indice].caras.some(frente);
  const texto = (!visible && !$('transparente').checked) ? 'El elemento resaltado queda en la parte de atrás: gira el sólido o activa la transparencia para verlo.' : '';
  if (aviso.textContent !== texto) aviso.textContent = texto;
}
if (visores.elementos) visores.elementos.alRenderizar = avisoOculto;

function reiniciarRecorrido() {
  estado.indice = 0; estado.visitados = new Set(); estado.comprobado = false;
  $('nombre-elemento').textContent = NOMBRES[estado.modo][1]; $('prediccion').value = ''; $('feedback-prediccion').textContent = ''; $('feedback-prediccion').className = 'feedback';
  resaltar();
}
function elegirSolido(id) {
  estado.solido = id; S = construir(id);
  selector.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.solido === id)));
  $('euler').textContent = `${S.nombre}: ${S.vertices.length} − ${S.aristas.length} + ${S.caras.length} = ${euler(S)}.`;
  dibujarSolido(); reiniciarRecorrido();
}
document.querySelectorAll('[data-modo]').forEach((b) => b.addEventListener('click', () => {
  estado.modo = b.dataset.modo; document.querySelectorAll('[data-modo]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); reiniciarRecorrido();
}));
$('anterior').addEventListener('click', () => { estado.indice = (estado.indice + total() - 1) % total(); resaltar(); });
$('siguiente').addEventListener('click', () => { estado.indice = (estado.indice + 1) % total(); resaltar(); });
$('comprobar-prediccion').addEventListener('click', () => {
  const f = $('feedback-prediccion'), v = $('prediccion').value.trim(), n = total(), plur = NOMBRES[estado.modo][1];
  if (v === '' || !Number.isInteger(Number(v))) { f.textContent = 'Escribe primero un número entero.'; f.className = 'feedback revisar'; return; }
  estado.comprobado = true;
  if (Number(v) === n) { f.textContent = `Correcto: el ${S.nombre.toLowerCase()} tiene ${n} ${plur}.`; f.className = 'feedback bien'; }
  else { f.textContent = `Tiene ${n} ${plur}, no ${v}. Recórrelas con «Siguiente» para ver cuáles se te escapaban; fíjate en las que quedan detrás.`; f.className = 'feedback revisar'; }
  resaltar();
});
$('transparente').addEventListener('change', () => { dibujarSolido(); resaltar(); avisoOculto(); });
$('numeros').addEventListener('change', () => { objetos?.numeros.forEach((n) => { n.visible = $('numeros').checked; }); visores.elementos?.render(); });

/* ---------- 2 · plegado del cubo ---------- */
const L = 5; // cm por cuadrado, como la plantilla recortable de H4
const a3 = ([x, y, z]) => [x * L, z * L, -y * L];
let plegado = null;
function construirPlegado() {
  const v = visores.plegado; if (!v) return;
  plegado = CARAS.map((c) => {
    const malla = poligono([[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], new THREE.Color(c.color).getHex());
    const bordes = [0, 1, 2, 3].map(() => barra(0.12, COLOR.arista));
    // Una letra por cada lado de la cara: plana se ve la superior; cerrada, la exterior.
    const letras = [0, 1].map(() => { const l = etiqueta(c.id, '#ffffff', '#163344'); l.scale.set(1.8, 1.8, 1); l.material.depthTest = true; return l; });
    v.grupo.add(malla, ...bordes, ...letras); return { id: c.id, malla, bordes, letras };
  });
}
function actualizarPlegado(fr) {
  const p = Math.round(fr * 100); $('valor-plegado').textContent = `${p} %`; $('control-plegado').value = String(p);
  $('descripcion-plegado').textContent = p === 0 ? 'Desarrollo plano: seis cuadrados unidos por cinco bisagras. A es la base y permanece fija.'
    : p === 100 ? 'Cubo cerrado: 6 caras, 12 aristas y 8 vértices. Gira el modelo: la cara F ha quedado enfrente de A; B enfrente de C y D enfrente de E.'
    : `Plegado al ${p} %: las caras giran sobre sus bisagras sin deformarse; cada cuadrado conserva sus lados de 5 cm.`;
  $('lienzo-plegado').setAttribute('aria-label', p === 0 ? 'Desarrollo plano del cubo, sin plegar' : p === 100 ? 'Cubo cerrado formado por las caras A a F' : `Desarrollo del cubo plegado al ${p} %`);
  if (!plegado) return;
  const caras = carasEn(fr);
  caras.forEach((c, i) => {
    const pts = c.vertices.map(a3), o = plegado[i];
    const pos = o.malla.geometry.attributes.position;
    [pts[0], pts[1], pts[2], pts[0], pts[2], pts[3]].forEach((q, k) => pos.setXYZ(k, ...q));
    pos.needsUpdate = true; o.malla.geometry.computeVertexNormals(); o.malla.geometry.computeBoundingSphere();
    o.bordes.forEach((b, k) => colocarBarra(b, pts[k], pts[(k + 1) % 4]));
    const cen = pts.reduce((s, q) => s.map((x, j) => x + q[j] / 4), [0, 0, 0]);
    const n = new THREE.Vector3(...pts[1]).sub(new THREE.Vector3(...pts[0])).cross(new THREE.Vector3(...pts[3]).sub(new THREE.Vector3(...pts[0]))).normalize();
    o.letras[0].position.set(...cen).addScaledVector(n, 0.4); o.letras[1].position.set(...cen).addScaledVector(n, -0.4);
  });
  visores.plegado.render();
}
let animacion = null;
function irA(destino) {
  cancelAnimationFrame(animacion);
  const inicio = Number($('control-plegado').value) / 100;
  if (reducido || !plegado) { actualizarPlegado(destino); return; }
  const t0 = performance.now(), dur = 700;
  const paso = (t) => { const k = Math.min(1, (t - t0) / dur); actualizarPlegado(inicio + (destino - inicio) * (1 - (1 - k) ** 3)); if (k < 1) animacion = requestAnimationFrame(paso); };
  animacion = requestAnimationFrame(paso);
}
$('control-plegado').addEventListener('input', (e) => { cancelAnimationFrame(animacion); actualizarPlegado(Number(e.target.value) / 100); });
document.querySelectorAll('[data-plegar]').forEach((b) => b.addEventListener('click', () => irA(Number(b.dataset.plegar) / 100)));

/* ---------- 3 · altura, arista lateral y altura de una cara ---------- */
const M = medidasPiramide(6, 10);
$('long-altura').textContent = `${formatear(M.altura)} cm`;
$('long-arista').textContent = `≈ ${formatear(M.aristaLateral)} cm`;
$('long-cara').textContent = `≈ ${formatear(M.alturaCara)} cm`;
const segmentos = {};
function construirAlturas() {
  const v = visores.alturas; if (!v) return;
  const { base, cuspide, pieAltura, medioLado } = M.vertices;
  for (let k = 0; k < 4; k++) v.grupo.add(poligono([base[k], base[(k + 1) % 4], cuspide], COLOR.cara, { transparent: true, opacity: 0.28, depthWrite: false }));
  v.grupo.add(poligono(base, 0xb9d8e0, { transparent: true, opacity: 0.45, depthWrite: false }));
  for (let k = 0; k < 4; k++) { const b1 = barra(0.07, COLOR.arista); colocarBarra(b1, base[k], base[(k + 1) % 4]); const b2 = barra(0.07, COLOR.arista); colocarBarra(b2, base[k], cuspide); v.grupo.add(b1, b2); }
  const g = (nombre) => { const grp = new THREE.Group(); segmentos[nombre] = grp; v.grupo.add(grp); return grp; };
  // altura: continua + ángulo recto en el pie
  const ga = g('altura'); const h = barra(0.16, COLOR.altura); colocarBarra(h, pieAltura, cuspide); ga.add(h);
  const r = 0.7; [[[0, r, 0], [r, r, 0]], [[r, r, 0], [r, 0, 0]]].forEach(([p, q]) => { const b = barra(0.06, COLOR.altura); colocarBarra(b, p, q); ga.add(b); });
  // arista lateral: discontinua
  const gl = g('arista'); const A = new THREE.Vector3(...cuspide), Bv = new THREE.Vector3(...base[2]);
  for (let k = 0; k < 14; k += 2) { const b = barra(0.16, COLOR.aristaLat); colocarBarra(b, A.clone().lerp(Bv, k / 14).toArray(), A.clone().lerp(Bv, (k + 1) / 14).toArray()); gl.add(b); }
  // altura de una cara: punteada
  const gc = g('cara'); const C = new THREE.Vector3(...medioLado);
  for (let k = 0; k <= 20; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), new THREE.MeshStandardMaterial({ color: COLOR.alturaCara })); s.position.copy(A.clone().lerp(C, k / 20)); gc.add(s); }
}
function actualizarAlturas() {
  const vis = { altura: $('ver-altura').checked, arista: $('ver-arista').checked, cara: $('ver-cara').checked };
  Object.entries(vis).forEach(([k, on]) => { if (segmentos[k]) segmentos[k].visible = on; });
  const nombres = { altura: 'altura perpendicular', arista: 'arista lateral', cara: 'altura de una cara' };
  const activos = Object.keys(vis).filter((k) => vis[k]).map((k) => nombres[k]);
  $('lienzo-alturas').setAttribute('aria-label', `Pirámide cuadrangular transparente de 6 cm de lado y 10 cm de altura. Segmentos visibles: ${activos.length ? activos.join(', ') : 'ninguno'}.`);
  visores.alturas?.render();
}
['ver-altura', 'ver-arista', 'ver-cara'].forEach((id) => $(id).addEventListener('change', actualizarAlturas));
$('comprobar-orden').addEventListener('click', () => {
  const r = document.querySelector('input[name=orden]:checked'), f = $('feedback-orden');
  if (!r) { f.textContent = 'Elige primero una opción.'; f.className = 'feedback revisar'; return; }
  if (r.value === 'a') { f.textContent = `Correcto: ${formatear(M.altura)} cm < ${formatear(M.alturaCara)} cm < ${formatear(M.aristaLateral)} cm. La altura es la distancia más corta desde la cúspide hasta la base.`; f.className = 'feedback bien'; }
  else { f.textContent = 'Activa los tres segmentos y compara sus longitudes. Pista: la altura cae en vertical hasta el centro de la base; los otros dos segmentos van inclinados.'; f.className = 'feedback revisar'; }
});

/* ---------- arranque ---------- */
elegirSolido('cubo');
construirPlegado(); actualizarPlegado(0);
construirAlturas(); actualizarAlturas();
document.documentElement.dataset.listo = 'si';
