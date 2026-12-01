import { useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { Boton, Etiqueta, Ayuda } from "./taskflow-ui";

const LETRAS = ["A", "B", "I", "L", "O", "V", "W", "Y"];

export default function RealidadAumentada() {
  const [permiso, pedirPermiso] = useCameraPermissions();
  const [frontal, setFrontal] = useState(false);
  const [indice, setIndice] = useState(0);

  if (!permiso) {
    return <View />;
  }

  if (!permiso.granted) {
    return (
      <View style={styles.centro}>
        <Text style={styles.texto}>Necesito permiso para usar la cámara</Text>
        <Boton titulo="Dar permiso" onPress={pedirPermiso} />
      </View>
    );
  }

  return (
    <View style={styles.pantalla}>
      <CameraView style={StyleSheet.absoluteFill} facing={frontal ? "front" : "back"} />
      <View style={styles.capa}>
        <View style={styles.arriba}>
          <Ayuda
            pasos={[
              "Acepta el permiso de cámara.",
              "Pulsa Siguiente letra y mira cómo cambia la letra.",
              "Pulsa Girar cámara para usar la frontal o la trasera.",
              "Haz la letra con la mano y compárala.",
            ]}
          />
          <Etiqueta texto={"Letra de práctica: " + LETRAS[indice]} tipo="exito" />
          <Boton titulo="Siguiente letra" onPress={() => setIndice((indice + 1) % LETRAS.length)} />
        </View>
        <Boton titulo="Girar cámara" variante="secundario" onPress={() => setFrontal(!frontal)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1 },
  capa: { flex: 1, justifyContent: "space-between", padding: 24, paddingTop: 20 },
  arriba: { gap: 12 },
  centro: { flex: 1, justifyContent: "center", padding: 24, gap: 16 },
  texto: { fontSize: 16 },
});
