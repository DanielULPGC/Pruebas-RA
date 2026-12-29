// P4.5.4-C · módulo H6 · Interfaz de «El granero del escriba». Sin red, sin almacenamiento y sin cámara propia:
// la RA la gestiona model-viewer con el visor del sistema, solo al pulsar «Ver en mi entorno».
import {
  LINEA_TIEMPO, ORDEN_INICIAL, comprobarOrden, mover, PASOS_ESCRIBA, comprobarPaso,
  PREGUNTAS, comprobarPregunta, MODELOS, columnasHastaArriba, leerNumero,
} from './granero-datos.mjs';

const $ = id => document.getElementById(id);
const porId = Object.fromEntries(LINEA_TIEMPO.map(f => [f.id, f]));
let orden = [...ORDEN_INICIAL];
const registro = { orden: 'sin comprobar', preguntas: {}, pasos: {}, columnas: '' };

// ---------------------------------------------------------------- 1. Línea del tiempo
function pintarTiempo(foco) {
  const ol = $('lista-tiempo');
  ol.replaceChildren();
  orden.forEach((id, i) => {
    const f = porId[id];
    const li = document.createElement('li');
    li.className = 'tarjeta';
    li.dataset.id = id;
    li.innerHTML = `<span class="num" aria-hidden="true">${i + 1}</span>
      <div><h3></h3><p class="fecha"></p><p class="que"></p></div>
      <div class="mover"><button type="button" data-paso="-1">Subir</button><button type="button" data-paso="1">Bajar</button></div>`;
    li.querySelector('h3').textContent = f.titulo;
    li.querySelector('.fecha').textContent = `${f.fecha} · ${f.lugar}`;
    li.querySelector('.que').textContent = f.que;
    const [sub, baj] = li.querySelectorAll('button');
    sub.setAttribute('aria-label', `Subir «${f.titulo}» (ahora en la posición ${i + 1})`);
    baj.setAttribute('aria-label', `Bajar «${f.titulo}» (ahora en la posición ${i + 1})`);
    sub.disabled = i === 0;
    baj.disabled = i === orden.length - 1;
    for (const b of [sub, baj]) {
      b.addEventListener('click', () => {
        const paso = Number(b.dataset.paso);
        orden = mover(orden, i, paso);
        $('resultado-orden').hidden = true;
        pintarTiempo({ id, paso });
      });
    }
    ol.append(li);
  });
  if (foco) {  // mantener el foco en la tarjeta movida para el teclado y los lectores de pantalla
    const li = ol.querySelector(`[data-id="${foco.id}"]`);
    const b = li && (li.querySelector(`[data-paso="${foco.paso}"]:not(:disabled)`) || li.querySelector('button:not(:disabled)'));
    if (b) b.focus();
  }
}

$('comprobar-orden').addEventListener('click', () => {
  const r = comprobarOrden(orden);
  const out = $('resultado-orden');
  out.hidden = false;
  out.classList.toggle('error', !r.correcto);
  out.textContent = r.correcto
    ? '¡Correcto! De lo más antiguo a lo más reciente: Reisner, Rhind, MPER, PSI III 186 y Valerón. Entre el primero y el último pasan más de 3000 años.'
    : `Hay ${r.aciertos} de ${r.total} en su sitio. Fíjate bien: en las fechas a. C., cuanto mayor es el número, más antigua es la fuente.`;
  document.querySelectorAll('#lista-tiempo .tarjeta').forEach(li => li.classList.toggle('bien', r.correcto));
  registro.orden = r.correcto ? 'correcto' : `${r.aciertos}/${r.total}`;
});
$('reiniciar-orden').addEventListener('click', () => {
  orden = [...ORDEN_INICIAL];
  $('resultado-orden').hidden = true;
  pintarTiempo();
});

// ---------------------------------------------------------------- Preguntas de opción múltiple
document.querySelectorAll('[data-pregunta]').forEach(cont => {
  const clave = cont.dataset.pregunta;
  const p = PREGUNTAS[clave];
  const fs = document.createElement('fieldset');
  const lg = document.createElement('legend');
  lg.textContent = p.enunciado;
  fs.append(lg);
  for (const o of p.opciones) {
    const l = document.createElement('label');
    const inp = document.createElement('input');
    inp.type = 'radio'; inp.name = 'p-' + clave; inp.value = o.id;
    l.append(inp, document.createTextNode(o.texto));
    fs.append(l);
  }
  const acc = document.createElement('div'); acc.className = 'actions';
  const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Comprobar';
  b.setAttribute('aria-label', 'Comprobar: ' + p.enunciado);
  acc.append(b);
  const fb = document.createElement('p'); fb.className = 'feedback'; fb.hidden = true;
  fb.setAttribute('role', 'status'); fb.setAttribute('aria-live', 'polite');
  b.addEventListener('click', () => {
    const marcada = fs.querySelector('input:checked');
    fb.hidden = false;
    if (!marcada) { fb.classList.add('error'); fb.textContent = 'Elige primero una respuesta.'; return; }
    const r = comprobarPregunta(clave, marcada.value);
    fb.classList.toggle('error', !r.correcta);
    fb.textContent = (r.correcta ? 'Bien pensado. ' : 'Revísalo. ') + r.porque;
    registro.preguntas[clave] = r.correcta ? 'correcta' : 'revisar';
  });
  cont.append(fs, acc, fb);
});

// ---------------------------------------------------------------- 3. Visor y RA
const visor = $('visor-granero');
function elegirModelo(clave) {
  const m = MODELOS[clave];
  if (!m) return;
  document.querySelectorAll('[data-modelo]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.modelo === clave)));
  visor.setAttribute('src', m.glb);
  visor.setAttribute('alt', m.alt);
  visor.setAttribute('camera-orbit', clave === 'codo' ? '35deg 70deg auto' : '30deg 75deg auto');
  $('titulo-modelo').textContent = m.titulo;
  $('texto-modelo').textContent = m.texto;
  $('lugar-modelo').textContent = 'Para usar en: ' + (m.lugar === 'aula' ? 'el aula' : 'el patio (necesita mucho espacio libre)');
}
document.querySelectorAll('[data-modelo]').forEach(b => b.addEventListener('click', () => elegirModelo(b.dataset.modelo)));
elegirModelo('codo');

$('comprobar-columnas').addEventListener('click', () => {
  const n = leerNumero($('columnas').value);
  const out = $('res-columnas');
  out.hidden = false;
  const esperado = columnasHastaArriba();
  registro.columnas = $('columnas').value.trim();
  if (Number.isNaN(n)) { out.classList.add('error'); out.textContent = 'Escribe un número.'; return; }
  const bien = n === esperado;
  out.classList.toggle('error', !bien);
  out.textContent = bien
    ? `Sí: unas ${esperado} columnas. El granero mide unos 5,25 m de alto y cada columna 1,30 m.`
    : `Casi. Piensa: el granero mide unos 5,25 m de alto y cada columna 1,30 m. ¿Cuántas veces cabe 1,30 en 5,25, más o menos?`;
});

// ---------------------------------------------------------------- 4. Pasos del escriba
const ol = $('pasos');
for (const p of PASOS_ESCRIBA) {
  const li = document.createElement('li');
  const id = 'paso-' + p.id;
  li.innerHTML = `<label for="${id}"></label><div class="fila"><input id="${id}" inputmode="numeric" autocomplete="off"><span class="unidad"></span><button type="button">Comprobar</button><span class="estado" role="status" aria-live="polite"></span></div>`;
  li.querySelector('label').textContent = p.texto;
  li.querySelector('.unidad').textContent = p.unidad || '';
  const b = li.querySelector('button');
  b.setAttribute('aria-label', 'Comprobar el paso ' + (PASOS_ESCRIBA.indexOf(p) + 1));
  b.addEventListener('click', () => {
    const r = comprobarPaso(p.id, li.querySelector('input').value);
    const est = li.querySelector('.estado');
    est.className = 'estado ' + (r.correcto ? 'ok' : 'ko');
    est.textContent = !r.valido ? 'Escribe un número.' : r.correcto ? '✓ Correcto' : 'Revisa la operación';
    registro.pasos[p.id] = r.correcto ? 'correcto' : 'revisar';
    const hechos = PASOS_ESCRIBA.filter(q => registro.pasos[q.id] === 'correcto').length;
    if (hechos === PASOS_ESCRIBA.length) {
      $('res-pasos').hidden = false;
      $('res-pasos').textContent = '¡Lo has calculado como el escriba! En el granero caben 640 codos cúbicos: 640 cubos como el del visor. Y 960 khar de grano.';
    }
  });
  ol.append(li);
}

// ---------------------------------------------------------------- 7. Cuaderno (sin almacenamiento)
const CAMPOS = [['otra-fuente', 'Otra fuente que buscaría'], ['comparacion', 'Egipto y Valerón: parecidos y diferencias'], ['aprendido', 'Lo que he aprendido']];
function textoCuaderno() {
  const l = ['CUADERNO · ¿Cuánto grano cabe? El granero del escriba (P4.5.4-C · módulo H6)', ''];
  l.push('Orden de las fuentes: ' + registro.orden);
  for (const [k, v] of Object.entries(registro.preguntas)) l.push(`Pregunta «${k}»: ${v}`);
  for (const [k, v] of Object.entries(registro.pasos)) l.push(`Cálculo ${k}: ${v}`);
  if (registro.columnas) l.push('Estimación de columnas: ' + registro.columnas);
  l.push('');
  for (const [id, et] of CAMPOS) l.push(et + ':', $(id).value.trim() || '(sin respuesta)', '');
  return l.join('\n');
}
$('descargar').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([textoCuaderno()], { type: 'text/plain;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = 'cuaderno-granero.txt';
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  $('mensaje-cuaderno').textContent = 'Cuaderno descargado en este dispositivo.';
});
$('mostrar-texto').addEventListener('click', () => {
  $('texto-copiable').value = textoCuaderno();
  $('copia-panel').hidden = false;
  $('texto-copiable').focus();
});
$('borrar').addEventListener('click', () => {
  for (const [id] of CAMPOS) $(id).value = '';
  $('copia-panel').hidden = true;
  $('mensaje-cuaderno').textContent = 'Notas borradas.';
});

pintarTiempo();
