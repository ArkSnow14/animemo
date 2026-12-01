import { FontAwesome } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Boton, Cargando, Encabezado, ErrorConReintentar } from '@/componentes/ui';
import { ErrorApi, cumpleanos, generoEnEspanol, limpiarTexto, obtenerPersonaje, tituloDe, type PersonajeApi } from '@/lib/anilist';
import { useDatos } from '@/lib/datos';
import { RAREZAS, estrellas, formatearNumero, rarezaDe } from '@/lib/rareza';
import { usePaleta, type Paleta } from '@/lib/tema';

/**
 * Ficha de un personaje de la galería. Lo guardado (foto, nombre, anime, rareza) se ve siempre,
 * incluso sin internet; la descripción, edad y cumpleaños se piden a AniList.
 */
export default function FichaPersonaje() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const idNum = Number(id);
  const { c } = usePaleta();
  const styles = getStyles(c);
  const insets = useSafeAreaInsets();
  const { galeria } = useDatos();
  const carta = galeria.find((x) => x.id === idNum);

  const [extra, setExtra] = useState<PersonajeApi | null>(null);
  const [error, setError] = useState('');
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    const control = new AbortController();
    obtenerPersonaje(idNum, control.signal)
      .then(setExtra)
      .catch((e) => {
        if (!control.signal.aborted) setError(e instanceof ErrorApi ? e.message : 'No se pudo cargar la información.');
      });
    return () => control.abort();
  }, [idNum, intento]);

  const reintentar = () => {
    setError('');
    setIntento((n) => n + 1);
  };

  const volver = () => (router.canGoBack() ? router.back() : router.replace('/galeria'));

  // Personaje que no está en la galería (por ejemplo, un enlace viejo): se muestra solo lo de la API
  const nombre = carta?.nombre ?? extra?.name.full ?? '';
  const nativo = carta?.nativo ?? extra?.name.native ?? null;
  const imagen = carta?.imagen ?? extra?.image.large ?? null;
  const favoritos = extra?.favourites ?? carta?.favoritos ?? 0;
  const anime = carta?.anime ?? (extra?.media.nodes[0] ? tituloDe(extra.media.nodes[0].title) : null);
  const animeId = carta?.animeId ?? (extra?.media.nodes[0]?.type === 'ANIME' ? extra.media.nodes[0].id : null);

  if (!carta && !extra)
    return (
      <View style={[styles.pantalla, { paddingTop: insets.top + 16 }]}>
        <View style={styles.relleno}>
          <Encabezado titulo="Personaje" onVolver={volver} />
        </View>
        {error ? <ErrorConReintentar mensaje={error} onReintentar={reintentar} /> : <Cargando mensaje="Cargando personaje…" />}
      </View>
    );

  const r = rarezaDe(favoritos);
  const descripcion = limpiarTexto(extra?.description);
  const datos: [string, string][] = [
    ['Rareza', `${estrellas(r)} ${RAREZAS[r].nombre}`],
    ['Favoritos', formatearNumero(favoritos)],
    ['Género', extra ? generoEnEspanol(extra.gender) : '…'],
    ['Edad', extra ? (extra.age ?? 'Desconocida') : '…'],
    ['Cumpleaños', extra ? cumpleanos(extra.dateOfBirth) : '…'],
    ['Veces que salió', carta ? String(carta.veces) : '—'],
  ];

  return (
    <ScrollView style={styles.pantalla} contentContainerStyle={[styles.relleno, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24, gap: 16 }]}>
      <Encabezado titulo={nombre} subtitulo={nativo ?? undefined} onVolver={volver} />

      <View style={styles.cabecera}>
        <Image source={{ uri: imagen ?? undefined }} style={[styles.foto, { borderColor: RAREZAS[r].color }]} contentFit="cover" transition={200} />
        <View style={styles.cabeceraTextos}>
          <Text style={[styles.rareza, { color: RAREZAS[r].color }]}>{RAREZAS[r].nombre.toUpperCase()}</Text>
          <Text style={styles.suave}>Aparece en</Text>
          <Text style={styles.anime}>{anime ?? 'Desconocido'}</Text>
          {animeId ? <Boton texto="Ver anime" icono="film" tipo="secundario" onPress={() => router.push(`/anime/${animeId}`)} style={styles.botonChico} /> : null}
          {carta ? <Text style={styles.suave}>En tu galería desde el {new Date(carta.obtenido).toLocaleDateString('es-MX')}</Text> : null}
        </View>
      </View>

      <View style={styles.tabla}>
        {datos.map(([k, v]) => (
          <View key={k} style={styles.celda}>
            <Text style={styles.celdaClave}>{k}</Text>
            <Text style={styles.celdaValor}>{v}</Text>
          </View>
        ))}
      </View>

      <Text style={styles.seccion}>Descripción</Text>
      {error ? (
        <View style={styles.aviso}>
          <FontAwesome name="wifi" size={16} color={c.peligro} />
          <Text style={[styles.suave, { flex: 1 }]}>{error} Lo guardado en tu galería sí se ve sin internet.</Text>
          <Boton texto="Reintentar" tipo="secundario" onPress={reintentar} style={styles.botonChico} />
        </View>
      ) : !extra ? (
        <ActivityIndicator color={c.acento} />
      ) : (
        <Text style={styles.descripcion}>{descripcion || 'Este personaje no tiene descripción en AniList.'}</Text>
      )}
    </ScrollView>
  );
}

const getStyles = (c: Paleta) =>
  StyleSheet.create({
    pantalla: { flex: 1, backgroundColor: c.fondo },
    relleno: { paddingHorizontal: 20 },
    cabecera: { flexDirection: 'row', gap: 16 },
    foto: { width: 130, height: 185, borderRadius: 14, borderWidth: 3, backgroundColor: c.borde },
    cabeceraTextos: { flex: 1, gap: 6, justifyContent: 'center' },
    rareza: { fontSize: 15, fontWeight: 'bold', letterSpacing: 1 },
    anime: { fontSize: 17, fontWeight: 'bold', color: c.texto },
    suave: { fontSize: 13, color: c.suave },
    botonChico: { paddingVertical: 6, paddingHorizontal: 14, alignSelf: 'flex-start' },
    tabla: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: c.tarjeta, borderRadius: 14, padding: 6 },
    celda: { width: '50%', padding: 8 },
    celdaClave: { fontSize: 12, color: c.suave, textTransform: 'uppercase', letterSpacing: 0.5 },
    celdaValor: { fontSize: 15, color: c.texto, fontWeight: '600', marginTop: 2 },
    seccion: { fontSize: 18, fontWeight: 'bold', color: c.texto },
    descripcion: { fontSize: 15, lineHeight: 23, color: c.texto },
    aviso: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.tarjeta, borderRadius: 12, padding: 12 },
  });
