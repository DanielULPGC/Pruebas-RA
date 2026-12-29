// P4.4-H6 · Núcleo de datos y cálculo de «El granero del escriba» (Conocimiento del Medio, 4.º).
// Módulo puro: sin DOM, sin red y sin almacenamiento. Se prueba en Node (PRUEBAS/test_h6_granero.mjs).

/** Codo de referencia en metros. Valor redondeado: la medida del codo varió según época y lugar. */
export const CODO_M = 0.525;
/** Estatura orientativa de la columna azul de referencia (m). */
export const NINO_M = 1.3;

/**
 * Fuentes de la línea del tiempo. `orden` es un año aproximado (negativo = antes de Cristo) que solo
 * sirve para ordenar; la fecha que se muestra es siempre `fecha`, con su prudencia.
 */
export const LINEA_TIEMPO = [
  {
    id: 'reisner', orden: -1950,
    titulo: 'Papiros Reisner',
    fecha: 'Siglo XX a. C. (reinado de Senusret I)',
    lugar: 'Naga ed-Deir (Egipto)',
    que: 'Cuentas de una obra: tablas con largo, ancho, alto y volumen, y registros del trabajo.',
  },
  {
    id: 'rhind', orden: -1550,
    titulo: 'Papiro Rhind (o de Ahmes)',
    fecha: 'Hacia 1550 a. C. (copia de un original más antiguo)',
    lugar: 'Tebas (Egipto)',
    que: 'Problemas para aprender a calcular: panes, raciones, campos y graneros.',
  },
  {
    id: 'mper', orden: 75,
    titulo: 'Papiro griego MPER N.S. 1.1',
    fecha: 'Hacia la segunda mitad del siglo I d. C. (datación aproximada)',
    lugar: 'Egipto romano',
    que: 'Problemas de geometría con dibujos rotulados: es el papiro del «Taller del escriba».',
  },
  {
    id: 'psi', orden: 300,
    titulo: 'Papiro griego PSI III 186',
    fecha: 'Siglos III-IV d. C. (por el tipo de letra)',
    lugar: 'Probablemente Oxirrinco (Egipto romano)',
    que: 'Un problema sobre un granero redondo, con su dibujo.',
  },
  {
    id: 'valeron', orden: 1300,
    titulo: 'Cenobio de Valerón',
    fecha: 'Siglos XII-XV d. C. (dataciones publicadas)',
    lugar: 'Santa María de Guía (Gran Canaria)',
    que: 'Granero colectivo de la sociedad indígena de Gran Canaria, con silos excavados en la roca.',
  },
];

/** Orden inicial desordenado (fijo, para que la actividad sea reproducible). */
export const ORDEN_INICIAL = ['mper', 'valeron', 'rhind', 'psi', 'reisner'];

export function ordenCorrecto() {
  return [...LINEA_TIEMPO].sort((a, b) => a.orden - b.orden).map(f => f.id);
}

/** Compara un orden propuesto con el correcto. Devuelve posiciones acertadas y si todo es correcto. */
export function comprobarOrden(propuesto) {
  const bueno = ordenCorrecto();
  if (!Array.isArray(propuesto) || propuesto.length !== bueno.length) return { aciertos: 0, total: bueno.length, correcto: false };
  const aciertos = propuesto.reduce((n, id, i) => n + (id === bueno[i] ? 1 : 0), 0);
  return { aciertos, total: bueno.length, correcto: aciertos === bueno.length };
}

/** Mueve un elemento una posición (−1 arriba, +1 abajo) sin mutar el original. */
export function mover(lista, indice, paso) {
  const j = indice + paso;
  if (indice < 0 || indice >= lista.length || j < 0 || j >= lista.length) return [...lista];
  const copia = [...lista];
  [copia[indice], copia[j]] = [copia[j], copia[indice]];
  return copia;
}

/**
 * Regla del escriba para un granero redondo (papiro Rhind, problema 41, según Chace, 1927):
 * quitar 1/9 del diámetro, multiplicar el resultado por sí mismo y por la altura (codos cúbicos);
 * añadir la mitad para pasar a khar; tomar 1/20 de los khar para obtener centenas de hekat.
 */
export function reglaEscriba(diametro, altura) {
  const lado = diametro - diametro / 9;
  const cuadrado = lado * lado;
  const codosCubicos = cuadrado * altura;
  const khar = codosCubicos + codosCubicos / 2;
  const centenasHekat = khar / 20;
  return { lado, cuadrado, codosCubicos, khar, centenasHekat, hekat: centenasHekat * 100 };
}

/** Volumen de un cilindro con la fórmula actual (codos cúbicos si las medidas están en codos). */
export function volumenCilindroActual(diametro, altura) {
  return Math.PI * (diametro / 2) ** 2 * altura;
}

/** Pasos que el alumnado completa en la actividad 4 (granero de 9 × 10 codos). */
export const PASOS_ESCRIBA = [
  { id: 'p1', texto: 'Quita la novena parte del diámetro: 9\u00a0−\u00a01\u00a0=', esperado: 8 },
  { id: 'p2', texto: 'Multiplica el resultado por sí mismo: 8\u00a0×\u00a08\u00a0=', esperado: 64 },
  { id: 'p3', texto: 'Multiplica por la altura: 64\u00a0×\u00a010\u00a0=', esperado: 640, unidad: 'codos cúbicos' },
  { id: 'p4', texto: 'Añade la mitad (320) para saber cuántos khar de grano caben: 640\u00a0+\u00a0320\u00a0=', esperado: 960, unidad: 'khar' },
];

/** Lee una respuesta numérica escrita por el alumnado (admite espacios y coma decimal). */
export function leerNumero(texto) {
  if (typeof texto !== 'string') return NaN;
  const limpio = texto.trim().replace(/\s+/g, '').replace(',', '.');
  if (!/^-?\d+(\.\d+)?$/.test(limpio)) return NaN;
  return Number(limpio);
}

export function comprobarPaso(id, texto) {
  const paso = PASOS_ESCRIBA.find(p => p.id === id);
  if (!paso) return { valido: false, correcto: false };
  const n = leerNumero(texto);
  if (Number.isNaN(n)) return { valido: false, correcto: false };
  return { valido: true, correcto: n === paso.esperado };
}

/** Medidas del granero de Rhind 41 en metros (con el codo de referencia). */
export function medidasGraneroM(codo = CODO_M) {
  return { diametro: 9 * codo, altura: 10 * codo, codo };
}

/** Cuántas columnas de 1,30 m apiladas alcanzan (redondeando al entero más próximo) la altura del granero. */
export function columnasHastaArriba(codo = CODO_M, nino = NINO_M) {
  return Math.round((10 * codo) / nino);
}

/** Preguntas de opción múltiple. `correcta` es el id de la opción defendible; `porque` explica la razón. */
export const PREGUNTAS = {
  tipoFuente: {
    enunciado: '¿Qué tipo de fuente histórica es un papiro con problemas escritos?',
    opciones: [
      { id: 'escrita', texto: 'Una fuente escrita' },
      { id: 'oral', texto: 'Una fuente oral' },
      { id: 'edificio', texto: 'Un edificio antiguo' },
    ],
    correcta: 'escrita',
    porque: 'Es una fuente escrita. Como hoy se guarda en un museo, también es una pieza museística.',
  },
  paraQue: {
    enunciado: '¿Para qué crees que un escriba necesitaba saber cuánto grano cabía en un granero?',
    opciones: [
      { id: 'controlar', texto: 'Para controlar el alimento guardado y poder repartirlo' },
      { id: 'decorar', texto: 'Para decidir cómo decorar el granero' },
      { id: 'construir', texto: 'Para saber cuántas piedras hacían falta' },
    ],
    correcta: 'controlar',
    porque: 'Es la respuesta mejor apoyada: en los papiros matemáticos egipcios abundan los problemas de panes, cerveza y raciones. Aun así, es una inferencia: el papiro no lo dice con esas palabras.',
  },
  distancia: {
    enunciado: 'Más o menos, ¿cuántos años separan el papiro Rhind (hacia 1550 a. C.) del papiro griego MPER (hacia el año 75 d. C.)?',
    opciones: [
      { id: '160', texto: 'Unos 160 años' },
      { id: '1600', texto: 'Unos 1600 años' },
      { id: '16000', texto: 'Unos 16 000 años' },
    ],
    correcta: '1600',
    porque: 'Unos 1600 años: 1550 años hasta el comienzo de nuestra era y unos 75 más. Son dos épocas, dos lenguas y dos escrituras diferentes.',
  },
  simultaneo: {
    enunciado: '¿Se usaba el Cenobio de Valerón al mismo tiempo que se escribían estos papiros?',
    opciones: [
      { id: 'si', texto: 'Sí, en la misma época' },
      { id: 'no', texto: 'No, muchos siglos después' },
      { id: 'antes', texto: 'No, mucho antes' },
    ],
    correcta: 'no',
    porque: 'No. El papiro más moderno de este taller es de los siglos III-IV; el Cenobio se usó entre los siglos XII y XV. Son sociedades distintas que resolvieron la misma necesidad, guardar alimento, de formas diferentes.',
  },
};

export function comprobarPregunta(clave, opcion) {
  const p = PREGUNTAS[clave];
  if (!p) return { valida: false, correcta: false, porque: '' };
  if (!p.opciones.some(o => o.id === opcion)) return { valida: false, correcta: false, porque: '' };
  return { valida: true, correcta: opcion === p.correcta, porque: p.porque };
}

/** Modelos del visor RA. `ar` indica si se ofrece «Ver en mi entorno»; `lugar` orienta el uso. */
export const MODELOS = {
  codo: {
    glb: 'modelos_glb_h6/granero_codo_cubico.glb', ar: true, lugar: 'aula',
    titulo: 'Un codo cúbico',
    alt: 'Cubo de un codo de arista, unos 52 centímetros, de color arena',
    texto: 'Cubo de 1 codo de arista (unos 52 cm). Es la unidad con la que el escriba midió el volumen: en el granero caben 640 cubos como este, según su cálculo.',
  },
  rhind: {
    glb: 'modelos_glb_h6/granero_cilindro_rhind41.glb', ar: true, lugar: 'patio',
    titulo: 'El granero del problema 41',
    alt: 'Granero cilíndrico de unos 4,7 metros de diámetro y 5,25 de altura, junto a una columna azul de 1,30 metros',
    texto: 'Cilindro de 9 codos de diámetro y 10 de altura (unos 4,7 m × 5,25 m), con las medidas del problema 41. La columna azul mide 1,30 m, como un niño o una niña de tu edad. Necesitas el patio: no cabe en el aula.',
  },
  colmena: {
    glb: 'modelos_glb_h6/granero_colmena_generico.glb', ar: true, lugar: 'patio',
    titulo: 'Forma de colmena (genérica)',
    alt: 'Granero genérico con base plana, paredes abombadas y cúpula, junto a una columna azul de 1,30 metros',
    texto: 'Forma genérica de elaboración propia, con la misma altura y anchura que el cilindro. No reconstruye ningún granero real. Sirve para pensar: si el granero tenía esta forma, ¿por qué el escriba lo calculó como un cilindro?',
  },
};
