// Componentes propios Boton y Etiqueta (mismo uso que taskflow-ui de clase)
import { Pressable, Text, View, StyleSheet } from "react-native";

const COLORES_ETIQUETA = {
  exito: { fondo: "#d9f2e0", texto: "#14532d" },
  aviso: { fondo: "#fdf0c9", texto: "#713f12" },
  error: { fondo: "#fbdada", texto: "#7f1d1d" },
  info: { fondo: "#dbeafe", texto: "#1e3a8a" },
};

export function Boton({ titulo, onPress, variante = "primario" }) {
  const secundario = variante === "secundario";
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.boton,
        secundario ? styles.botonSecundario : styles.botonPrimario,
        pressed && { opacity: 0.7 },
      ]}
    >
      <Text style={[styles.textoBoton, secundario && styles.textoSecundario]}>{titulo}</Text>
    </Pressable>
  );
}

export function Ayuda({ pasos }) {
  return (
    <View style={styles.ayuda}>
      <Text style={styles.ayudaTitulo}>Qué hacer</Text>
      {pasos.map((p, i) => (
        <Text key={i} style={styles.ayudaTexto}>{i + 1}. {p}</Text>
      ))}
    </View>
  );
}

export function Etiqueta({ texto, tipo = "info" }) {
  const c = COLORES_ETIQUETA[tipo] || COLORES_ETIQUETA.info;
  return (
    <View style={[styles.etiqueta, { backgroundColor: c.fondo }]}>
      <Text style={[styles.textoEtiqueta, { color: c.texto }]}>{texto}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  ayuda: { backgroundColor: "#eef2ff", borderRadius: 10, padding: 12, gap: 4 },
  ayudaTitulo: { fontSize: 15, fontWeight: "bold", color: "#1e3a8a" },
  ayudaTexto: { fontSize: 14, color: "#000000" },
  boton: { paddingVertical: 12, paddingHorizontal: 16, borderRadius: 10, alignItems: "center" },
  botonPrimario: { backgroundColor: "#1e3a8a" },
  botonSecundario: { backgroundColor: "#ffffff", borderWidth: 1.5, borderColor: "#1e3a8a" },
  textoBoton: { color: "#ffffff", fontSize: 16, fontWeight: "600" },
  textoSecundario: { color: "#1e3a8a" },
  etiqueta: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8, alignSelf: "flex-start" },
  textoEtiqueta: { fontSize: 15, fontWeight: "600" },
});
