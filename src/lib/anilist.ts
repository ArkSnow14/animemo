// Cliente de la API pública de AniList (GraphQL, gratis y sin llave): https://docs.anilist.co
const URL_API = 'https://graphql.anilist.co';

/** Error con un mensaje listo para mostrarse al usuario. */
export class ErrorApi extends Error {}

/** Hace una consulta GraphQL con tiempo límite y convierte los fallos en mensajes claros. */
async function consultar<T>(query: string, variables: Record<string, unknown>, senal?: AbortSignal): Promise<T> {
  const limite = new AbortController();
  const temporizador = setTimeout(() => limite.abort(), 12_000);
  const cancelarSiPiden = () => limite.abort();
  senal?.addEventListener('abort', cancelarSiPiden);

  try {
    let respuesta: Response;
    try {
      respuesta = await fetch(URL_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ query, variables }),
        signal: limite.signal,
      });
    } catch (e) {
      if (senal?.aborted) throw e; // la cancelamos nosotros (ej. nueva búsqueda)
      if (limite.signal.aborted) throw new ErrorApi('El servidor tardó demasiado en responder.');
      throw new ErrorApi('Sin conexión a internet. Revisa tu Wi-Fi o datos y vuelve a intentar.');
    }
    if (respuesta.status === 429) throw new ErrorApi('Demasiadas peticiones seguidas. Espera un minuto y vuelve a intentar.');
    if (respuesta.status === 404) throw new ErrorApi('No se encontró lo que buscabas.');
    if (!respuesta.ok) throw new ErrorApi(`El servidor respondió con un error (${respuesta.status}).`);

    let cuerpo: { data?: T; errors?: { message: string }[] };
    try {
      cuerpo = await respuesta.json();
    } catch {
      throw new ErrorApi('La respuesta del servidor no se pudo leer.');
    }
    if (!cuerpo.data) throw new ErrorApi(cuerpo.errors?.[0]?.message ?? 'El servidor no devolvió datos.');
    return cuerpo.data;
  } finally {
    clearTimeout(temporizador);
    senal?.removeEventListener('abort', cancelarSiPiden);
  }
}

// ---------- Tipos ----------

export type Titulo = { romaji: string | null; english: string | null; native?: string | null };

export type AnimeResumen = {
  id: number;
  title: Titulo;
  coverImage: { large: string | null; color: string | null };
  averageScore: number | null;
  episodes: number | null;
  genres: string[];
  format: string | null;
};

export type AnimeDetalle = AnimeResumen & {
  bannerImage: string | null;
  description: string | null;
  status: string | null;
  season: string | null;
  seasonYear: number | null;
  duration: number | null;
  studios: { nodes: { name: string }[] };
  nextAiringEpisode: { episode: number; airingAt: number } | null;
};

export type PersonajeApi = {
  id: number;
  name: { full: string | null; native: string | null };
  image: { large: string | null };
  favourites: number | null;
  gender: string | null;
  age: string | null;
  dateOfBirth: { month: number | null; day: number | null };
  description: string | null;
  media: { nodes: { id: number; title: Titulo; type: string }[] };
};

export type PaginaAnimes = { hayMas: boolean; animes: AnimeResumen[] };

// ---------- Consultas ----------

const CAMPOS_ANIME = `id title { romaji english } coverImage { large color } averageScore episodes genres format`;
const CAMPOS_PERSONAJE = `id name { full native } image { large } favourites gender age dateOfBirth { month day }
  description(asHtml: false) media(perPage: 3, sort: POPULARITY_DESC) { nodes { id type title { romaji english } } }`;

export type Modo = 'temporada' | 'top';

/** Temporada actual según el mes (así la nombra AniList). */
export function temporadaActual(fecha = new Date()) {
  const mes = fecha.getMonth(); // 0 = enero
  const season = mes < 3 ? 'WINTER' : mes < 6 ? 'SPRING' : mes < 9 ? 'SUMMER' : 'FALL';
  return { season, seasonYear: fecha.getFullYear() };
}

/** 20 animes por página: de la temporada actual, el top de popularidad o una búsqueda. */
export async function obtenerAnimes(pagina: number, modo: Modo, busqueda: string, senal?: AbortSignal): Promise<PaginaAnimes> {
  const texto = busqueda.trim();
  const { season, seasonYear } = temporadaActual();
  // GraphQL no acepta variables declaradas que no se usan, por eso cada caso declara solo las suyas
  const [declaraciones, filtro, extra] = texto
    ? [', $busqueda: String', 'search: $busqueda, sort: SEARCH_MATCH', { busqueda: texto }]
    : modo === 'temporada'
      ? [', $season: MediaSeason, $anio: Int', 'season: $season, seasonYear: $anio, sort: POPULARITY_DESC', { season, anio: seasonYear }]
      : ['', 'sort: POPULARITY_DESC', {}];
  const query = `query ($pagina: Int${declaraciones}) {
    Page(page: $pagina, perPage: 20) {
      pageInfo { hasNextPage }
      media(type: ANIME, isAdult: false, ${filtro}) { ${CAMPOS_ANIME} }
    }
  }`;
  const datos = await consultar<{ Page: { pageInfo: { hasNextPage: boolean }; media: AnimeResumen[] } }>(
    query,
    { pagina, ...extra },
    senal,
  );
  return { hayMas: datos.Page.pageInfo.hasNextPage, animes: datos.Page.media };
}

export async function obtenerAnime(id: number, senal?: AbortSignal): Promise<AnimeDetalle> {
  const query = `query ($id: Int) { Media(id: $id, type: ANIME) {
    ${CAMPOS_ANIME} title { native } bannerImage description(asHtml: false) status season seasonYear duration
    studios(isMain: true) { nodes { name } } nextAiringEpisode { episode airingAt }
  } }`;
  const datos = await consultar<{ Media: AnimeDetalle }>(query, { id }, senal);
  return datos.Media;
}

/** Un anime popular al azar (para "agitar el teléfono"). Devuelve su id. */
export async function animeAlAzar(): Promise<number> {
  const pagina = 1 + Math.floor(Math.random() * 500);
  const query = `query ($pagina: Int) { Page(page: $pagina, perPage: 1) {
    media(type: ANIME, isAdult: false, sort: POPULARITY_DESC) { id }
  } }`;
  const datos = await consultar<{ Page: { media: { id: number }[] } }>(query, { pagina });
  const id = datos.Page.media[0]?.id;
  if (!id) throw new ErrorApi('No se encontró un anime, intenta otra vez.');
  return id;
}

/** Número de personajes populares entre los que sale el roll diario. */
export const TOTAL_ROLL = 2000;

/** Un personaje al azar entre los TOTAL_ROLL con más favoritos (así siempre trae foto). */
export async function personajeAlAzar(): Promise<PersonajeApi> {
  const pagina = 1 + Math.floor(Math.random() * TOTAL_ROLL);
  const query = `query ($pagina: Int) { Page(page: $pagina, perPage: 1) {
    characters(sort: FAVOURITES_DESC) { ${CAMPOS_PERSONAJE} }
  } }`;
  const datos = await consultar<{ Page: { characters: PersonajeApi[] } }>(query, { pagina });
  const p = datos.Page.characters[0];
  if (!p) throw new ErrorApi('No salió ningún personaje, intenta otra vez.');
  return p;
}

export async function obtenerPersonaje(id: number, senal?: AbortSignal): Promise<PersonajeApi> {
  const query = `query ($id: Int) { Character(id: $id) { ${CAMPOS_PERSONAJE} } }`;
  const datos = await consultar<{ Character: PersonajeApi }>(query, { id }, senal);
  return datos.Character;
}

// ---------- Formato ----------

export const tituloDe = (t: Titulo) => t.english || t.romaji || t.native || 'Sin título';

/** Quita el formato de AniList (spoilers, negritas, enlaces, <br>) para mostrar texto plano. */
export function limpiarTexto(texto: string | null | undefined): string {
  if (!texto) return '';
  return texto
    .replace(/~!([\s\S]*?)!~/g, '') // spoilers: mejor no mostrarlos
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const ESTADOS: Record<string, string> = {
  FINISHED: 'Finalizado',
  RELEASING: 'En emisión',
  NOT_YET_RELEASED: 'Próximamente',
  CANCELLED: 'Cancelado',
  HIATUS: 'En pausa',
};
const TEMPORADAS: Record<string, string> = { WINTER: 'Invierno', SPRING: 'Primavera', SUMMER: 'Verano', FALL: 'Otoño' };
const FORMATOS: Record<string, string> = { TV: 'Serie TV', TV_SHORT: 'TV corto', MOVIE: 'Película', OVA: 'OVA', ONA: 'ONA', SPECIAL: 'Especial', MUSIC: 'Musical' };
const GENEROS: Record<string, string> = { Male: 'Masculino', Female: 'Femenino', 'Non-binary': 'No binario' };
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export const estadoEnEspanol = (s: string | null) => (s ? (ESTADOS[s] ?? s) : '—');
export const temporadaEnEspanol = (s: string | null, anio: number | null) =>
  s ? `${TEMPORADAS[s] ?? s}${anio ? ` ${anio}` : ''}` : anio ? String(anio) : '—';
export const formatoEnEspanol = (f: string | null) => (f ? (FORMATOS[f] ?? f) : '—');
export const generoEnEspanol = (g: string | null) => (g ? (GENEROS[g] ?? g) : 'Desconocido');
export const cumpleanos = (d: { month: number | null; day: number | null }) =>
  d.month && d.day ? `${d.day} de ${MESES[d.month - 1]}` : 'Desconocido';
