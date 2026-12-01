import { useState, useEffect, useRef } from "react";
import { View, ScrollView, Text, StyleSheet } from "react-native";
import { Accelerometer } from "expo-sensors";
import * as Speech from "expo-speech";
import { Boton, Etiqueta, Ayuda } from "./taskflow-ui";

// Umbrales de MI móvil. Hay que calibrarlos y apuntarlos en el informe.
const UMBRAL_AGITADO = 1.8; // fuerza total en g por encima de la cual es agitado
const UMBRAL_INCLINADO = 0.4; // valor absoluto de x a partir del cual es inclinado
const INTERVALO_MS = 100;

export default function Movimiento({ palabra }) {
  const [medida, setMedida] = useState({ x: 0, y: 0, z: 0 });
  const [suscripcion, setSuscripcion] = useState(null);
  const ref = useRef(null);

  function empezar() {
    Accelerometer.setUpdateInterval(INTERVALO_MS);
    const nueva = Accelerometer.addListener((datos) => setMedida(datos));
    ref.current = nueva;
    setSuscripcion(nueva);
  }

  function parar() {
    if (ref.current) {
      ref.current.remove();
      ref.current = null;
    }
    setSuscripcion(null);
  }

  // Si se cambia de modo sin pulsar Parar, se cancela el sensor al salir
  useEffect(() => {
    return () => {
      if (ref.current) {
        ref.current.remove();
      }
    };
  }, []);

  // Datos derivados: se calculan en cada dibujo, no se guardan en un estado
  const fuerza = Math.sqrt(medida.x ** 2 + medida.y ** 2 + medida.z ** 2);
  const agitado = fuerza > UMBRAL_AGITADO;
  const inclinado = Math.abs(medida.x) > UMBRAL_INCLINADO;

  let mensaje = "Quieto. Agita para borrar o inclina para leer.";
  if (agitado) {
    mensaje = "Borrando palabra…";
  } else if (inclinado) {
    mensaje = palabra === "" ? "Leyendo… no hay palabra" : "Leyendo " + palabra + "…";
  }

  function leer() {
    if (palabra !== "") {
      Speech.speak(palabra, { language: "es-ES" });
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.pantalla}>
      <Ayuda
        pasos={[
          "Primero ve a Voz y di: deletrea hola.",
          "Vuelve aquí y pulsa Empezar.",
          "Agita el móvil. Sale Agitado y Borrando palabra.",
          "Inclina el móvil a un lado. Sale Inclinado y Leyendo.",
          "Con el móvil inclinado pulsa Decir la palabra.",
          "Pulsa Parar antes de cambiar de modo.",
        ]}
      />
      <Text style={styles.subtitulo}>Palabra actual: {palabra === "" ? "(vacía)" : palabra}</Text>
      <Boton
        titulo={suscripcion ? "Parar" : "Empezar"}
        variante={suscripcion ? "secundario" : "primario"}
        onPress={suscripcion ? parar : empezar}
      />
      <Text>x: {medida.x.toFixed(2)}   y: {medida.y.toFixed(2)}   z: {medida.z.toFixed(2)}</Text>
      <Text>Fuerza total: {fuerza.toFixed(2)} g</Text>
      <Etiqueta texto={agitado ? "¡Agitado!" : "Tranquilo"} tipo={agitado ? "error" : "exito"} />
      <Etiqueta texto={inclinado ? "Inclinado" : "Recto"} tipo={inclinado ? "aviso" : "info"} />
      <Text style={styles.mensaje}>{mensaje}</Text>
      {inclinado && <Boton titulo="Decir la palabra" variante="secundario" onPress={leer} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pantalla: { padding: 16, gap: 12 },
  subtitulo: { fontSize: 18, fontWeight: "bold" },
  mensaje: { fontSize: 20, fontWeight: "bold", marginTop: 8 },
});
