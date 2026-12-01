import { FontAwesome } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ExplosionDorada } from '@/componentes/ExplosionDorada';
import { Boton, Chip, Encabezado } from '@/componentes/ui';
import { useAgitar } from '@/lib/agitar';
import { ErrorApi, animeAlAzar, limpiarTexto, obtenerAnime, tituloDe, type AnimeDetalle } from '@/lib/anilist';
import { useDatos } from '@/lib/datos';
import { usePaleta, type Paleta } from '@/lib/tema';

const NATIVO = Platform.OS !== 'web';
const DORADO = '#F5B301';

/** Vibración corta (en web no hay). */
function vibrar(tipo: 'golpe' | 'exito') {
  if (Platform.OS === 'web') return;
  const p = tipo === 'golpe' ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy) : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  p.catch(() => {});
}

/**
 * Pantalla "Agita y descubre": el acelerómetro solo escucha aquí, así no se dispara
 * por accidente mientras navegas por la lista. Al agitar: explosión dorada y un anime al azar.
 */
export default function Agitar() {
  const { c } = usePaleta();
  const styles = getStyles(c);
  const insets = useSafeAreaInsets();
  const enPantalla = useIsFocused();
  const { lista, agregarALista } = useDatos();

  const [disparo, setDisparo] = useState(0);
  const [explotando, setExplotando] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [anime, setAnime] = useState<AnimeDetalle | null>(null);
  const [error, setError] = useState('');
  const ocupado = useRef(false);

  const descubrir = useCallback(async () => {
    if (ocupado.current) return; // ignora sacudidas mientras ya está buscando
    ocupado.current = true;
    vibrar('golpe');
    setError('');
    setAnime(null);
    setCargando(true);
    setExplotando(true);
    setDisparo((n) => n + 1);
    // Respaldo: si la animación se interrumpe (app en segundo plano), la pantalla no se queda atorada
    setTimeout(() => setExplotando(false), 1600);
    try {
      const id = await animeAlAzar();
      setAnime(await obtenerAnime(id));
    } catch (e) {
      setError(e instanceof ErrorApi ? e.message : 'Ocurrió un error inesperado.');
    } finally {
      setCargando(false);
      ocupado.current = false;
    }
  }, []);

  const hayAcelerometro = useAgitar(descubrir, enPantalla);

  const alTerminarExplosion = useCallback(() => setExplotando(false), []);
  const mostrarResultado = !explotando && !cargando && anime !== null;

  // Vibración de "¡encontrado!" cuando aparece la tarjeta
  useEffect(() => {
    if (mostrarResultado) vibrar('exito');
  }, [mostrarResultado]);

  const volver = () => (router.canGoBack() ? router.back() : router.replace('/explorar'));
  const enLista = anime ? lista.some((a) => a.id === anime.id) : false;
  const reposo = !explotando && !cargando && !anime && !error;

  return (
    <View style={[styles.pantalla, { paddingTop: insets.top + 16, paddingLeft: insets.left, paddingRight: insets.right }]}>
      <View style={styles.relleno}>
        <Encabezado titulo="Agita y descubre" subtitulo="Un anime al azar entre los 500 más populares" onVolver={volver} />
      </View>

      <ScrollView contentContainerStyle={[styles.contenido, { paddingBottom: insets.bottom + 24 }]}>
        {reposo && (
          <View style={styles.centro}>
            <TelefonoAgitandose color={DORADO} activo={enPantalla} />
            <Text style={styles.titular}>¡Agita tu teléfono para encontrar tu nuevo anime favorito!</Text>
            <Text style={styles.suave}>
              {hayAcelerometro === false ? 'Este dispositivo no tiene acelerómetro: usa el botón.' : 'Sacúdelo con fuerza, como si lanzaras una carta.'}
            </Text>
          </View>
        )}

        {/* Mientras explota o sigue cargando, se deja espacio para la animación */}
        {(explotando || (cargando && !explotando)) && (
          <View style={[styles.centro, styles.espacioExplosion]}>
            {!explotando && cargando ? (
              <>
                <ActivityIndicator size="large" color={DORADO} />
                <Text style={styles.suave}>Buscando tu anime…</Text>
              </>
            ) : null}
          </View>
        )}

        {!explotando && !cargando && error ? (
          <View style={styles.centro}>
            <FontAwesome name="wifi" size={48} color={c.peligro} />
            <Text style={styles.suave}>{error}</Text>
          </View>
        ) : null}

        {mostrarResultado && anime ? (
          <TarjetaResultado
            key={`${anime.id}-${disparo}`}
            anime={anime}
            enLista={enLista}
            onDetalle={() => router.push(`/anime/${anime.id}`)}
            onAgregar={() => agregarALista(anime, 'pendiente')}
            styles={styles}
          />
        ) : null}

        {!explotando && !cargando ? (
          <View style={styles.acciones}>
            <Boton
              texto={error ? 'Reintentar' : anime ? 'Agitar otra vez' : hayAcelerometro === false ? '¡Descubrir!' : 'O toca aquí'}
              icono={error ? 'refresh' : 'magic'}
              tipo={anime || hayAcelerometro === false || error ? 'primario' : 'secundario'}
              onPress={descubrir}
            />
            {anime && hayAcelerometro ? <Text style={styles.suave}>…o vuelve a agitar el teléfono</Text> : null}
          </View>
        ) : null}
      </ScrollView>

      <ExplosionDorada disparo={disparo} alTerminar={alTerminarExplosion} />
    </View>
  );
}

/** Ícono de teléfono que se mueve de lado a lado para invitar a agitar. */
function TelefonoAgitandose({ color, activo }: { color: string; activo: boolean }) {
  const giro = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    if (!activo) return;
    const paso = (a: number, ms: number) => Animated.timing(giro, { toValue: a, duration: ms, easing: Easing.inOut(Easing.quad), useNativeDriver: NATIVO });
    const animacion = Animated.loop(Animated.sequence([paso(1, 90), paso(-1, 180), paso(1, 180), paso(-1, 180), paso(0, 90), Animated.delay(900)]));
    animacion.start();
    return () => animacion.stop();
  }, [activo, giro]);
  const rotate = giro.interpolate({ inputRange: [-1, 1], outputRange: ['-18deg', '18deg'] });
  return (
    <Animated.View style={{ transform: [{ rotate }] }}>
      <FontAwesome name="mobile" size={120} color={color} />
    </Animated.View>
  );
}

/** Tarjeta del anime encontrado: aparece creciendo con un pequeño rebote. */
function TarjetaResultado({
  anime,
  enLista,
  onDetalle,
  onAgregar,
  styles,
}: {
  anime: AnimeDetalle;
  enLista: boolean;
  onDetalle: () => void;
  onAgregar: () => void;
  styles: ReturnType<typeof getStyles>;
}) {
  const entrada = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    Animated.spring(entrada, { toValue: 1, friction: 5, tension: 60, useNativeDriver: NATIVO }).start();
  }, [entrada]);

  const sinopsis = limpiarTexto(anime.description);
  return (
    <Animated.View
      style={[
        styles.tarjeta,
        { opacity: entrada, transform: [{ scale: entrada.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] },
      ]}>
      <Text style={styles.encontrado}>✦ ¡TU NUEVO ANIME! ✦</Text>
      <Pressable onPress={onDetalle} style={styles.tarjetaFila}>
        <Image source={{ uri: anime.coverImage.large ?? undefined }} style={styles.portada} contentFit="cover" transition={200} />
        <View style={styles.tarjetaTextos}>
          <Text style={styles.titulo} numberOfLines={3}>
            {tituloDe(anime.title)}
          </Text>
          <Text style={styles.suaveIzq}>
            {anime.averageScore ? `★ ${anime.averageScore}` : '★ —'} · {anime.episodes ? `${anime.episodes} eps` : '¿? eps'}
          </Text>
          <View style={styles.chips}>
            {anime.genres.slice(0, 3).map((g) => (
              <Chip key={g} texto={g} />
            ))}
          </View>
        </View>
      </Pressable>
      {sinopsis ? (
        <Text style={styles.sinopsis} numberOfLines={4}>
          {sinopsis}
        </Text>
      ) : null}
      <View style={styles.botones}>
        <Boton texto="Ver detalle" icono="film" onPress={onDetalle} />
        <Boton texto={enLista ? 'En tu lista' : 'Guardar para después'} icono={enLista ? 'check' : 'bookmark-o'} tipo="secundario" deshabilitado={enLista} onPress={onAgregar} />
      </View>
    </Animated.View>
  );
}

const getStyles = (c: Paleta) =>
  StyleSheet.create({
    pantalla: { flex: 1, backgroundColor: c.fondo },
    relleno: { paddingHorizontal: 20 },
    contenido: { flexGrow: 1, padding: 20, gap: 20, justifyContent: 'center' },
    centro: { alignItems: 'center', gap: 16, paddingHorizontal: 10 },
    espacioExplosion: { minHeight: 320, justifyContent: 'center' },
    titular: { fontSize: 24, fontWeight: 'bold', color: c.texto, textAlign: 'center', lineHeight: 31 },
    suave: { fontSize: 15, color: c.suave, textAlign: 'center' },
    suaveIzq: { fontSize: 14, color: c.suave },
    acciones: { alignItems: 'center', gap: 8 },
    tarjeta: { backgroundColor: c.tarjeta, borderRadius: 20, borderWidth: 3, borderColor: DORADO, padding: 16, gap: 12 },
    encontrado: { color: DORADO, fontWeight: 'bold', textAlign: 'center', letterSpacing: 1.5 },
    tarjetaFila: { flexDirection: 'row', gap: 14 },
    portada: { width: 100, height: 142, borderRadius: 10, backgroundColor: c.borde },
    tarjetaTextos: { flex: 1, gap: 6 },
    titulo: { fontSize: 19, fontWeight: 'bold', color: c.texto },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    sinopsis: { fontSize: 14, lineHeight: 20, color: c.texto },
    botones: { gap: 10 },
  });
