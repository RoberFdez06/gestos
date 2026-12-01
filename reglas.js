// reglas.js · Traductor de signos LSE
//
// Letras disponibles: A, B, I, L, O, V, W, Y
//
// Puntos de la mano (MediaPipe, 21 puntos):
//   0 muñeca
//   1-4 pulgar        (1 = base, 2 = nudillo, 3 = articulación, 4 = punta)
//   5-8 índice        (5 = nudillo, 6 y 7 = articulaciones, 8 = punta)
//   9-12 corazón      (9 = nudillo, 12 = punta)
//   13-16 anular      (13 = nudillo, 16 = punta)
//   17-20 meñique     (17 = nudillo, 20 = punta)
//
// MediaPipe da cada punto dos veces:
//   p = en la imagen. x e y van de 0 a 1 y la y crece hacia abajo.
//       Lo uso para saber si la mano está recta y dentro de la imagen.
//   w = en 3D y en metros, con centro en la mano.
//       Lo uso para medir ángulos y distancias reales de los dedos.
//       No cambia si la mano está cerca, lejos o un poco girada.

// ---------- Letras que reconoce y cómo se hacen ----------

const LETRAS = {
  A: "Puño y pulgar estirado pegado al lado del índice",
  B: "Cuatro dedos estirados y juntos. Pulgar doblado sobre la palma",
  I: "Solo el meñique estirado. Pulgar recogido",
  L: "Índice estirado hacia arriba y pulgar hacia el lado",
  O: "Dedos curvados y punta del índice tocando la del pulgar",
  V: "Índice y corazón estirados y separados",
  W: "Índice, corazón y anular estirados",
  Y: "Meñique estirado y pulgar hacia el lado",
};

// ---------- Umbrales ----------

const MARGEN_BORDE = 0.02; // la mano entera debe estar dentro de la imagen
const RECTA_MIN = 0.7; // la mano debe apuntar hacia arriba como mucho 45 grados torcida
const ALCANCE_ESTIRADO = 1.5; // punta casi el doble de lejos de la muñeca que el nudillo
const RECTO_MIN = 0.8; // el dedo va casi en línea recta
const ALCANCE_DOBLADO = 1.15; // la punta vuelve hasta la altura del nudillo o más cerca
const SEPARACION_V = 1.8; // puntas del índice y corazón mucho más separadas que sus nudillos
const PULGAR_FUERA = 0.25; // pulgar hacia el lado en la L y la Y
const PULGAR_RECOGIDO = 0.15; // pulgar sin salir de la palma en la B y la I
const PINZA_O = 0.28; // puntas del pulgar y del índice juntas en la O

// ---------- Funciones de ayuda ----------

// Vector que va del punto b al punto a.
function resta(a, b) {
  return { x: a.x - b.x, y: a.y - b.y, z: (a.z || 0) - (b.z || 0) };
}

function producto(u, v) {
  return u.x * v.x + u.y * v.y + u.z * v.z;
}

function largo(u) {
  return Math.hypot(u.x, u.y, u.z);
}

// Distancia entre dos puntos.
function distancia(w, a, b) {
  return largo(resta(w[a], w[b]));
}

// Ángulo en grados entre dos vectores. 0 si van en la misma dirección.
function angulo(u, v) {
  const c = producto(u, v) / (largo(u) * largo(v));
  return (Math.acos(Math.max(-1, Math.min(1, c))) * 180) / Math.PI;
}

// Alcance de un dedo: distancia de la muñeca 0 a la punta dividida por la
// distancia de la muñeca al nudillo. Para el índice: 0-8 entre 0-5.
// Estirado da casi 2. A medias entre 1.1 y 1.7. En un puño menos de 0.85.
function alcance(w, punta) {
  return distancia(w, 0, punta) / distancia(w, 0, punta - 3);
}

// Rectitud de un dedo: distancia del nudillo a la punta dividida por lo que
// miden sus tres tramos sumados. 1 si va totalmente recto.
// Para el índice: 5-8 entre 5-6 + 6-7 + 7-8.
function rectitud(w, punta) {
  const n = punta - 3;
  const tramos = distancia(w, n, n + 1) + distancia(w, n + 1, n + 2) + distancia(w, n + 2, punta);
  return distancia(w, n, punta) / tramos;
}

// ¿Está el dedo levantado? La punta llega lejos de la muñeca y el dedo va recto.
function levantado(w, punta) {
  return alcance(w, punta) > ALCANCE_ESTIRADO && rectitud(w, punta) > RECTO_MIN;
}

// ¿Está el dedo doblado del todo? La punta vuelve hacia la palma.
// Entre estirado y doblado hay un hueco a propósito: un dedo a medias
// no es ni una cosa ni otra y así no se cuela ninguna letra.
function doblado(w, punta) {
  return alcance(w, punta) < ALCANCE_DOBLADO;
}

// Cuánto sale el pulgar hacia el lado. Se mide sobre la línea que va del
// nudillo del meñique 17 al del índice 5 y se divide por el ancho de la palma.
// Negativo: la punta 4 cruza la palma. Cerca de 0: pegada al índice.
// Más de 0.4: el pulgar sale hacia fuera.
function pulgarFuera(w) {
  const eje = resta(w[5], w[17]);
  return producto(resta(w[4], w[5]), eje) / producto(eje, eje);
}

// Rectitud del pulgar: de su base 1 a su punta 4 entre lo que miden sus tramos.
function pulgarRecto(w) {
  const tramos = distancia(w, 1, 2) + distancia(w, 2, 3) + distancia(w, 3, 4);
  return distancia(w, 1, 4) / tramos;
}

// Devuelve un aviso si falta parte de la mano en la imagen, o null si está entera.
function comprobarDentro(p) {
  for (const punto of p) {
    if (punto.x < MARGEN_BORDE || punto.x > 1 - MARGEN_BORDE ||
        punto.y < MARGEN_BORDE || punto.y > 1 - MARGEN_BORDE) {
      return "Mete la mano entera en la imagen.";
    }
  }
  return null;
}

// Devuelve un aviso si la mano no está bien puesta, o null si está bien.
// Usa los puntos de la imagen p.
function comprobarPostura(p) {
  for (const punto of p) {
    if (punto.x < MARGEN_BORDE || punto.x > 1 - MARGEN_BORDE ||
        punto.y < MARGEN_BORDE || punto.y > 1 - MARGEN_BORDE) {
      return "Mete la mano entera en la imagen.";
    }
  }
  // La muñeca 0 debe estar debajo del nudillo del corazón 9.
  // vertical vale 1 si la mano apunta recta arriba y -1 si apunta abajo.
  const vertical = (p[0].y - p[9].y) / Math.hypot(p[0].x - p[9].x, p[0].y - p[9].y);
  if (vertical < 0) {
    return "Mano boca abajo. Ponla con los dedos hacia arriba.";
  }
  if (vertical < RECTA_MIN) {
    return "Mano torcida. Ponla más recta hacia arriba.";
  }
  return null;
}

// Texto con lo que ve de cada dedo. Ayuda a saber qué corregir.
function describirDedos(w) {
  const nombres = { 8: "índice", 12: "corazón", 16: "anular", 20: "meñique" };
  const partes = [];
  const f = pulgarFuera(w);
  partes.push("pulgar " + (f > PULGAR_FUERA ? "fuera" : f < PULGAR_RECOGIDO ? "dentro" : "a medias"));
  for (const punta of [8, 12, 16, 20]) {
    const estado = levantado(w, punta) ? "arriba" : doblado(w, punta) ? "doblado" : "a medias";
    partes.push(nombres[punta] + " " + estado);
  }
  return partes.join(" · ");
}

// Números que miden las reglas. Sirven para ajustar los umbrales a tu mano.
function numerosDedos(w) {
  const n = (v) => v.toFixed(2);
  return "pulgar fuera " + n(pulgarFuera(w)) + " recto " + n(pulgarRecto(w)) +
    " | índice " + n(alcance(w, 8)) + "/" + n(rectitud(w, 8)) +
    " | corazón " + n(alcance(w, 12)) + "/" + n(rectitud(w, 12)) +
    " | anular " + n(alcance(w, 16)) + "/" + n(rectitud(w, 16)) +
    " | meñique " + n(alcance(w, 20)) + "/" + n(rectitud(w, 20)) +
    " | V " + n(distancia(w, 8, 12) / distancia(w, 5, 9)) +
    " | O " + n(distancia(w, 4, 8) / distancia(w, 0, 9));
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

// Cada letra pone la letra en pantalla, la dice en voz alta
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

// Recibe los puntos de la imagen p y los puntos 3D w.
// Devuelve la letra (clave de ACCIONES) o null si no está seguro.
function interpretar(p, w) {
  w = w || p;

  // Sin la mano recta y entera no se reconoce nada.
  if (comprobarPostura(p) !== null) {
    return null;
  }

  const palma = distancia(w, 0, 9); // tamaño de la mano: muñeca 0 a nudillo 9

  const indice = levantado(w, 8);
  const corazon = levantado(w, 12);
  const anular = levantado(w, 16);
  const menique = levantado(w, 20);

  const indiceDob = doblado(w, 8);
  const corazonDob = doblado(w, 12);
  const anularDob = doblado(w, 16);
  const meniqueDob = doblado(w, 20);

  const fuera = pulgarFuera(w);

  // O: punta del pulgar 4 tocando la punta del índice 8. El índice está
  // curvado pero no metido en el puño y los otros tres dedos no están estirados.
  if (distancia(w, 4, 8) / palma < PINZA_O &&
      !indice && !indiceDob &&
      !corazon && !anular && !menique) {
    return "O";
  }

  // B: los cuatro dedos estirados, juntos (las puntas 8 y 20 no mucho más
  // separadas que los nudillos 5 y 17) y el pulgar recogido sin salir de la palma.
  if (indice && corazon && anular && menique && fuera < PULGAR_RECOGIDO &&
      distancia(w, 8, 20) / distancia(w, 5, 17) < 1.8) {
    return "B";
  }

  // W: índice, corazón y anular estirados. Meñique 17-20 doblado.
  if (indice && corazon && anular && meniqueDob) {
    return "W";
  }

  // V: índice y corazón estirados y abiertos en V. Las puntas 8 y 12 están
  // más del doble de separadas que sus nudillos 5 y 9. Si van juntos no es V.
  // Anular y meñique doblados.
  if (indice && corazon && anularDob && meniqueDob &&
      distancia(w, 8, 12) / distancia(w, 5, 9) > SEPARACION_V) {
    return "V";
  }

  // L: índice estirado, los otros tres doblados y el pulgar hacia el lado.
  // El pulgar 2-4 forma casi un ángulo recto con el índice 5-8.
  if (indice && corazonDob && anularDob && meniqueDob && fuera > PULGAR_FUERA &&
      angulo(resta(w[4], w[2]), resta(w[8], w[5])) > 30) {
    return "L";
  }

  // Y: meñique estirado, índice, corazón y anular doblados y pulgar fuera.
  if (menique && indiceDob && corazonDob && anularDob && fuera > PULGAR_FUERA) {
    return "Y";
  }

  // I: meñique estirado, los otros tres doblados y el pulgar recogido.
  if (menique && indiceDob && corazonDob && anularDob && fuera < PULGAR_RECOGIDO) {
    return "I";
  }

  // A: los cuatro dedos doblados y el pulgar estirado pegado al índice.
  // Su punta 4 no cruza la palma (fuera mayor que -0.1) ni sale mucho
  // y el pulgar 1-4 va casi recto.
  if (indiceDob && corazonDob && anularDob && meniqueDob &&
      fuera > -0.25 && fuera < 0.6 && pulgarRecto(w) > 0.75) {
    return "A";
  }

  return null;
}
