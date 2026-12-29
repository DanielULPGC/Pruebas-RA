// P4.4-H6 · Pruebas del núcleo de «El granero del escriba» (Node, sin navegador).
import * as G from '../../granero-datos.mjs';
let n = 0; const fallos = [];
const ok = (c, m) => { n++; if (!c) fallos.push(m); };
const cerca = (a, b, t = 1e-9) => Math.abs(a - b) <= t;

// Regla del escriba (Rhind 41, Chace 1927, p. 86): 9 → 8 → 64 → 640 codos cúbicos → 960 khar → 48 centenas → 4800 hekat
const r = G.reglaEscriba(9, 10);
ok(r.lado === 8, 'lado 8'); ok(r.cuadrado === 64, 'cuadrado 64'); ok(r.codosCubicos === 640, '640 codos cúbicos');
ok(r.khar === 960, '960 khar'); ok(r.centenasHekat === 48, '48 centenas de hekat'); ok(r.hekat === 4800, '4800 hekat');
// Rhind 42 (d = 10, h = 10): 10 − 10/9 = 8 + 8/9; al cuadrado por 10 = 6400000/8100 ≈ 790,12 (Chace: 790 1/18 1/27 1/54 1/81)
const r42 = G.reglaEscriba(10, 10);
ok(cerca(r42.codosCubicos, 790 + 1 / 18 + 1 / 27 + 1 / 54 + 1 / 81, 1e-9), 'Rhind 42 coincide con la fracción egipcia de Chace');
// Comparación con la fórmula actual
const actual = G.volumenCilindroActual(9, 10);
ok(cerca(actual, 636.17, 0.01), 'volumen actual ≈ 636,17');
ok(Math.abs(640 - actual) / actual < 0.01, 'diferencia relativa < 1 % (la página dice «casi lo mismo»)');
// Pasos
ok(G.PASOS_ESCRIBA.length === 4, 'cuatro pasos');
const esperados = [r.lado, r.cuadrado, r.codosCubicos, r.khar];
G.PASOS_ESCRIBA.forEach((p, i) => ok(p.esperado === esperados[i], `paso ${i + 1} coherente con la regla`));
ok(G.comprobarPaso('p1', '8').correcto, 'p1 correcto'); ok(!G.comprobarPaso('p1', '7').correcto, 'p1 erróneo');
ok(G.comprobarPaso('p3', ' 640 ').correcto, 'admite espacios'); ok(G.comprobarPaso('p3', '6 40').correcto, 'separador de millares con espacio admitido');
ok(G.comprobarPaso('p4', '960,0').correcto, 'admite coma decimal');
ok(!G.comprobarPaso('p2', 'abc').valido, 'texto no válido'); ok(!G.comprobarPaso('p2', '').valido, 'vacío no válido');
ok(!G.comprobarPaso('p9', '1').valido, 'paso inexistente'); ok(Number.isNaN(G.leerNumero(null)), 'null no es número');
ok(Number.isNaN(G.leerNumero('1e3')), 'sin notación científica');
// Línea del tiempo
const bueno = G.ordenCorrecto();
ok(JSON.stringify(bueno) === JSON.stringify(['reisner', 'rhind', 'mper', 'psi', 'valeron']), 'orden cronológico correcto');
ok(G.comprobarOrden(bueno).correcto, 'orden correcto reconocido');
ok(!G.comprobarOrden(G.ORDEN_INICIAL).correcto, 'el orden inicial no está resuelto');
ok(G.comprobarOrden(G.ORDEN_INICIAL).aciertos < 5, 'el orden inicial tiene fallos');
ok(new Set(G.ORDEN_INICIAL).size === 5 && G.ORDEN_INICIAL.every(id => bueno.includes(id)), 'orden inicial es una permutación');
ok(!G.comprobarOrden(['rhind']).correcto && !G.comprobarOrden(null).correcto, 'entradas mal formadas');
ok(JSON.stringify(G.mover(['a', 'b', 'c'], 0, 1)) === '["b","a","c"]', 'mover abajo');
ok(JSON.stringify(G.mover(['a', 'b', 'c'], 0, -1)) === '["a","b","c"]', 'no sube el primero');
ok(JSON.stringify(G.mover(['a', 'b', 'c'], 2, 1)) === '["a","b","c"]', 'no baja el último');
const orig = ['a', 'b']; G.mover(orig, 0, 1); ok(orig[0] === 'a', 'mover no muta');
for (const f of G.LINEA_TIEMPO) ok(f.titulo && f.fecha && f.lugar && f.que, `ficha completa: ${f.id}`);
ok(G.LINEA_TIEMPO.find(f => f.id === 'psi').lugar.startsWith('Probablemente'), 'PSI III 186: procedencia prudente (Kelly, n. 56)');
ok(/aproximada/.test(G.LINEA_TIEMPO.find(f => f.id === 'mper').fecha), 'MPER: datación aproximada');
ok(/XII-XV/.test(G.LINEA_TIEMPO.find(f => f.id === 'valeron').fecha), 'Valerón: siglos XII-XV');
// Coherencia de la pregunta de distancia con los datos
const dist = G.LINEA_TIEMPO.find(f => f.id === 'mper').orden - G.LINEA_TIEMPO.find(f => f.id === 'rhind').orden;
ok(dist > 1500 && dist < 1700 && G.PREGUNTAS.distancia.correcta === '1600', 'distancia Rhind–MPER ≈ 1600 años');
const psi = G.LINEA_TIEMPO.find(f => f.id === 'psi').orden, val = G.LINEA_TIEMPO.find(f => f.id === 'valeron').orden;
ok(val - psi > 800 && G.PREGUNTAS.simultaneo.correcta === 'no', 'Valerón no es simultáneo a los papiros');
// Preguntas
for (const [k, p] of Object.entries(G.PREGUNTAS)) {
  ok(p.opciones.some(o => o.id === p.correcta), `${k}: la correcta existe`);
  ok(new Set(p.opciones.map(o => o.id)).size === p.opciones.length, `${k}: opciones únicas`);
  ok(G.comprobarPregunta(k, p.correcta).correcta, `${k}: correcta reconocida`);
  ok(p.opciones.filter(o => o.id !== p.correcta).every(o => !G.comprobarPregunta(k, o.id).correcta), `${k}: distractores rechazados`);
}
ok(!G.comprobarPregunta('tipoFuente', 'zzz').valida && !G.comprobarPregunta('nada', 'escrita').valida, 'respuestas no válidas');
ok(/inferencia/.test(G.PREGUNTAS.paraQue.porque), 'paraQue declara la inferencia');
// Medidas y modelos
const m = G.medidasGraneroM();
ok(cerca(m.diametro, 4.725) && cerca(m.altura, 5.25), 'medidas en metros con codo de 0,525 m');
ok(G.columnasHastaArriba() === 4, 'cuatro columnas de 1,30 m ≈ 5,25 m');
ok(G.columnasHastaArriba(0.52, 1.3) === 4 && G.columnasHastaArriba(0.53, 1.3) === 4, 'robusto ante la variación del codo');
for (const [k, mo] of Object.entries(G.MODELOS)) {
  ok(mo.glb.startsWith('modelos_glb_h6/') && mo.glb.endsWith('.glb'), `${k}: ruta GLB local`);
  ok(mo.alt.length > 20 && mo.texto.length > 40, `${k}: textos alternativos`);
}
ok(/No reconstruye/.test(G.MODELOS.colmena.texto), 'colmena declarada genérica');
ok(G.MODELOS.codo.lugar === 'aula' && G.MODELOS.rhind.lugar === 'patio', 'lugar de uso coherente con el tamaño');
ok(/640/.test(G.MODELOS.codo.texto), 'el codo cúbico remite a los 640 cubos');
console.log(`H6_GRANERO ${n - fallos.length}/${n}`, fallos.length ? 'FAIL' : 'PASS');
fallos.forEach(x => console.log('FALLA:', x));
process.exit(fallos.length ? 1 : 0);
