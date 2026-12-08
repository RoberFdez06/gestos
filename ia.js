// ia.js · IA del alfabeto dactilológico LSE
//
// Dos partes:
//  1. Una red neuronal ya entrenada (red_lse.json) con manos reales de siete
//     personas haciendo las 30 letras LSE y una clase «nada». Se entrenó con
//     manos giradas, con dedos más largos y más cortos y con la mano reflejada.
//  2. Tus propios ejemplos (k vecinos más cercanos). Si grabas una letra con
//     tu mano, tus ejemplos mandan sobre la red para esa forma.
//
// Datos de entrenamiento: Dactilograph (github.com/JJavierBS/Dactilograph)
// y LSE-App (github.com/ecabestadistica/LSE-App, CC BY-NC-SA 4.0).

const K = 7; // vecinos que se miran
const VOTOS_IA = 5; // de esos K, cuántos deben ser la misma letra
const COPIAS = 6; // copias deformadas de cada ejemplo grabado
const PROB_MIN = 0.6; // seguridad mínima de la red para aceptar una letra
const NADA = "nada"; // clase para posturas que no son letras

const TAM_DATOS = 63; // números por ejemplo
const VERSION_DATOS = 2; // cambia si cambia la forma de calcular los números

let red = null; // red neuronal cargada de red_lse.json
let modelo = { version: VERSION_DATOS, ejemplos: [] }; // tus ejemplos: { letra, datos }
let modeloAumentado = [];
let umbralDistancia = Infinity;

// ---------- Vectores 3D ----------

function v3resta(a, b) { return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }; }
function v3punto(a, b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
function v3escala(a, k) { return { x: a.x * k, y: a.y * k, z: a.z * k }; }
function v3largo(a) { return Math.hypot(a.x, a.y, a.z); }
function v3cruz(a, b) {
  return { x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x };
}

// ---------- Mano a 63 números ----------

// p = puntos de MediaPipe en la imagen (x e y de 0 a 1). ancho y alto del vídeo.
// 1. Pasa a píxeles cuadrados para que la mano no se deforme.
// 2. Pone la muñeca 0 en el centro.
// 3. Gira la mano a una posición estándar: eje y hacia el nudillo del
//    corazón 9, eje x hacia el nudillo del índice 5.
// 4. Divide por el tamaño de la palma (0 a 9).
// 5. Añade hacia dónde apunta la mano en la cámara, con menos peso.
function normalizar(p, ancho, alto) {
  const peso = red ? red.peso_orientacion : 0.6;
  const q = p.map((a) => ({ x: a.x * ancho, y: a.y * alto, z: (a.z || 0) * ancho }));
  const o = q[0];
  const d9 = v3resta(q[9], o);
  const tam = v3largo(d9);
  const ey = v3escala(d9, 1 / tam);
  const lado = v3resta(q[5], q[17]);
  let ex = v3resta(lado, v3escala(ey, v3punto(lado, ey)));
  ex = v3escala(ex, 1 / v3largo(ex));
  const ez = v3cruz(ex, ey);
  const datos = [];
  for (let i = 1; i <= 20; i++) {
    const d = v3resta(q[i], o);
    datos.push(v3punto(d, ex) / tam, v3punto(d, ey) / tam, v3punto(d, ez) / tam);
  }
  datos.push(ey.x * peso, ey.y * peso, ey.z * peso);
  return datos;
}

// ---------- Red neuronal ----------

async function cargarRed(url) {
  const r = await fetch(url, { cache: "no-store" });
  red = await r.json();
}

// Pasa los números por las capas: multiplica por los pesos, suma el sesgo
// y aplica ReLU en las capas ocultas. Al final, softmax da la probabilidad
// de cada letra.
function predecirRed(x) {
  let a = x;
  red.capas.forEach((capa, n) => {
    const salida = capa.b.slice();
    for (let i = 0; i < a.length; i++) {
      const fila = capa.w[i];
      const ai = a[i];
      for (let j = 0; j < salida.length; j++) salida[j] += ai * fila[j];
    }
    a = n < red.capas.length - 1 ? salida.map((v) => Math.max(0, v)) : salida;
  });
  const max = Math.max(...a);
  const e = a.map((v) => Math.exp(v - max));
  const s = e.reduce((t, v) => t + v, 0);
  let mejor = 0;
  for (let i = 1; i < e.length; i++) if (e[i] > e[mejor]) mejor = i;
  return { letra: red.clases[mejor], prob: e[mejor] / s };
}

// ---------- Tus ejemplos (k vecinos) ----------

function azarEntre(a, b) { return a + Math.random() * (b - a); }

// Copia deformada de un ejemplo: palma más ancha o estrecha y cada dedo
// más largo o más corto. Imita manos de otras personas.
function deformar(datos) {
  const d = datos.slice();
  const ancho = azarEntre(0.88, 1.12);
  for (let i = 0; i < 20; i++) d[i * 3] *= ancho;
  const dedos = [[1, 4], [5, 8], [9, 12], [13, 16], [17, 20]];
  for (const [base, punta] of dedos) {
    const f = azarEntre(0.85, 1.15);
    const b = (base - 1) * 3;
    for (let j = base + 1; j <= punta; j++) {
      const k = (j - 1) * 3;
      for (let c = 0; c < 3; c++) d[k + c] = d[b + c] + f * (d[k + c] - d[b + c]);
    }
  }
  for (let i = 0; i < d.length; i++) d[i] += (Math.random() - 0.5) * 0.04;
  return d;
}

function distanciaDatos(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2;
  return Math.sqrt(s);
}

function prepararModelo() {
  modeloAumentado = [];
  for (const e of modelo.ejemplos) {
    modeloAumentado.push(e);
    for (let i = 0; i < COPIAS; i++) modeloAumentado.push({ letra: e.letra, datos: deformar(e.datos) });
  }
  const ds = [];
  for (const e of modelo.ejemplos) {
    let mejor = Infinity;
    for (const o of modelo.ejemplos) {
      if (o !== e && o.letra === e.letra) mejor = Math.min(mejor, distanciaDatos(e.datos, o.datos));
    }
    if (mejor < Infinity) ds.push(mejor);
  }
  ds.sort((a, b) => a - b);
  umbralDistancia = ds.length ? Math.max(0.3, ds[Math.floor(ds.length * 0.95)] * 2.5) : Infinity;
}

function hayModelo() {
  return modelo.ejemplos.some((e) => e.letra !== NADA);
}

function hayRed() {
  return red !== null;
}

// Letras que se pueden reconocer: las de la red y las que tú hayas grabado
function letrasDisponibles() {
  const s = new Set(red ? red.clases.filter((l) => l !== NADA) : []);
  for (const e of modelo.ejemplos) if (e.letra !== NADA) s.add(e.letra);
  return [...s];
}

// ---------- Reconocer ----------

// Primero mira tus ejemplos. Si alguno se parece mucho, manda tu ejemplo.
// Si no, decide la red neuronal si está bastante segura.
function reconocerIA(p, ancho, alto) {
  const x = normalizar(p, ancho, alto);
  if (modeloAumentado.length > 0) {
    const vecinos = modeloAumentado
      .map((e) => ({ letra: e.letra, d: distanciaDatos(x, e.datos) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, K);
    if (vecinos[0].d <= umbralDistancia) {
      const cuenta = {};
      for (const v of vecinos) cuenta[v.letra] = (cuenta[v.letra] || 0) + 1;
      for (const l in cuenta) {
        if (cuenta[l] >= VOTOS_IA) return l === NADA ? null : l;
      }
    }
  }
  if (red) {
    const r = predecirRed(x);
    if (r.prob >= PROB_MIN) return r.letra === NADA ? null : r.letra;
  }
  return null;
}

// ---------- Guardar y cargar ----------

function anadirEjemplo(letra, p, ancho, alto) {
  const datos = normalizar(p, ancho, alto).map((n) => Math.round(n * 1000) / 1000);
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

function cargarModelo(json) {
  const vale = json && json.version === VERSION_DATOS && Array.isArray(json.ejemplos);
  modelo = vale ? json : { version: VERSION_DATOS, ejemplos: [] };
  modelo.ejemplos = modelo.ejemplos.filter((e) => e.datos && e.datos.length === TAM_DATOS);
  prepararModelo();
}
