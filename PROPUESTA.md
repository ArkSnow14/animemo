# Propuesta del proyecto final · Animemo

**Alumno:** Fabrizio Cárdenas · Ingeniería en Sistemas Computacionales, 9º semestre
**Tecnología:** React Native + Expo SDK 58 + Expo Router + TypeScript

## 1. Nombre y problema

**Animemo** (anime + memoria) es una app para llevar el control de los animes que ves y coleccionar personajes.

Quien sigue varios animes al mismo tiempo pierde la cuenta del episodio en que se quedó, de lo que tiene pendiente y de cuándo sale el siguiente capítulo. Las notas del celular o las capturas de pantalla no sirven para eso, y las páginas web de seguimiento son incómodas desde el teléfono. Animemo junta todo en una sola app: buscas el anime, lo agregas a tu lista y subes el episodio con un toque. Para que dé gusto abrirla cada día, la app regala un **personaje aleatorio diario** que se guarda en tu galería de colección.

## 2. Usuario objetivo

- Estudiantes y jóvenes de 15 a 30 años que ven anime cada semana y siguen varias series a la vez.
- Fans que quieren descubrir series nuevas de la temporada sin entrar a varias páginas.
- Personas a las que les gustan las mecánicas de colección (tipo *gacha*) sin pagar nada.

## 3. Pantallas

![Bocetos de las pantallas](bocetos/pantallas.png)

| # | Pantalla | Qué hace |
|---|---|---|
| 1 | **Roll diario** (inicio) | Una vez al día, el botón **¡Tirar!** saca un personaje al azar entre los más populares. Muestra su foto, nombre, anime de origen y rareza (Común, Raro, Épico o Legendario, según sus favoritos). El personaje se guarda solo en la galería, y un contador indica cuándo toca el siguiente roll. |
| 2 | **Explorar** | Lista de los animes de la temporada actual o del top, con portada, calificación y géneros. Tiene buscador y carga más al llegar al final. **Si agitas el teléfono, abre un anime al azar.** |
| 3 | **Detalle de anime** | Portada, título, calificación, número de episodios, estudio, temporada, géneros, sinopsis y cuándo sale el próximo episodio. Botón para agregarlo a *Mi lista*. |
| 4 | **Mi lista** | Animes separados en *Viendo*, *Pendiente* y *Terminado*, con botones −/+1 para el episodio actual. |
| 5 | **Galería y perfil** | Tu foto de perfil (tomada con la cámara o elegida de la galería), tu nombre y la cuadrícula de personajes que has coleccionado. Al tocar un personaje se abre su ficha: foto, nombre en japonés, anime, edad, cumpleaños y descripción. Aquí también están los ajustes: tema y aviso diario. |

Los bocetos editables están en [`bocetos/pantallas.svg`](bocetos/pantallas.svg).

## 4. API pública

**AniList GraphQL API**: `https://graphql.anilist.co` ([documentación](https://docs.anilist.co/)).

- Es gratis, **no pide llave** para consultar datos públicos y trae animes y personajes con imagen, descripción y popularidad.
- Todas las consultas son un `POST` con JSON, así que se hacen con `fetch` igual que en la sesión 06.

| Uso | Consulta |
|---|---|
| Roll diario | `Page(page: <al azar 1–2000>, perPage: 1) { characters(sort: FAVOURITES_DESC) { … } }` |
| Ficha de personaje | `Character(id) { name { full native } image { large } description age dateOfBirth favourites media { … } }` |
| Explorar temporada | `Page { media(season, seasonYear, type: ANIME, sort: POPULARITY_DESC) { … } }` |
| Buscador | `Page { media(search: "texto", type: ANIME) { … } }` |
| Detalle / próximo episodio | `Media(id) { … episodes averageScore studios genres nextAiringEpisode { episode airingAt } }` |

El roll se hace sobre los 2000 personajes más populares para que siempre traiga foto y un anime conocido. La rareza sale del número de favoritos:

| Rareza | Favoritos |
|---|---|
| Legendario ★★★★★ | 20,000 o más |
| Épico ★★★★ | de 8,000 a 19,999 |
| Raro ★★★ | de 2,000 a 7,999 |
| Común ★★ | menos de 2,000 |

**Manejo de errores:** indicador de carga, mensaje con **Reintentar** si no hay internet, tiempo límite por petición, y la app nunca se cierra. Esto reutiliza el explorador de la sesión 06.

## 5. Datos que se guardan en el teléfono

Se guardan con **AsyncStorage**, usando el hook `useEstadoGuardado` de la sesión 05.

| Dato | Para qué |
|---|---|
| Mi lista (id, título, portada, estado y episodio actual) | Que no se pierda el progreso al cerrar la app |
| Galería de personajes (id, nombre, foto, anime, rareza y fecha en que salió) | La colección |
| Fecha del último roll | Que solo se pueda tirar una vez al día |
| Perfil (nombre y foto) | Mostrar tu tarjeta en la galería |
| Ajustes (tema y aviso diario sí/no) | Preferencias |

Como lo guardado ya trae su foto y sus datos, **Mi lista y la galería se pueden ver sin internet**.

## 6. Sensores y permisos

| Capacidad | Librería | Uso | Si el usuario lo niega |
|---|---|---|---|
| **Acelerómetro** (principal) | `expo-sensors` | Agitar el teléfono en *Explorar* abre un anime al azar. | No pide permiso en Android. Si el sensor no está disponible, se muestra un botón "Sorpréndeme". |
| **Cámara y galería** | `expo-image-picker` | Tomarte una foto o elegir una imagen para tu perfil. | Antes de pedir el permiso se explica para qué es. Si lo niegas, se queda el avatar por defecto y aparece un botón para abrir Ajustes. |
| **Notificaciones** | `expo-notifications` | Aviso local diario: "Tu roll de hoy está listo". | La app funciona igual, solo sin el recordatorio. El interruptor de Ajustes lo explica. |

## 7. Plan de trabajo

1. Crear el proyecto Expo, con nombre e ícono propios, y la navegación con las 5 pantallas.
2. Conectar AniList: explorar, buscar y ver el detalle (con carga, error y Reintentar).
3. Mi lista con guardado local.
4. Roll diario y galería.
5. Acelerómetro, cámara y notificaciones con manejo de permisos.
6. Pruebas sin internet y al reabrir la app, `README.md`, APK y video demo.
