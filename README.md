# Traductor de signos LSE

Proyecto UD3 «Mi asistente natural» de Desarrollo de Interfaces, 2.º DAM.
Autor: Roberto Fernández Mañero.

El tema es un traductor del alfabeto dactilológico de la Lengua de Signos Española.
El proyecto tiene dos partes:

- Una app Expo con cuatro modos: Voz, Movimiento, Cámara y Signos. Está en la carpeta `traductor-signos`.
- Una web que reconoce las letras con la cámara. Está en la raíz del repositorio y está publicada en GitHub Pages.

Web publicada: https://roberfdez06.github.io/gestos/

## Qué hace falta

- Un ordenador con Node.js LTS y Git.
- Un móvil con la app Expo Go instalada. El móvil y el ordenador tienen que estar en la misma wifi.
- Para la web solo hace falta el navegador del móvil. Chrome o Safari.

## 1. Arrancar la app

```
git clone https://github.com/RoberFdez06/gestos.git
cd gestos/traductor-signos
npm install
npx expo start
```

Sale un código QR en la terminal. En Android se escanea desde Expo Go. En iPhone se escanea con la cámara normal.

Si el móvil no conecta por la wifi del instituto se puede arrancar así:

```
npx expo start --tunnel
```

Si `npm install` da un error de dependencias se puede usar `npm install --legacy-peer-deps`.

Arriba de la app hay cuatro botones para cambiar de modo. El botón del modo activo se ve de otro color.

## 2. Probar el modo Voz

1. Pulsa **Voz**.
2. Pulsa el campo de texto y el micrófono del teclado del móvil. También se puede escribir.
3. Pulsa **Obedecer** después de cada orden.

| Orden | Qué pasa |
| --- | --- |
| `deletrea hola` | Salen las letras de la palabra y la app las dice en voz alta |
| `activa pistas` | Se ven las pistas y dice «Pistas activadas» |
| `desactiva pistas` | Se quitan las pistas y dice «Pistas desactivadas» |
| `borra` | Borra la palabra y dice «Palabra borrada» |
| Campo vacío | Dice «No he oído nada» |
| Cualquier otra cosa | Dice «No te he entendido» |

«desactiva» contiene «activa». La app lo comprueba primero para no confundirlas.
Funciona con mayúsculas y con espacios de más, por ejemplo `  DELETREA Hola  `.

## 3. Probar el modo Movimiento

1. Escribe antes una palabra en Voz con `deletrea hola`.
2. Pulsa **Mov.** y luego **Empezar**.
3. **Agita** el móvil con fuerza. Sale «Agitado» y «Borrando palabra…».
4. **Inclina** el móvil hacia un lado. Sale «Inclinado» y «Leyendo hola…».
5. Pulsa **Parar** antes de cambiar de modo. Así el sensor se apaga.

Los umbrales están al principio de `Movimiento.js`. Agitado es 1,8 g y la medida del móvil quieto es 1 g. Inclinado es 0,4 en el eje x.

## 4. Probar el modo Cámara

1. Pulsa **Cámara**.
2. Si no hay permiso sale un texto y el botón **Dar permiso**.
3. Con permiso se ve la cámara. Encima sale la etiqueta «Letra de práctica» con una letra.
4. **Siguiente letra** cambia la letra de práctica.
5. **Girar cámara** cambia entre la cámara de delante y la de detrás.

## 5. Probar el modo Signos y la web de gestos

El modo **Signos** abre dentro de la app la web de gestos. Expo Go no puede detectar manos, por eso esta parte es una web.
También se puede abrir directamente en el navegador del móvil: https://roberfdez06.github.io/gestos/

1. Pulsa **Empezar cámara** y da permiso.
2. Pon la mano delante con los dedos hacia arriba, entera en la imagen y con buena luz.
3. Haz una letra y mantenla quieta 2 segundos. El anillo se llena y la letra se añade a la palabra de arriba.
4. Espera a que acabe la pausa y haz la siguiente letra.
5. **Mano abierta** con los cinco dedos separados añade un espacio.
6. Los botones de abajo borran la última letra, dicen la palabra en voz alta o la borran entera.

### Letras con movimiento

Algunas letras tienen la misma forma de mano y solo cambia el movimiento.
Si la mano está quieta sale la letra base. Para la otra letra hay que dejar la mano quieta un momento con la forma y luego hacer el movimiento.

| Forma quieta | Con movimiento |
| --- | --- |
| I | Curva de muñeca: J. Mover el meñique: Y. Dibujar una Z en el aire: Z |
| U | Mover la mano: V |
| L | Mover la mano: LL |
| R | Mover la mano: RR |
| N | Mover la mano: Ñ |

La pantalla lo recuerda debajo de la letra cuando se hace la forma base.

### Menú de la web

El botón de arriba a la derecha abre un menú con tres pestañas:

- **Alfabeto**: todas las letras que reconoce.
- **Opciones**: texto más grande, vibración, voz de cada letra, número de cada punto de la mano y usar las reglas de `reglas.js` en vez de la IA.
- **Entrenar**: grabar ejemplos de una letra con tu mano. Se guardan en el navegador y ayudan a la IA a reconocer esa mano.

Con la opción «Usar las reglas de reglas.js» se prueban los gestos programados a mano: A, B, I, L, U y W.

## Cómo funciona la web

1. MediaPipe detecta los 21 puntos de la mano en cada imagen.
2. Los puntos se colocan en una posición estándar y se dividen por el tamaño de la palma.
3. Una red neuronal entrenada con Python decide qué forma de mano es.
4. La web mira cómo se mueve la muñeca o el meñique para las letras con movimiento.
5. La letra tiene que mantenerse 2 segundos para que cuente.

El vídeo de la cámara se procesa en el propio móvil y no se sube a ningún sitio.

## Archivos

- `index.html`: cámara, dibujo de la mano, diseño y detección del movimiento.
- `reglas.js`: reglas con `levantado` y `distancia` para A, B, I, L, U y W. Cada regla está comentada.
- `ia.js`: la red neuronal y los ejemplos propios.
- `red_lse.json`: pesos de la red ya entrenada.
- `modelo.json`: ejemplos propios guardados.
- `traductor-signos/App.js`: título y los cuatro botones de modo.
- `traductor-signos/Voz.js`, `Movimiento.js`, `RealidadAumentada.js` y `Signos.js`: un archivo por modo.

## Datos de entrenamiento

La red se entrenó con puntos de la mano de estos proyectos:

- Dactilograph, de JJavierBS: https://github.com/JJavierBS/Dactilograph
- LSE-App, de ecabestadistica: https://github.com/ecabestadistica/LSE-App con licencia CC BY-NC-SA 4.0
- Vídeo «Alfabeto dactilológico» de InfoSordos: https://youtu.be/BfPBj4QrtwY
- Vídeos del alfabeto dactilológico de LSE Fácil, La Asignatura y otra intérprete
- Grabaciones propias hechas con la web

Uso educativo y sin ánimo de lucro.
