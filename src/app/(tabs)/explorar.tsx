import { FontAwesome } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useIsFocused } from 'expo-router';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Boton, Cargando, Chip, Encabezado, ErrorConReintentar, Vacio } from '@/componentes/ui';
import { useAgitar } from '@/lib/agitar';
import { avisar } from '@/lib/avisos';
import { ErrorApi, animeAlAzar, obtenerAnimes, temporadaEnEspanol, temporadaActual, tituloDe, type AnimeResumen, type Modo } from '@/lib/anilist';
import { usePaleta, type Paleta } from '@/lib/tema';

type Estado = 'cargando' | 'listo' | 'error';

/** Pantalla 2 · Explorar: temporada actual o top, buscador, paginación y "agita para un anime al azar". */
export default function Explorar() {
  const { c } = usePaleta();
  const styles = getStyles(c);
  const insets = useSafeAreaInsets();
  const enPantalla = useIsFocused();

  const [modo, setModo] = useState<Modo>('temporada');
  const [busqueda, setBusqueda] = useState('');
  const [busquedaAplicada, setBusquedaAplicada] = useState('');
  const [animes, setAnimes] = useState<AnimeResumen[]>([]);
  const [pagina, setPagina] = useState(1);
  const [hayMas, setHayMas] = useState(false);
  const [estado, setEstado] = useState<Estado>('cargando');
  const [error, setError] = useState('');
  const [cargandoMas, setCargandoMas] = useState(false);
  const [errorMas, setErrorMas] = useState('');
  const [refrescando, setRefrescando] = useState(false);
  const [buscandoAzar, setBuscandoAzar] = useState(false);

  // Permite cancelar una petición vieja si el usuario escribe otra búsqueda o cambia de modo
  const peticion = useRef<AbortController | null>(null);

  // Cada vez que cambia el modo, la búsqueda o `intento` se pide la página 1
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    const control = new AbortController();
    peticion.current = control;
    obtenerAnimes(1, modo, busquedaAplicada, control.signal)
      .then((datos) => {
        setAnimes(datos.animes);
        setPagina(1);
        setHayMas(datos.hayMas);
        setEstado('listo');
      })
      .catch((e) => {
        if (control.signal.aborted) return; // la reemplazó otra petición
        setError(e instanceof ErrorApi ? e.message : 'Ocurrió un error inesperado.');
        setEstado('error');
      })
      .finally(() => {
        if (!control.signal.aborted) setRefrescando(false);
      });
    return () => control.abort();
  }, [modo, busquedaAplicada, intento]);

  /** Vuelve a pedir la página 1 (Reintentar o jalar para refrescar). */
  const recargar = (comoRefresco = false) => {
    if (comoRefresco) setRefrescando(true);
    else setEstado('cargando');
    setErrorMas('');
    setIntento((n) => n + 1);
  };

  const cambiarModo = (m: Modo) => {
    if (m === modo && !busquedaAplicada) return;
    setBusqueda('');
    setBusquedaAplicada('');
    setEstado('cargando');
    setModo(m);
  };

  /** Paginación: pide los siguientes 20 al llegar al final. */
  const cargarMas = async () => {
    if (!hayMas || cargandoMas || estado !== 'listo') return;
    const control = peticion.current ?? new AbortController();
    setCargandoMas(true);
    setErrorMas('');
    try {
      const datos = await obtenerAnimes(pagina + 1, modo, busquedaAplicada, control.signal);
      setAnimes((prev) => {
        const ids = new Set(prev.map((a) => a.id));
        return [...prev, ...datos.animes.filter((a) => !ids.has(a.id))];
      });
      setPagina((p) => p + 1);
      setHayMas(datos.hayMas);
    } catch (e) {
      if (!control.signal.aborted) setErrorMas(e instanceof ErrorApi ? e.message : 'No se pudieron cargar más.');
    } finally {
      setCargandoMas(false);
    }
  };

  // Buscador: espera 400 ms después de la última tecla
  useEffect(() => {
    const t = setTimeout(() => {
      const texto = busqueda.trim();
      if (texto === busquedaAplicada) return;
      setEstado('cargando');
      setBusquedaAplicada(texto);
    }, 400);
    return () => clearTimeout(t);
  }, [busqueda, busquedaAplicada]);

  // Acelerómetro: al agitar el teléfono se abre un anime al azar
  const sorprender = useCallback(async () => {
    if (buscandoAzar) return;
    setBuscandoAzar(true);
    try {
      const id = await animeAlAzar();
      router.push(`/anime/${id}`);
    } catch (e) {
      avisar('No se pudo', e instanceof ErrorApi ? e.message : 'Intenta otra vez.');
    } finally {
      setBuscandoAzar(false);
    }
  }, [buscandoAzar]);
  const hayAcelerometro = useAgitar(sorprender, enPantalla);

  const abrir = useCallback((id: number) => router.push(`/anime/${id}`), []);
  const { season, seasonYear } = temporadaActual();
  const subtitulo = busquedaAplicada
    ? `Resultados para “${busquedaAplicada}”`
    : modo === 'temporada'
      ? `Temporada ${temporadaEnEspanol(season, seasonYear)} · AniList`
      : 'Los más populares de todos los tiempos';

  return (
    <View style={[styles.pantalla, { paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right }]}>
      <View style={styles.encabezado}>
        <Encabezado titulo="Explorar" subtitulo={subtitulo} />
        <View style={styles.buscador}>
          <FontAwesome name="search" size={16} color={c.suave} />
          <TextInput
            style={styles.buscadorInput}
            value={busqueda}
            onChangeText={setBusqueda}
            placeholder="Buscar anime…"
            placeholderTextColor={c.suave}
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
          />
          {busqueda !== '' && (
            <Pressable onPress={() => setBusqueda('')} hitSlop={10} accessibilityLabel="Borrar búsqueda">
              <FontAwesome name="times-circle" size={18} color={c.suave} />
            </Pressable>
          )}
        </View>
        <View style={styles.filtros}>
          <Chip texto="Temporada" activo={modo === 'temporada' && !busquedaAplicada} onPress={() => cambiarModo('temporada')} />
          <Chip texto="Top" activo={modo === 'top' && !busquedaAplicada} onPress={() => cambiarModo('top')} />
          <View style={{ flex: 1 }} />
          <Pressable onPress={sorprender} disabled={buscandoAzar} style={({ pressed }) => [styles.azar, pressed && { opacity: 0.6 }]} accessibilityRole="button">
            {buscandoAzar ? <ActivityIndicator size="small" color={c.acento2} /> : <FontAwesome name="random" size={14} color={c.acento2} />}
            <Text style={[styles.azarTexto, { color: c.acento2 }]}>{hayAcelerometro ? 'Agita o toca' : 'Sorpréndeme'}</Text>
          </Pressable>
        </View>
      </View>

      {estado === 'cargando' && <Cargando mensaje="Cargando animes…" />}

      {estado === 'error' && <ErrorConReintentar mensaje={error} onReintentar={() => recargar()} />}

      {estado === 'listo' && (
        <FlatList
          data={animes}
          keyExtractor={(a) => String(a.id)}
          renderItem={({ item }) => <Fila anime={item} onPress={abrir} styles={styles} c={c} />}
          contentContainerStyle={styles.lista}
          onEndReached={cargarMas}
          onEndReachedThreshold={0.5}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl refreshing={refrescando} onRefresh={() => recargar(true)} tintColor={c.acento} colors={[c.acento]} />
          }
          ListEmptyComponent={<Vacio icono="search" mensaje={`No hay animes que coincidan con “${busquedaAplicada}”.`} />}
          ListFooterComponent={
            cargandoMas ? (
              <ActivityIndicator style={styles.pie} color={c.acento} />
            ) : errorMas ? (
              <View style={styles.pie}>
                <Text style={styles.mensajePequeno}>{errorMas}</Text>
                <Boton texto="Reintentar" icono="refresh" onPress={cargarMas} />
              </View>
            ) : !hayMas && animes.length > 0 ? (
              <Text style={[styles.mensajePequeno, styles.pie]}>No hay más resultados</Text>
            ) : undefined
          }
        />
      )}
    </View>
  );
}

const Fila = memo(function Fila({ anime, onPress, styles, c }: { anime: AnimeResumen; onPress: (id: number) => void; styles: ReturnType<typeof getStyles>; c: Paleta }) {
  return (
    <Pressable onPress={() => onPress(anime.id)} style={({ pressed }) => [styles.fila, pressed && { opacity: 0.7 }]}>
      <Image source={{ uri: anime.coverImage.large ?? undefined }} style={styles.portada} contentFit="cover" transition={150} />
      <View style={styles.filaTextos}>
        <Text style={styles.titulo} numberOfLines={2}>
          {tituloDe(anime.title)}
        </Text>
        <Text style={styles.detalle} numberOfLines={1}>
          {anime.averageScore ? `★ ${anime.averageScore}` : '★ —'} · {anime.episodes ? `${anime.episodes} eps` : '¿? eps'}
        </Text>
        <Text style={styles.generos} numberOfLines={1}>
          {anime.genres.slice(0, 3).join(' · ') || 'Sin géneros'}
        </Text>
      </View>
      <FontAwesome name="chevron-right" size={14} color={c.suave} />
    </Pressable>
  );
});

const getStyles = (c: Paleta) =>
  StyleSheet.create({
    pantalla: { flex: 1, backgroundColor: c.fondo },
    encabezado: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12, gap: 12 },
    buscador: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.tarjeta, borderWidth: 2, borderColor: c.borde, borderRadius: 999, paddingHorizontal: 16 },
    buscadorInput: { flex: 1, minWidth: 0, fontSize: 16, color: c.texto, paddingVertical: 10 },
    filtros: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    azar: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6 },
    azarTexto: { fontSize: 13, fontWeight: 'bold' },
    lista: { flexGrow: 1, paddingHorizontal: 20, paddingBottom: 16, gap: 10 },
    fila: { flexDirection: 'row', alignItems: 'center', backgroundColor: c.tarjeta, borderRadius: 14, padding: 8, gap: 12 },
    portada: { width: 58, height: 82, borderRadius: 8, backgroundColor: c.borde },
    filaTextos: { flex: 1, gap: 3 },
    titulo: { fontSize: 16, fontWeight: 'bold', color: c.texto },
    detalle: { fontSize: 14, color: c.suave },
    generos: { fontSize: 13, color: c.acento },
    mensajePequeno: { fontSize: 14, color: c.suave, textAlign: 'center' },
    pie: { paddingVertical: 20, alignItems: 'center', gap: 10 },
  });
