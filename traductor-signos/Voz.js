import { useState } from "react";
import { View, ScrollView, Text, TextInput, StyleSheet } from "react-native";
import * as Speech from "expo-speech";
import { Boton, Etiqueta, Ayuda } from "./taskflow-ui";

// Pista de cómo se hace cada letra (solo las 8 que reconoce la web)
const PISTAS = {
  a: "puño con el pulgar hacia arriba al lado",
  b: "mano plana con los dedos juntos arriba",
  i: "solo el meñique arriba",
  l: "índice arriba y pulgar abierto",
  o: "pulgar e índice forman un círculo",
  v: "índice y corazón arriba y separados",
  w: "índice, corazón y anular arriba",
  y: "pulgar y meñique abiertos",
};

export default function Voz({ palabra, setPalabra }) {
  const [orden, setOrden] = useState("");
  const [pistas, setPistas] = useState(false);

  function decir(frase) {
    Speech.speak(frase, { language: "es-ES" });
  }

  function interpretar(frase) {
    const f = frase.trim().toLowerCase();
    if (f === "") {
      decir("No he oído nada");
    } else if (f.includes("desactiva")) {
      // «desactiva» contiene «activa»: se comprueba primero
      setPistas(false);
      decir("Pistas desactivadas");
    } else if (f.includes("activa")) {
      setPistas(true);
      decir("Pistas activadas");
    } else if (f.includes("deletrea")) {
      const texto = f.replace("deletrea", "").trim();
      if (texto === "") {
        decir("¿Qué palabra quieres deletrear?");
      } else {
        setPalabra(texto);
        decir("Deletreo " + texto.split("").join(", "));
      }
    } else if (f.includes("borra")) {
      setPalabra("");
      decir("Palabra borrada");
    } else {
      decir("No te he entendido");
    }
  }

  const letras = palabra.replace(/\s/g, "").split("");

  return (
    <ScrollView contentContainerStyle={styles.pantalla}>
      <Ayuda
        pasos={[
          "Pulsa el campo de texto y el micrófono del teclado.",
          "Di: deletrea hola. Pulsa Obedecer. Salen las letras.",
          "Di: activa pistas. Pulsa Obedecer. Cada letra dice cómo se hace.",
          "Di: desactiva pistas. Pulsa Obedecer. Las pistas se quitan.",
          "Di: borra. Pulsa Obedecer. La palabra se borra.",
          "Prueba con el campo vacío y con una frase rara.",
        ]}
      />
      <TextInput
        style={styles.campo}
        placeholder="Pulsa el micrófono del teclado y habla"
        value={orden}
        onChangeText={setOrden}
      />
      <Boton titulo="Obedecer" onPress={() => interpretar(orden)} />
      <Etiqueta texto={pistas ? "Pistas activadas" : "Pistas desactivadas"} tipo={pistas ? "exito" : "aviso"} />
      <Text style={styles.subtitulo}>Palabra: {palabra === "" ? "(vacía)" : palabra}</Text>
      <View style={styles.letras}>
        {letras.map((l, i) => (
          <Etiqueta key={i} texto={pistas && PISTAS[l] ? l.toUpperCase() + ": " + PISTAS[l] : l.toUpperCase()} tipo="info" />
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pantalla: { padding: 16, gap: 12 },
  campo: { borderWidth: 1, borderColor: "#999999", borderRadius: 8, padding: 12, fontSize: 16 },
  subtitulo: { fontSize: 18, fontWeight: "bold" },
  letras: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
