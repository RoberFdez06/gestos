// reglas.js · Traductor de signos LSE (letras A, B, I, L, O, V, W, Y)
//
// Puntos de la mano (MediaPipe, 21 puntos). p[n] tiene x e y entre 0 y 1.
// La y crece hacia abajo: el punto más alto tiene la y más pequeña.
//   0 muñeca
//   1-4 pulgar        (2 = nudillo, 4 = punta)
//   5-8 índice        (5 = nudillo, 6 = articulación del medio, 8 = punta)
//   9-12 corazón      (9 = nudillo, 10 = articulación, 12 = punta)
//   13-16 anular      (13 = nudillo, 14 = articulación, 16 = punta)
//   17-20 meñique     (17 = nudillo, 18 = articulación, 20 = punta)
//
// Todas las medidas se dividen por el tamaño de la mano (muñeca 0 a nudillo
// del corazón 9). Así da igual si la mano está cerca o lejos de la cámara.

// ---------- Umbrales ----------

const MARGEN_BORDE = 0.02; // la mano entera debe estar dentro de la imagen
const RECTA_MIN = 0.75; // cuánto debe apuntar la mano hacia arriba (1 = vertical)
const ESTIRADO = 1.2; // punta al menos un 20 % más lejos de la muñeca que la articulación
const DOBLADO = 1.0; // punta más cerca de la muñeca que la articulación
const PULGAR_ABIERTO = 0.7; // punta del pulgar 4 lejos del nudillo del índice 5

// ---------- Funciones de ayuda ----------

// Distancia entre dos puntos de la imagen.
function distancia(p, a, b) {
  return Math.hypot(p[a].x - p[b].x, p[a].y - p[b].y);
}

// ¿Está el dedo levantado? La punta está bastante más lejos de la muñeca 0
// que su articulación y además más arriba en la pantalla.
// Medir desde la muñeca funciona aunque la mano esté un poco girada.
function levantado(p, punta, articulacion) {
  const lejos = distancia(p, 0, punta) / distancia(p, 0, articulacion) > ESTIRADO;
  return lejos && p[punta].y < p[articulacion].y;
}

// ¿Está el dedo doblado del todo? La punta queda más cerca de la muñeca
// que su articulación, es decir, el dedo vuelve hacia la palma.
function doblado(p, punta, articulacion) {
  return distancia(p, 0, punta) / distancia(p, 0, articulacion) < DOBLADO;
}

// Devuelve un aviso si la mano no está bien puesta, o null si está bien.
// Lo usa index.html para decir qué corregir.
function comprobarPostura(p) {
  for (const punto of p) {
    if (punto.x < MARGEN_BORDE || punto.x > 1 - MARGEN_BORDE ||
        punto.y < MARGEN_BORDE || punto.y > 1 - MARGEN_BORDE) {
      return "Mete la mano entera en la imagen.";
    }
  }
  // La muñeca 0 debe estar debajo del nudillo del corazón 9.
  // vertical = 1 si la mano apunta recta hacia arriba, -1 si apunta abajo.
  const vertical = (p[0].y - p[9].y) / distancia(p, 0, 9);
  if (vertical < 0) {
    return "Mano boca abajo. Ponla con los dedos hacia arriba.";
  }
  if (vertical < RECTA_MIN) {
    return "Mano torcida. Ponla más recta hacia arriba.";
  }
  return null;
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
// Si un dedo no está claramente arriba ni claramente doblado no se acepta
// ninguna letra. Es mejor no decir nada que decir una letra mala.
function interpretar(p) {
  // Sin la mano recta y entera no se reconoce nada.
  if (comprobarPostura(p) !== null) {
    return null;
  }

  const t = distancia(p, 0, 9); // tamaño de la mano

  // Arriba: punta 8, 12, 16, 20 lejos de la muñeca y por encima de 6, 10, 14, 18
  const indice = levantado(p, 8, 6);
  const corazon = levantado(p, 12, 10);
  const anular = levantado(p, 16, 14);
  const menique = levantado(p, 20, 18);

  // Doblados: la punta vuelve hacia la palma
  const indiceDob = doblado(p, 8, 6);
  const corazonDob = doblado(p, 12, 10);
  const anularDob = doblado(p, 16, 14);
  const meniqueDob = doblado(p, 20, 18);

  // Pulgar abierto: su punta 4 lejos del nudillo del índice 5
  const pulgarAbierto = distancia(p, 4, 5) / t > PULGAR_ABIERTO;
  // Pulgar recogido: su punta 4 cerca de la palma
  const pulgarRecogido = distancia(p, 4, 5) / t < 0.55;

  // O: punta del pulgar 4 tocando la punta del índice 8, con el índice
  // curvado hacia fuera (punta 8 lejos de su nudillo 5) y los otros tres
  // dedos sin levantar.
  if (distancia(p, 4, 8) / t < 0.25 && distancia(p, 8, 5) / t > 0.25 &&
      !indice && !corazon && !anular && !menique) {
    return "O";
  }

  // B: los cuatro dedos arriba, juntos (punta del índice 8 cerca de la del
  // meñique 20) y el pulgar recogido sobre la palma.
  if (indice && corazon && anular && menique && pulgarRecogido &&
      distancia(p, 8, 20) / t < 0.75) {
    return "B";
  }

  // W: índice, corazón y anular arriba. Meñique 20 doblado.
  if (indice && corazon && anular && meniqueDob) {
    return "W";
  }

  // V: índice y corazón arriba y separados (puntas 8 y 12 lejos).
  // Anular y meñique doblados.
  if (indice && corazon && anularDob && meniqueDob && distancia(p, 8, 12) / t > 0.3) {
    return "V";
  }

  // L: solo el índice arriba y el pulgar abierto hacia el lado.
  // La punta del pulgar 4 queda más baja que la articulación del índice 6.
  if (indice && corazonDob && anularDob && meniqueDob && pulgarAbierto &&
      p[4].y > p[6].y) {
    return "L";
  }

  // Y: solo el meñique arriba y el pulgar abierto.
  if (menique && indiceDob && corazonDob && anularDob && pulgarAbierto) {
    return "Y";
  }

  // I: solo el meñique arriba y el pulgar recogido.
  if (menique && indiceDob && corazonDob && anularDob && pulgarRecogido) {
    return "I";
  }

  // A: puño con los cuatro dedos doblados y el pulgar pegado al lado del
  // índice. Su punta 4 por encima del nudillo del índice 5 y cerca de la
  // articulación del índice 6.
  if (indiceDob && corazonDob && anularDob && meniqueDob &&
      p[4].y < p[5].y && distancia(p, 4, 6) / t < 0.6) {
    return "A";
  }

  return null;
}
