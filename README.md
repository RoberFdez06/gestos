# Traductor de signos LSE

Web que reconoce letras del alfabeto dactilológico de la Lengua de Signos Española con la cámara del móvil.

Proyecto UD3 de Desarrollo de Interfaces, 2.º DAM.

Web publicada: https://roberfdez06.github.io/gestos/

## Qué hay en este repositorio

- La raíz es la web de signos. GitHub Pages la publica en la dirección de arriba.
- `traductor-signos/` es la app Expo en React Native con cuatro pantallas: Voz, Movimiento, Cámara y Signos. La pantalla Signos abre la web.

## Cómo arrancar la app

```
git clone https://github.com/RoberFdez06/gestos.git
cd gestos/traductor-signos
npm install
npx expo start
```

Escanea el QR con Expo Go. Si el wifi no deja conectar el móvil, usa `npx expo start --tunnel`.

## Cómo funciona

1. MediaPipe detecta los 21 puntos de la mano en cada imagen de la cámara.
2. Los puntos se pasan a una posición estándar y se dividen por el tamaño de la palma.
3. Una red neuronal decide qué letra es. Reconoce 22 letras quietas: A, B, C, CH, D, E, F, G, H, I, K, L, M, N, O, P, Q, R, S, T, U y X.
4. La letra tiene que mantenerse quieta 2 segundos para que cuente.

Cada persona puede grabar sus propios ejemplos desde la web. Esos ejemplos se guardan en el móvil y mandan sobre la red.

## Archivos

- `index.html`: cámara, dibujo de la mano y pantalla.
- `reglas.js`: reglas escritas a mano con `levantado` y `distancia` para A, B, I, L, U y W.
- `ia.js`: la red neuronal y los ejemplos propios.
- `red_lse.json`: pesos de la red ya entrenada.
- `modelo.json`: ejemplos propios guardados en la web.

## Datos de entrenamiento

La red se entrenó con puntos de la mano de estos proyectos:

- Dactilograph, de JJavierBS: https://github.com/JJavierBS/Dactilograph
- LSE-App, de ecabestadistica: https://github.com/ecabestadistica/LSE-App con licencia CC BY-NC-SA 4.0

Uso educativo y sin ánimo de lucro.
