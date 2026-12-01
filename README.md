# Animemo

**Lleva el control de los animes que ves, descubre series nuevas y colecciona un personaje de anime cada día.**

Quien sigue varios animes a la vez pierde la cuenta del episodio en que se quedó y de cuándo sale el siguiente. Animemo junta todo en una app: buscas el anime, lo agregas a tu lista y marcas tu episodio, incluso escribiéndolo directo si vas en el 700 de One Piece. Para que dé gusto abrirla cada día, te regala un **personaje aleatorio diario** que se guarda en tu galería.

**Autor:** Fabrizio Cárdenas · Ingeniería en Sistemas Computacionales, 9º semestre
**Materia:** Desarrollo de aplicaciones móviles · Proyecto final

## 📥 Descargar

- **APK para Android:** [Animemo v1.0.0](../../releases/latest) · [descarga directa](https://github.com/ArkSnow14/animemo/releases/download/v1.0.0/Animemo-v1.0.0.apk)
- 🎥 **Video demo (2–3 min):** _[enlace pendiente](URL_DEL_VIDEO)_

> Para instalar el APK, el teléfono pedirá permitir "instalar apps de origen desconocido" para el navegador o el administrador de archivos.

## Capturas

| Roll diario | Explorar | Detalle | Episodio a mano |
|---|---|---|---|
| ![Roll diario](capturas/01-roll.png) | ![Explorar](capturas/02-explorar.png) | ![Detalle de anime](capturas/03-detalle.png) | ![Escribir episodio](capturas/04-episodio-a-mano.png) |

| Mi lista | Galería y perfil | Ficha de personaje | Ajustes |
|---|---|---|---|
| ![Mi lista](capturas/05-mi-lista.png) | ![Galería](capturas/06-galeria.png) | ![Ficha de personaje](capturas/07-personaje.png) | ![Ajustes](capturas/11-ajustes.png) |

| Agita y descubre | Explosión dorada | Anime encontrado |
|---|---|---|
| ![Agita y descubre](capturas/08-agita-y-descubre.png) | ![Explosión dorada](capturas/09-explosion-dorada.png) | ![Anime encontrado](capturas/10-anime-encontrado.png) |

## Funciones

- **Roll diario:** una vez al día sale un personaje al azar entre los 2000 más populares de AniList. Su rareza (*Común*, *Raro*, *Épico* o *Legendario*) depende de sus favoritos. Se guarda en tu galería y marca los repetidos.
- **Explorar:** animes de la temporada actual o el top de popularidad, con buscador, paginación al llegar al final y jalar para refrescar.
- **Detalle de anime:** calificación, episodios, estudio, temporada, géneros, sinopsis y **cuándo sale el próximo episodio**, con un botón para que te avise.
- **Mi lista:** pestañas *Viendo*, *Pendiente* y *Terminado*, con barra de progreso y botones −/+1.
- **Escribir el episodio a mano:** con el teclado numérico y validaciones. No acepta vacíos ni letras, no pasa del total del anime y, en series en emisión como One Piece, no pasa de los episodios que ya salieron.
- **Galería y perfil:** tus personajes coleccionados, ordenados por fecha, rareza o nombre, con su ficha completa. Tu foto de perfil sale de la cámara o la galería.
- **Agita y descubre:** agitas el teléfono, aparece una explosión dorada con vibración y te recomienda un anime al azar.
- **Ajustes:** nombre, tema (sistema, claro u oscuro), aviso diario y modo demo para tirar el roll sin límite.
- **Funciona sin internet:** muestra un mensaje con *Reintentar* y no se cierra. Tu lista y tu galería se ven sin conexión.
- **Datos locales:** todo se guarda en el teléfono y se conserva al cerrar y volver a abrir la app.

## Sensores y permisos

| Capacidad | Para qué | Si se niega |
|---|---|---|
| **Acelerómetro** | Agitar en *Agita y descubre*. Solo escucha en esa pantalla, para que no se active por accidente. | Si no hay sensor, aparece el botón **¡Descubrir!**. |
| **Cámara y fotos** | Foto de perfil. Primero se explica para qué es y después el sistema pide el permiso. | Se queda el avatar por defecto, y si ya no se puede volver a preguntar se ofrece **Abrir ajustes**. |
| **Notificaciones** | Aviso diario del roll y aviso cuando sale el próximo episodio de un anime. | La app funciona igual, sin avisos. |

## Tecnologías

- **React Native 0.88** + **Expo SDK 58** + **TypeScript**
- **Expo Router**: navegación con pestañas, pantallas apiladas y un modal
- **AniList GraphQL API** ([anilist.co](https://anilist.co), gratis y sin llave): animes, temporadas, personajes y próximos episodios
- **AsyncStorage**: lista, galería, roll, perfil y ajustes guardados en el teléfono
- **expo-sensors** (acelerómetro), **expo-image-picker** (cámara y galería), **expo-notifications** (avisos locales), **expo-haptics** (vibración), **expo-file-system** (copia de la foto de perfil)
- **expo-image**: imágenes con caché
- **EAS Build**: generación del APK en la nube

## Estructura

```
src/
├─ app/                    # pantallas (Expo Router)
│  ├─ (tabs)/              # Roll, Explorar, Mi lista, Galería
│  ├─ anime/[id].tsx       # detalle de anime
│  ├─ personaje/[id].tsx   # ficha de personaje (modal)
│  ├─ agitar.tsx           # Agita y descubre
│  └─ ajustes.tsx
├─ componentes/            # cartas, editor de episodio, explosión dorada, botones…
└─ lib/                    # API de AniList, datos guardados, sensores, permisos, tema
```

## Cómo ejecutarlo

```bash
git clone https://github.com/ArkSnow14/animemo.git
cd animemo
npm install
npx expo start
```

- Escanea el QR con **Expo Go** (SDK 58) o presiona `a` para abrirla en un emulador de Android.
- `npx expo start --web` la abre en el navegador. En web no hay acelerómetro ni notificaciones.
- Requiere **Node 22.13 o más nuevo**.

### Generar el APK

```bash
npx eas-cli@latest build -p android --profile apk
```

## Lista de revisión

- [x] La app abre sin errores (probada en un teléfono Android real)
- [x] Funciona sin internet sin cerrarse (muestra mensaje con Reintentar)
- [x] Los datos locales se conservan al reabrir
- [x] Los permisos se piden, se explica para qué son y la app funciona si se niegan
- [x] Nombre e ícono propios
- [ ] README con video enlazado
- [x] APK subido a Releases ([v1.0.0](../../releases/tag/v1.0.0))

## Qué mejoraría

- **Sincronización entre dispositivos:** inicio de sesión opcional (por ejemplo con Supabase) con el modelo "invitado primero". Sin sesión todo se queda local; con sesión, la lista y la galería se sincronizan entre el teléfono y la web, y en un conflicto gana el cambio más reciente.
- **Descripciones en español:** AniList solo las tiene en inglés.
- **Más mecánicas de colección:** intercambiar repetidos, logros por completar la galería de un anime, o un roll extra al terminar una serie.
- **Widget** en la pantalla de inicio con el personaje del día y el próximo episodio de tus animes.

---

Datos de anime y personajes proporcionados por [AniList](https://anilist.co). Las imágenes pertenecen a sus respectivos autores.
