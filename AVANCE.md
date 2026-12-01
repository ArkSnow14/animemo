# Avance del proyecto final · Animemo

**Fecha:** 1 de diciembre de 2026
**Estado:** todas las pantallas se pueden navegar y están conectadas a la API. Los sensores y permisos ya están integrados. Falta probar en un teléfono real y preparar la entrega final.

## Cómo ejecutarlo

```bash
npm install
npx expo start        # escanear el QR con Expo Go (SDK 58)
npx expo start --web  # versión web para probar rápido
```

## Qué funciona

### Navegación
- Barra inferior con 4 pestañas: **Roll**, **Explorar**, **Mi lista** y **Galería**.
- Pantallas que se abren encima: **Detalle de anime**, **Ficha de personaje** (modal), **Agita y descubre** y **Ajustes**.
- Todas las pantallas tienen botón para volver.

### 1. Roll diario
- El botón **¡Tirar!** pide a AniList un personaje al azar entre los 2000 más populares.
- Se puede tirar **una vez por día**: la fecha del último roll queda guardada. Después aparece la cuenta regresiva hasta medianoche.
- La **rareza** sale del número de favoritos:

  | Rareza | Favoritos |
  |---|---|
  | Legendario | 20,000 o más |
  | Épico | 8,000 o más |
  | Raro | 2,000 o más |
  | Común | menos de 2,000 |

- El personaje se guarda solo en la galería. Si sale repetido, se marca "Repetida ×N".
- Si no hay internet, muestra el error y deja reintentar.

### 2. Explorar (API AniList)
- Muestra los animes de la **temporada actual** (otoño 2026) o el **Top** de popularidad. Son 20 por página y carga más al llegar al final.
- **Buscador:** espera 400 ms después de la última tecla y cancela las búsquedas viejas con `AbortController`.
- Indicador de carga, jalar para refrescar y mensaje de **sin conexión con Reintentar**.
- Botón dorado **✦ Agita y descubre**, que abre la pantalla del acelerómetro.

### Agita y descubre (acelerómetro)
- Pantalla aparte para que el sensor **solo escuche aquí** y no se active por accidente al moverse por la lista.
- Mensaje *“¡Agita tu teléfono para encontrar tu nuevo anime favorito!”* con un teléfono animado que se mueve de lado a lado.
- Al agitar, el teléfono vibra (`expo-haptics`) y aparece una **explosión dorada**: un destello, un anillo y estrellas que salen volando.
- Después aparece el **anime al azar**, elegido entre los 500 más populares, en una tarjeta con rebote. Tiene botones *Ver detalle* y *Guardar para después*, y se puede volver a agitar.
- Si no hay acelerómetro, como en web, aparece el botón **¡Descubrir!**. Sin internet muestra el error con Reintentar.

### 3. Detalle de anime
- Muestra banner, portada, calificación, episodios, estudio, temporada, formato, estado, géneros y sinopsis. La sinopsis se limpia: se quitan spoilers y etiquetas HTML.
- Muestra cuándo sale el próximo episodio. El botón **Avisarme** programa una notificación local para ese momento.
- Agregar a Mi lista como *Viendo*, *Pendiente* o *Terminado*. Al elegir *Viendo* o *Pendiente* se abre la ventana **"¿En qué episodio vas?"** para escribirlo con el teclado numérico.
- Ya en la lista, se puede cambiar el estado, mover el episodio con −/+1, **tocar el número para escribirlo** o quitar el anime.

### 4. Mi lista (guardado local)
- Tiene tres pestañas, *Viendo*, *Pendiente* y *Terminado*, cada una con su contador.
- Cada anime muestra el episodio actual, una barra de progreso y botones −/+1.
- **Episodio a mano:** al tocar "Ep X / Y ✎" se abre el teclado numérico. Así no hay que presionar +1 setecientas veces para poner One Piece en el 700. Tiene atajos *Desde 0* y *Al día*/*Último*.
- **Validaciones del episodio:**
  - no puede quedar vacío;
  - solo acepta números enteros, y avisa en rojo al momento si escribes letras, puntos o signos;
  - no puede pasar del total del anime ("Este anime solo tiene 28 episodios");
  - en animes en emisión sin total, como One Piece, no puede pasar de los que han salido ("Hasta hoy solo han salido 1180 episodios"). Ese dato se calcula con el próximo episodio de AniList y se actualiza cada vez que abres el detalle.
- Para los animes sin total, la barra de progreso se mide contra los episodios que han salido.
- Pasa solo a *Terminado* al llegar al último episodio. Con +1, un anime pendiente pasa a *Viendo*. Si escribes el episodio a mano, se queda en *Pendiente*, por si pausaste un anime largo.
- Para quitar un anime se pide confirmación.

### 5. Galería y perfil
- Cuadrícula con los personajes coleccionados (3 columnas, o 5 en tableta).
- Se puede ordenar por *Recientes*, *Rareza* o *A–Z*.
- Muestra un resumen por rareza.
- **Foto de perfil** con la cámara o la galería.
- Cada carta abre la **ficha** del personaje: foto, nombre en japonés, anime, género, edad, cumpleaños, favoritos y descripción.
- Sin internet, la ficha muestra lo guardado y avisa que la descripción no se pudo cargar.

### Ajustes
- **Nombre:** aparece en el saludo del Roll y en el perfil.
- **Tema:** sistema, claro u oscuro.
- **Aviso diario:** notificación a las 10:00 a.m.
- **Modo demo:** permite tirar el roll las veces que quieras, para probar o grabar el video.
- **Borrar mis datos**, con confirmación.

### Datos que se guardan en el teléfono (AsyncStorage)

| Clave | Contenido |
|---|---|
| `animemo:lista` | Mi lista: estado y episodio de cada anime |
| `animemo:galeria` | Personajes coleccionados |
| `animemo:roll` | Día y personaje del último roll |
| `animemo:perfil` | Nombre y foto (la foto se copia a la carpeta de la app) |
| `animemo:ajustes` | Tema, aviso diario y modo demo |

Al leer cada dato se revisa que tenga la forma correcta. Si algo guardado está dañado, la app empieza de cero en lugar de cerrarse.

### Sensores y permisos (sesión 07)

| Capacidad | Cómo se pide | Si se niega |
|---|---|---|
| **Cámara / galería** (`expo-image-picker`) | Primero un mensaje explica para qué es y después el sistema pide el permiso. | Se queda el avatar por defecto. Si el sistema ya no deja volver a preguntar, se ofrece **Abrir ajustes**. |
| **Notificaciones** (`expo-notifications`) | Al activar el aviso diario o "Avisarme" de un episodio. | Aparece un mensaje y la app sigue igual, sin avisos. |
| **Acelerómetro** (`expo-sensors`) | En Android no pide permiso. En iOS el texto está en `app.json`. | Solo escucha en la pantalla *Agita y descubre*. Si no hay sensor, se usa el botón **¡Descubrir!**. |

### Nombre e ícono propios
- Nombre **Animemo**, paquete `com.fabriziocardenas.animemo` y esquema `animemo://`.
- Ícono propio: una carta con estrellas sobre un degradado morado-rosa. Incluye la versión adaptable de Android y la pantalla de inicio.

## Cómo se probó

- `npx tsc --noEmit` y `npx expo lint` pasan sin errores.
- En la **versión web**, en modo claro y oscuro, se probaron:
  - el roll y su guardado en la galería;
  - el modo demo;
  - la ficha del personaje;
  - Explorar (temporada, Top, búsqueda, paginación);
  - *Agita y descubre*: explosión, tarjeta, guardar para después, ver detalle y el caso sin internet;
  - el detalle y agregar a Mi lista con +1;
  - el episodio a mano: One Piece al 700, el error con 5000 y con letras, el campo vacío, Frieren al 30 (error) y al 12, y "Último" que la pasa a Terminado;
  - que la lista se conserva al recargar;
  - el caso **sin internet** con Reintentar.
- **Error encontrado y corregido:** en web, el acelerómetro decía estar disponible pero fallaba al escucharlo y tumbaba la pantalla Explorar. Ahora se detecta y la app sigue funcionando con el botón.
- **Otro caso corregido:** si la animación se interrumpía, por ejemplo con la app en segundo plano, la pantalla *Agita y descubre* se quedaba esperando para siempre. Ahora tiene un temporizador de respaldo.
- **Otro caso corregido:** al abrir *Ajustes* antes de terminar de leer los datos guardados, el campo de nombre arrancaba vacío y lo guardaba, así que se borraba el nombre. Ahora la app no dibuja pantallas hasta terminar de leer lo guardado, y el nombre solo se guarda cuando el usuario escribe.

## Estado de lo que faltaba

- [x] **Probado en un teléfono Android real con el APK de prueba** (EAS):
  - agitar en *Agita y descubre*: la explosión, la vibración y el anime al azar;
  - foto con la cámara y desde la galería, aceptando y negando el permiso;
  - notificaciones: aviso diario y aviso de episodio;
  - cerrar la app por completo, volver a abrirla y revisar que se conserven los datos;
  - modo avión.
- [x] El umbral del acelerómetro (1.8 g) funcionó bien en el teléfono.
- [x] **Falla encontrada en el teléfono y corregida:** al elegir *Viendo*, la ventana del episodio abría vacía y Enter no dejaba guardar. Ahora empieza en **0**: Enter guarda el episodio 0, y si escribes un número reemplaza ese 0.
- [ ] (Mejora futura) Las descripciones vienen **en inglés**, porque AniList no tiene español. Se puede aclarar en la app o buscar una forma de traducirlas.
- [x] `README.md` final con descripción, capturas de cada pantalla, tecnologías y cómo ejecutarlo.
- [x] Generar el **APK** con EAS y subirlo a *Releases* (v1.0.0).
- [ ] Video demo de 2–3 min y presentación de 3–5 min (los hace el alumno).

## Cambios respecto a la propuesta

- Ya se usaba AniList desde la propuesta, porque Jikan no respondía.
- Se agregó **Ajustes** como pantalla aparte, a la que se entra desde el engrane de la Galería, y el **modo demo** para poder grabar el video sin esperar un día entre cada roll.
