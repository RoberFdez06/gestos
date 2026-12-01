// ia.js · IA que aprende tus letras (k vecinos más cercanos, k-NN)
//
// Idea: guardamos ejemplos de cada letra hechos con la mano de verdad.
// Para reconocer una mano nueva buscamos los K ejemplos que más se le
// parecen y gana la letra que más se repite entre ellos.
//
// Para que sirva con cualquier mano:
//  1. Cada mano se gira a una posición estándar (muñeca en el centro,
//     corazón hacia arriba, índice hacia la derecha) y se divide por su tamaño.
//  2. Cada ejemplo se copia varias veces con dedos más largos, más cortos,
//     palma más ancha o más estrecha (aumento de datos).

const K = 7; // vecinos que se miran
const VOTOS_IA = 5; // de esos K, cuántos deben ser la misma letra
const COPIAS = 6; // copias deformadas de cada ejemplo grabado
const NADA = "nada"; // clase para posturas que no son letras

let modelo = { ejemplos: [] }; // { letra, datos: [60 números] }
let modeloAumentado = [];
let umbralDistancia = Infinity;

// ---------- Operaciones con vectores 3D ----------

function v3resta(a, b) { return { x: a.x - b.x, y: a.y - b.y, z: (a.z || 0) - (b.z || 0) }; }
function v3punto(a, b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
function v3escala(a, k) { return { x: a.x * k, y: a.y * k, z: a.z * k }; }
function v3unit(a) { return v3escala(a, 1 / Math.hypot(a.x, a.y, a.z)); }
function v3cruz(a, b) {
  return { x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x };
}

// ---------- Mano a posición estándar ----------

// Devuelve 63 números: los puntos 1 a 20 vistos desde la muñeca 0, con
// el eje y hacia el nudillo del corazón 9 y el eje x hacia el índice 5.
// Todo dividido por el tamaño de la palma (0 a 9).
// zurda = true da la vuelta al eje z para que las dos manos se vean igual.
function normalizar(w, zurda) {
  const o = w[0];
  const tam = Math.hypot(w[9].x - o.x, w[9].y - o.y, (w[9].z || 0) - (o.z || 0));
  const ey = v3unit(v3resta(w[9], o));
  const lado = v3resta(w[5], w[17]);
  const ex = v3unit(v3resta(lado, v3escala(ey, v3punto(lado, ey))));
  let ez = v3cruz(ex, ey);
  if (zurda) ez = v3escala(ez, -1);
  const datos = [];
  for (let i = 1; i <= 20; i++) {
    const d = v3resta(w[i], o);
    datos.push(v3punto(d, ex) / tam, v3punto(d, ey) / tam, v3punto(d, ez) / tam);
  }
  // Hacia dónde apunta la mano en la cámara (arriba, abajo, de lado).
  // Sin esto la N, que apunta abajo, se confundiría con la U, que apunta arriba.
  datos.push(ey.x * 1.5, ey.y * 1.5, ey.z * 1.5);
  return datos;
}

// ---------- Aumento de datos ----------

function azarEntre(a, b) { return a + Math.random() * (b - a); }

// Copia deformada de un ejemplo: palma más ancha o estrecha y cada dedo
// más largo o más corto. Imita manos de otras personas.
function deformar(datos) {
  const d = datos.slice();
  const ancho = azarEntre(0.85, 1.15);
  for (let i = 0; i < 20; i++) d[i * 3] *= ancho; // eje x = ancho de la palma
  // dedos: [nudillo, punta] con índices de punto 1..20 (base del pulgar 1)
  const dedos = [[1, 4], [5, 8], [9, 12], [13, 16], [17, 20]];
  for (const [base, punta] of dedos) {
    const f = azarEntre(0.85, 1.15);
    const b = (base - 1) * 3;
    for (let j = base + 1; j <= punta; j++) {
      const k = (j - 1) * 3;
      for (let c = 0; c < 3; c++) d[k + c] = d[b + c] + f * (d[k + c] - d[b + c]);
    }
  }
  for (let i = 0; i < d.length; i++) d[i] += (Math.random() - 0.5) * 0.02; // temblor
  return d;
}

function distanciaDatos(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2;
  return Math.sqrt(s);
}

// Prepara el modelo: crea las copias y calcula hasta qué distancia
// una mano se parece lo bastante a algún ejemplo.
function prepararModelo() {
  modeloAumentado = [];
  for (const e of modelo.ejemplos) {
    modeloAumentado.push(e);
    for (let i = 0; i < COPIAS; i++) modeloAumentado.push({ letra: e.letra, datos: deformar(e.datos) });
  }
  // Umbral: distancia típica de cada ejemplo a su vecino de la misma letra
  const ds = [];
  for (const e of modelo.ejemplos) {
    let mejor = Infinity;
    for (const o of modelo.ejemplos) {
      if (o !== e && o.letra === e.letra) mejor = Math.min(mejor, distanciaDatos(e.datos, o.datos));
    }
    if (mejor < Infinity) ds.push(mejor);
  }
  ds.sort((a, b) => a - b);
  umbralDistancia = ds.length ? Math.max(0.25, ds[Math.floor(ds.length * 0.95)] * 2.5) : Infinity;
}

function hayModelo() {
  return modelo.ejemplos.some((e) => e.letra !== NADA);
}

// ---------- Reconocer ----------

// Devuelve la letra, NADA o null si no está segura.
function reconocerIA(w, zurda) {
  if (!hayModelo()) return null;
  const x = normalizar(w, zurda);
  const vecinos = modeloAumentado
    .map((e) => ({ letra: e.letra, d: distanciaDatos(x, e.datos) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, K);
  if (vecinos[0].d > umbralDistancia) return null; // no se parece a nada grabado
  const cuenta = {};
  for (const v of vecinos) cuenta[v.letra] = (cuenta[v.letra] || 0) + 1;
  for (const l in cuenta) if (cuenta[l] >= VOTOS_IA) return l === NADA ? null : l;
  return null;
}

// ---------- Guardar y cargar ----------

function anadirEjemplo(letra, w, zurda) {
  const datos = normalizar(w, zurda).map((n) => Math.round(n * 1000) / 1000);
  modelo.ejemplos.push({ letra, datos });
}

function borrarLetra(letra) {
  modelo.ejemplos = modelo.ejemplos.filter((e) => e.letra !== letra);
  prepararModelo();
}

function contarEjemplos() {
  const c = {};
  for (const e of modelo.ejemplos) c[e.letra] = (c[e.letra] || 0) + 1;
  return c;
}

const TAM_DATOS = 63; // números por ejemplo

function cargarModelo(json) {
  modelo = json && Array.isArray(json.ejemplos) ? json : { ejemplos: [] };
  // Quita ejemplos de versiones antiguas con otro tamaño
  modelo.ejemplos = modelo.ejemplos.filter((e) => e.datos && e.datos.length === TAM_DATOS);
  prepararModelo();
}
