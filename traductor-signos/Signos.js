import { View, Text, StyleSheet, Linking } from "react-native";
import { WebView } from "react-native-webview";
import { Boton, Ayuda } from "./taskflow-ui";

// Cambia esta dirección por la de tu web publicada (GitHub Pages, https)
const URL_WEB = "https://roberfdez06.github.io/gestos/";
const VERSION = Date.now(); // cambia en cada arranque para saltarse la caché

export default function Signos() {
  if (URL_WEB.includes("TU-USUARIO")) {
    return (
      <View style={styles.centro}>
        <Text style={styles.texto}>Falta la dirección de tu web. Cámbiala en Signos.js (URL_WEB).</Text>
      </View>
    );
  }

  return (
    <View style={styles.pantalla}>
      <View style={styles.arriba}>
        <Ayuda
          pasos={[
            "Reconoce 22 letras quietas del alfabeto LSE. Salen arriba en la web.",
            "Pulsa Empezar cámara y acepta el permiso.",
            "Pon la mano entera dentro de la imagen y con buena luz.",
            "Haz una letra y mantenla quieta. Debajo pone qué dedos ve.",
            "Cuando salga la letra, cambia de signo.",
            "Pulsa Decir palabra para oírla. Borrar palabra la quita.",
          ]}
        />
      </View>
      <WebView
        source={{ uri: URL_WEB + "?v=" + VERSION }}
        cacheEnabled={false}
        domStorageEnabled
        style={styles.web}
        javascriptEnabled
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
        mediaCapturePermissionGrantType="grant"
      />
      <View style={styles.pie}>
        <Boton titulo="Abrir en el navegador" variante="secundario" onPress={() => Linking.openURL(URL_WEB)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1 },
  arriba: { padding: 12 },
  web: { flex: 1 },
  pie: { padding: 12 },
  centro: { flex: 1, justifyContent: "center", padding: 24 },
  texto: { fontSize: 16 },
});
