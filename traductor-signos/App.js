import { useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Boton } from "./taskflow-ui";
import Voz from "./Voz";
import Movimiento from "./Movimiento";
import RealidadAumentada from "./RealidadAumentada";
import Signos from "./Signos";

export default function App() {
  const [modo, setModo] = useState("voz");
  const [palabra, setPalabra] = useState("");

  return (
    <View style={styles.pantalla}>
      <Text style={styles.titulo}>Traductor de signos LSE</Text>
      <View style={styles.menu}>
        <View style={styles.hueco}>
          <Boton titulo="Voz" variante={modo === "voz" ? "primario" : "secundario"} onPress={() => setModo("voz")} />
        </View>
        <View style={styles.hueco}>
          <Boton titulo="Mov." variante={modo === "movimiento" ? "primario" : "secundario"} onPress={() => setModo("movimiento")} />
        </View>
        <View style={styles.hueco}>
          <Boton titulo="Cámara" variante={modo === "camara" ? "primario" : "secundario"} onPress={() => setModo("camara")} />
        </View>
        <View style={styles.hueco}>
          <Boton titulo="Signos" variante={modo === "signos" ? "primario" : "secundario"} onPress={() => setModo("signos")} />
        </View>
      </View>
      <View style={styles.contenido}>
        {modo === "voz" && <Voz palabra={palabra} setPalabra={setPalabra} />}
        {modo === "movimiento" && <Movimiento palabra={palabra} />}
        {modo === "camara" && <RealidadAumentada />}
        {modo === "signos" && <Signos />}
      </View>
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, paddingTop: 56, backgroundColor: "#ffffff" },
  titulo: { fontSize: 24, fontWeight: "bold", paddingHorizontal: 16, marginBottom: 12 },
  menu: { flexDirection: "row", paddingHorizontal: 12, gap: 6 },
  hueco: { flex: 1 },
  contenido: { flex: 1, marginTop: 12 },
});
