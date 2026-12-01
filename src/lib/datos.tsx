import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { Appearance } from 'react-native';

import { tituloDe, type AnimeDetalle, type AnimeResumen, type PersonajeApi } from '@/lib/anilist';
import { esLista, esObjeto, useEstadoGuardado } from '@/lib/almacen';
import { hoy } from '@/lib/fechas';

// ---------- Tipos de lo que se guarda en el teléfono ----------

export type EstadoLista = 'viendo' | 'pendiente' | 'terminado';

export type ItemLista = {
  id: number;
  titulo: string;
  portada: string | null;
  episodios: number | null; // total (null si todavía no se sabe, ej. One Piece)
  emitidos?: number | null; // cuántos han salido (para animes en emisión sin total)
  estado: EstadoLista;
  episodio: number; // en cuál vas
  actualizado: number;
};

export type Carta = {
  id: number;
  nombre: string;
  nativo: string | null;
  imagen: string | null;
  anime: string | null;
  animeId: number | null;
  favoritos: number;
  obtenido: number; // primera vez que salió
  veces: number; // cuántas veces ha salido
};

export type Roll = { dia: string; personajeId: number };
export type Perfil = { nombre: string; foto: string | null };
export type Tema = 'sistema' | 'claro' | 'oscuro';
export type Ajustes = { tema: Tema; avisoDiario: boolean; rollsIlimitados: boolean };

/** Episodios que ya salieron: el anterior al próximo que se va a estrenar, o el total. */
export function episodiosEmitidos(anime: AnimeResumen | AnimeDetalle): number | null {
  if ('nextAiringEpisode' in anime && anime.nextAiringEpisode) return anime.nextAiringEpisode.episode - 1;
  return anime.episodes;
}

/** Máximo episodio que se puede marcar (null = no se sabe). */
export const limiteEpisodios = (a: Pick<ItemLista, 'episodios' | 'emitidos'>) => a.episodios ?? a.emitidos ?? null;

const AJUSTES_INICIALES: Ajustes = { tema: 'sistema', avisoDiario: false, rollsIlimitados: false };
const PERFIL_INICIAL: Perfil = { nombre: '', foto: null };

// ---------- Validadores (por si lo guardado está dañado) ----------

const ESTADOS: EstadoLista[] = ['viendo', 'pendiente', 'terminado'];
const esItemLista = (d: unknown): d is ItemLista =>
  esObjeto(d) && typeof d.id === 'number' && typeof d.titulo === 'string' && typeof d.episodio === 'number' && ESTADOS.includes(d.estado as EstadoLista);
const esCarta = (d: unknown): d is Carta => esObjeto(d) && typeof d.id === 'number' && typeof d.nombre === 'string' && typeof d.favoritos === 'number';
const esRoll = (d: unknown): d is Roll | null => d === null || (esObjeto(d) && typeof d.dia === 'string' && typeof d.personajeId === 'number');
const esPerfil = (d: unknown): d is Perfil => esObjeto(d) && typeof d.nombre === 'string';
const esAjustes = (d: unknown): d is Ajustes => esObjeto(d) && ['sistema', 'claro', 'oscuro'].includes(d.tema as string);

/** Cambia el tema de TODA la app (useColorScheme() responde a esto). En web no existe. */
export function aplicarTema(tema: Tema) {
  if (typeof Appearance.setColorScheme !== 'function') return;
  Appearance.setColorScheme(tema === 'claro' ? 'light' : tema === 'oscuro' ? 'dark' : 'unspecified');
}

// ---------- Contexto ----------

type Datos = {
  cargando: boolean;
  lista: ItemLista[];
  galeria: Carta[];
  roll: Roll | null;
  perfil: Perfil;
  ajustes: Ajustes;
  agregarALista: (anime: AnimeResumen | AnimeDetalle, estado: EstadoLista, episodio?: number) => void;
  /** Escribe a mano en qué episodio vas (ya validado). */
  fijarEpisodio: (id: number, episodio: number) => void;
  /** Actualiza total y emitidos con lo último de la API. */
  actualizarEpisodios: (anime: AnimeDetalle) => void;
  quitarDeLista: (id: number) => void;
  cambiarEstado: (id: number, estado: EstadoLista) => void;
  cambiarEpisodio: (id: number, cambio: number) => void;
  /** Guarda el personaje del roll en la galería y marca el día como usado. */
  registrarRoll: (p: PersonajeApi) => { carta: Carta; repetida: boolean };
  cambiarPerfil: (cambios: Partial<Perfil>) => void;
  cambiarAjustes: (cambios: Partial<Ajustes>) => void;
  borrarTodo: () => void;
};

const Contexto = createContext<Datos | null>(null);

export function DatosProvider({ children }: { children: ReactNode }) {
  const [lista, setLista, c1] = useEstadoGuardado<ItemLista[]>('animemo:lista', [], esLista(esItemLista));
  const [galeria, setGaleria, c2] = useEstadoGuardado<Carta[]>('animemo:galeria', [], esLista(esCarta));
  const [roll, setRoll, c3] = useEstadoGuardado<Roll | null>('animemo:roll', null, esRoll);
  const [perfil, setPerfil, c4] = useEstadoGuardado<Perfil>('animemo:perfil', PERFIL_INICIAL, esPerfil);
  const [ajustes, setAjustes, c5] = useEstadoGuardado<Ajustes>('animemo:ajustes', AJUSTES_INICIALES, esAjustes);
  const cargando = c1 || c2 || c3 || c4 || c5;

  // Aplica el tema guardado al abrir
  useEffect(() => {
    if (!c5) aplicarTema(ajustes.tema);
  }, [c5, ajustes.tema]);

  const agregarALista = useCallback(
    (anime: AnimeResumen | AnimeDetalle, estado: EstadoLista, episodio?: number) =>
      setLista((prev) => {
        if (prev.some((a) => a.id === anime.id))
          return prev.map((a) => (a.id === anime.id ? { ...a, estado, episodio: episodio ?? a.episodio, actualizado: Date.now() } : a));
        const emitidos = episodiosEmitidos(anime);
        const nuevo: ItemLista = {
          id: anime.id,
          titulo: tituloDe(anime.title),
          portada: anime.coverImage.large,
          episodios: anime.episodes,
          emitidos,
          estado,
          episodio: episodio ?? (estado === 'terminado' ? (anime.episodes ?? emitidos ?? 0) : 0),
          actualizado: Date.now(),
        };
        return [nuevo, ...prev];
      }),
    [setLista],
  );

  const quitarDeLista = useCallback((id: number) => setLista((prev) => prev.filter((a) => a.id !== id)), [setLista]);

  const cambiarEstado = useCallback(
    (id: number, estado: EstadoLista) =>
      setLista((prev) =>
        prev.map((a) =>
          a.id !== id
            ? a
            : { ...a, estado, episodio: estado === 'terminado' && a.episodios ? a.episodios : a.episodio, actualizado: Date.now() },
        ),
      ),
    [setLista],
  );

  const cambiarEpisodio = useCallback(
    (id: number, cambio: number) =>
      setLista((prev) =>
        prev.map((a) => {
          if (a.id !== id) return a;
          const tope = limiteEpisodios(a) ?? Number.MAX_SAFE_INTEGER;
          const episodio = Math.min(tope, Math.max(0, a.episodio + cambio));
          // Al llegar al último episodio pasa sola a "Terminado"; si empiezas uno pendiente, pasa a "Viendo"
          const estado: EstadoLista =
            a.episodios && episodio >= a.episodios ? 'terminado' : a.estado === 'pendiente' && episodio > 0 ? 'viendo' : a.estado === 'terminado' && episodio < tope ? 'viendo' : a.estado;
          return { ...a, episodio, estado, actualizado: Date.now() };
        }),
      ),
    [setLista],
  );

  const fijarEpisodio = useCallback(
    (id: number, episodio: number) =>
      setLista((prev) =>
        prev.map((a) => {
          if (a.id !== id) return a;
          // Escribirlo a mano no saca a un anime de "Pendiente" (puedes pausar One Piece en el 700).
          // Solo pasa a "Terminado" al llegar al último, y vuelve a "Viendo" si bajas desde terminado.
          const estado: EstadoLista = a.episodios && episodio >= a.episodios ? 'terminado' : a.estado === 'terminado' ? 'viendo' : a.estado;
          return { ...a, episodio, estado, actualizado: Date.now() };
        }),
      ),
    [setLista],
  );

  const actualizarEpisodios = useCallback(
    (anime: AnimeDetalle) =>
      setLista((prev) => {
        const item = prev.find((a) => a.id === anime.id);
        const emitidos = episodiosEmitidos(anime);
        if (!item || (item.episodios === anime.episodes && item.emitidos === emitidos)) return prev; // sin cambios: no reescribe
        return prev.map((a) => (a.id === anime.id ? { ...a, episodios: anime.episodes, emitidos } : a));
      }),
    [setLista],
  );

  const registrarRoll = useCallback(
    (p: PersonajeApi) => {
      const anime = p.media.nodes[0];
      const existente = galeria.find((x) => x.id === p.id);
      const carta: Carta = existente
        ? { ...existente, veces: existente.veces + 1, favoritos: p.favourites ?? existente.favoritos }
        : {
            id: p.id,
            nombre: p.name.full ?? 'Sin nombre',
            nativo: p.name.native,
            imagen: p.image.large,
            anime: anime ? tituloDe(anime.title) : null,
            animeId: anime && anime.type === 'ANIME' ? anime.id : null,
            favoritos: p.favourites ?? 0,
            obtenido: Date.now(),
            veces: 1,
          };
      setGaleria((prev) => (existente ? prev.map((x) => (x.id === p.id ? carta : x)) : [carta, ...prev]));
      setRoll({ dia: hoy(), personajeId: p.id });
      return { carta, repetida: Boolean(existente) };
    },
    [galeria, setGaleria, setRoll],
  );

  const cambiarPerfil = useCallback((cambios: Partial<Perfil>) => setPerfil((prev) => ({ ...prev, ...cambios })), [setPerfil]);

  const cambiarAjustes = useCallback(
    (cambios: Partial<Ajustes>) => {
      setAjustes((prev) => ({ ...prev, ...cambios }));
      if (cambios.tema) aplicarTema(cambios.tema);
    },
    [setAjustes],
  );

  const borrarTodo = useCallback(() => {
    setLista([]);
    setGaleria([]);
    setRoll(null);
    setPerfil(PERFIL_INICIAL);
  }, [setLista, setGaleria, setRoll, setPerfil]);

  const valor = useMemo<Datos>(
    () => ({
      cargando,
      lista,
      galeria,
      roll,
      perfil,
      ajustes,
      agregarALista,
      fijarEpisodio,
      actualizarEpisodios,
      quitarDeLista,
      cambiarEstado,
      cambiarEpisodio,
      registrarRoll,
      cambiarPerfil,
      cambiarAjustes,
      borrarTodo,
    }),
    [cargando, lista, galeria, roll, perfil, ajustes, agregarALista, fijarEpisodio, actualizarEpisodios, quitarDeLista, cambiarEstado, cambiarEpisodio, registrarRoll, cambiarPerfil, cambiarAjustes, borrarTodo],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useDatos(): Datos {
  const ctx = useContext(Contexto);
  if (!ctx) throw new Error('useDatos debe usarse dentro de <DatosProvider>');
  return ctx;
}
