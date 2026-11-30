// reglas.js · Traductor de signos LSE (letras A, B, I, L, O, V, W, Y)
//
// Puntos de la mano (MediaPipe, 21 puntos). p[n] tiene x e y entre 0 y 1.
// La y crece hacia abajo: el punto más alto tiene la y más pequeña.
//   0 muñeca
//   1-4 pulgar        (4 = punta)
//   5-8 índice        (5 = nudillo, 6 = articulación del medio, 8 = punta)
//   9-12 corazón      (9 = nudillo, 10 = articulación, 12 = punta)
//   13-16 anular      (13 = nudillo, 14 = articulación, 16 = punta)
//   17-20 meñique     (17 = nudillo, 18 = articulación, 20 = punta)
// Las reglas suponen la mano con los dedos hacia arriba y entera en la imagen.

// ---------- Funciones de ayuda ----------

// ¿Está el dedo levantado? La punta está más arriba que su articulación.
function levantado(p, punta, articulacion) {
  return p[punta].y < p[articulacion].y;
}

// Distancia entre dos puntos de la imagen.
function distancia(p, a, b) {
  return Math.hypot(p[a].x - p[b].x, p[a].y - p[b].y);
}

// ---------- Acciones ----------

let palabra = "";

function anadirLetra(letra) {
  palabra += letra;
  mostrar(letra + "   (" + palabra + ")", "#0b5394");
  decir(letra);
}

function borrarPalabra() {
  palabra = "";
  mostrar("Palabra borrada", "#444444");
}

function leerPalabra() {
  if (palabra !== "") {
    decir(palabra);
  }
}

// Cada letra tiene su acción: pone la letra en pantalla, la dice en voz alta
// y la suma a la palabra que se va formando.
const ACCIONES = {
  A: () => anadirLetra("A"),
  B: () => anadirLetra("B"),
  I: () => anadirLetra("I"),
  L: () => anadirLetra("L"),
  O: () => anadirLetra("O"),
  V: () => anadirLetra("V"),
  W: () => anadirLetra("W"),
  Y: () => anadirLetra("Y"),
};

// ---------- Reglas ----------

// Devuelve el nombre del gesto (clave de ACCIONES) o null si no reconoce nada.
function interpretar(p) {
  const t = distancia(p, 0, 9); // tamaño de la mano: muñeca a nudillo del corazón

  // Dedos levantados (punta más arriba que su articulación)
  const indice = levantado(p, 8, 6);
  const corazon = levantado(p, 12, 10);
  const anular = levantado(p, 16, 14);
  const menique = levantado(p, 20, 18);

  // Pulgar abierto: su punta (4) está lejos del nudillo del índice (5).
  const pulgarAbierto = distancia(p, 4, 5) / t > 0.7;

  // O: punta del pulgar (4) casi tocando la punta del índice (8), con el
  // índice curvado hacia fuera (su punta 8 lejos de su nudillo 5; en un puño
  // la punta queda pegada a la palma) y corazón, anular y meñique no levantados.
  if (distancia(p, 4, 8) / t < 0.3 && distancia(p, 8, 5) / t > 0.25 &&
      !corazon && !anular && !menique) {
    return "O";
  }

  // B: los cuatro dedos levantados y el pulgar cruzado (no abierto).
  if (indice && corazon && anular && menique && !pulgarAbierto) {
    return "B";
  }

  // W: índice, corazón y anular levantados; meñique no.
  if (indice && corazon && anular && !menique) {
    return "W";
  }

  // V: índice y corazón levantados y separados (puntas 8 y 12 lejos);
  // anular y meñique no.
  if (indice && corazon && !anular && !menique && distancia(p, 8, 12) / t > 0.35) {
    return "V";
  }

  // L: solo el índice levantado y el pulgar abierto formando una ele.
  if (indice && !corazon && !anular && !menique && pulgarAbierto) {
    return "L";
  }

  // Y: solo el meñique levantado y el pulgar abierto.
  if (menique && !indice && !corazon && !anular && pulgarAbierto) {
    return "Y";
  }

  // I: solo el meñique levantado y el pulgar recogido.
  if (menique && !indice && !corazon && !anular && !pulgarAbierto) {
    return "I";
  }

  // A: puño (ningún dedo levantado) con el pulgar hacia arriba, su punta (4)
  // por encima del nudillo del índice (5).
  if (!indice && !corazon && !anular && !menique && p[4].y < p[5].y) {
    return "A";
  }

  return null;
}
