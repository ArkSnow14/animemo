import { FontAwesome } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EditorEpisodio, type DatosEditor } from '@/componentes/EditorEpisodio';
import { Boton, Cargando, Chip, Encabezado, ErrorConReintentar } from '@/componentes/ui';
import { avisar, confirmar } from '@/lib/avisos';
import {
  ErrorApi,
  estadoEnEspanol,
  formatoEnEspanol,
  limpiarTexto,
  obtenerAnime,
  temporadaEnEspanol,
  tituloDe,
  type AnimeDetalle,
} from '@/lib/anilist';
import { episodiosEmitidos, limiteEpisodios, useDatos, type EstadoLista } from '@/lib/datos';
import { dentroDe } from '@/lib/fechas';
import { avisarEpisodio, hayAvisoDeEpisodio, pedirPermisoNotificaciones, quitarAvisoDeEpisodio } from '@/lib/notificaciones';
import { usePaleta, type Paleta } from '@/lib/tema';

const NOMBRES_ESTADO: Record<EstadoLista, string> = { viendo: 'Viendo', pendiente: 'Pendiente', terminado: 'Terminado' };

/** Pantalla 3 · Detalle de un anime, con botón para agregarlo a Mi lista. */
export default function DetalleAnime() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const idNum = Number(id);
  const { c } = usePaleta();
  const styles = getStyles(c);
  const insets = useSafeAreaInsets();
  const { lista, agregarALista, quitarDeLista, cambiarEstado, cambiarEpisodio, fijarEpisodio, actualizarEpisodios } = useDatos();
  // Ventana para escribir el episodio: al agregar (con el estado elegido) o al editar
  const [editor, setEditor] = useState<{ estado: EstadoLista | null } | null>(null);

  const [anime, setAnime] = useState<AnimeDetalle | null>(null);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState(false);

  const [intento, setIntento] = useState(0);

  useEffect(() => {
    const control = new AbortController();
    obtenerAnime(idNum, control.signal)
      .then((a) => {
        setAnime(a);
        actualizarEpisodios(a); // si ya está en tu lista, guarda el total y los emitidos más recientes
      })
      .catch((e) => {
        if (!control.signal.aborted) setError(e instanceof ErrorApi ? e.message : 'Ocurrió un error inesperado.');
      });
    hayAvisoDeEpisodio(idNum).then(setAviso);
    return () => control.abort();
  }, [idNum, intento, actualizarEpisodios]);

  const reintentar = () => {
    setError('');
    setIntento((n) => n + 1);
  };

  const volver = () => (router.canGoBack() ? router.back() : router.replace('/explorar'));
  const enLista = lista.find((a) => a.id === idNum);

  const alternarAviso = async () => {
    if (!anime?.nextAiringEpisode) return;
    if (aviso) {
      await quitarAvisoDeEpisodio(idNum);
      setAviso(false);
      return;
    }
    const permiso = await pedirPermisoNotificaciones();
    if (permiso === 'no-disponible') return avisar('No disponible', 'Las notificaciones solo funcionan en el teléfono.');
    if (permiso !== 'concedido')
      return avisar('Sin permiso', 'Sin el permiso de notificaciones no podemos avisarte, pero puedes seguir usando la app normalmente.');
    await avisarEpisodio(idNum, tituloDe(anime.title), anime.nextAiringEpisode.episode, anime.nextAiringEpisode.airingAt);
    setAviso(true);
  };

  const quitar = async () => {
    if (await confirmar('Quitar de Mi lista', `¿Quitar “${enLista?.titulo}”? Se pierde el episodio en que ibas.`, 'Quitar', true)) quitarDeLista(idNum);
  };

  if (error)
    return (
      <View style={[styles.pantalla, { paddingTop: insets.top + 16 }]}>
        <View style={styles.relleno}>
          <Encabezado titulo="Detalle" onVolver={volver} />
        </View>
        <ErrorConReintentar mensaje={error} onReintentar={reintentar} />
      </View>
    );

  if (!anime)
    return (
      <View style={[styles.pantalla, { paddingTop: insets.top + 16 }]}>
        <View style={styles.relleno}>
          <Encabezado titulo="Detalle" onVolver={volver} />
        </View>
        <Cargando mensaje="Cargando anime…" />
      </View>
    );

  const titulo = tituloDe(anime.title);
  const datosEditor: DatosEditor | null = editor
    ? {
        titulo,
        inicial: enLista?.episodio ?? 0,
        total: anime.episodes,
        emitidos: episodiosEmitidos(anime),
        textoGuardar: editor.estado ? `Agregar a ${NOMBRES_ESTADO[editor.estado]}` : 'Guardar',
      }
    : null;
  const sinopsis = limpiarTexto(anime.description) || 'Este anime todavía no tiene sinopsis.';
  const datos: [string, string][] = [
    ['Calificación', anime.averageScore ? `★ ${anime.averageScore} / 100` : 'Sin calificar'],
    ['Episodios', anime.episodes ? String(anime.episodes) : 'Por confirmar'],
    ['Estudio', anime.studios.nodes.map((s) => s.name).join(', ') || 'Desconocido'],
    ['Temporada', temporadaEnEspanol(anime.season, anime.seasonYear)],
    ['Formato', formatoEnEspanol(anime.format)],
    ['Estado', estadoEnEspanol(anime.status)],
  ];

  return (
    <ScrollView style={styles.pantalla} contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
      {anime.bannerImage ? <Image source={{ uri: anime.bannerImage }} style={styles.banner} contentFit="cover" /> : <View style={[styles.banner, { backgroundColor: anime.coverImage.color ?? c.acento }]} />}
      <View style={[styles.volver, { top: insets.top + 10 }]}>
        <Boton texto="Volver" icono="chevron-left" tipo="primario" onPress={volver} style={styles.botonVolver} />
      </View>

      <View style={[styles.relleno, styles.cabecera]}>
        <Image source={{ uri: anime.coverImage.large ?? undefined }} style={styles.portada} contentFit="cover" />
        <View style={styles.cabeceraTextos}>
          <Text style={styles.titulo}>{titulo}</Text>
          {anime.title.native && anime.title.native !== titulo ? <Text style={styles.nativo}>{anime.title.native}</Text> : null}
        </View>
      </View>

      <View style={[styles.relleno, styles.cuerpo]}>
        <View style={styles.tabla}>
          {datos.map(([k, v]) => (
            <View key={k} style={styles.celda}>
              <Text style={styles.celdaClave}>{k}</Text>
              <Text style={styles.celdaValor} numberOfLines={2}>
                {v}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.chips}>
          {anime.genres.map((g) => (
            <Chip key={g} texto={g} />
          ))}
        </View>

        {anime.nextAiringEpisode ? (
          <View style={styles.proximo}>
            <FontAwesome name="bell" size={18} color={c.acento} />
            <Text style={styles.proximoTexto}>
              Ep. {anime.nextAiringEpisode.episode} sale {dentroDe(anime.nextAiringEpisode.airingAt)}
            </Text>
            <Boton texto={aviso ? 'Avisando' : 'Avisarme'} icono={aviso ? 'check' : 'bell-o'} tipo={aviso ? 'primario' : 'secundario'} onPress={alternarAviso} style={styles.botonChico} />
          </View>
        ) : null}

        {/* Mi lista */}
        {enLista ? (
          <View style={styles.miLista}>
            <Text style={styles.seccion}>En Mi lista</Text>
            <View style={styles.chips}>
              {(Object.keys(NOMBRES_ESTADO) as EstadoLista[]).map((e) => (
                <Chip key={e} texto={NOMBRES_ESTADO[e]} activo={enLista.estado === e} onPress={() => cambiarEstado(idNum, e)} />
              ))}
            </View>
            <View style={styles.episodios}>
              <Boton texto="−" tipo="secundario" onPress={() => cambiarEpisodio(idNum, -1)} style={styles.botonEp} />
              <Pressable onPress={() => setEditor({ estado: null })} style={({ pressed }) => [styles.episodioToque, pressed && { opacity: 0.6 }]} accessibilityRole="button" accessibilityLabel="Escribir episodio">
                <Text style={styles.episodioTexto}>
                  Episodio {enLista.episodio}
                  {enLista.episodios ? ` de ${enLista.episodios}` : limiteEpisodios(enLista) !== null ? ` · han salido ${limiteEpisodios(enLista)}` : ''}
                </Text>
                <Text style={styles.episodioAyuda}>
                  <FontAwesome name="pencil" size={11} /> toca para escribirlo
                </Text>
              </Pressable>
              <Boton texto="+1" onPress={() => cambiarEpisodio(idNum, 1)} style={styles.botonEp} />
            </View>
            <Boton texto="Quitar de Mi lista" icono="trash" tipo="peligro" onPress={quitar} />
          </View>
        ) : (
          <View style={styles.miLista}>
            <Text style={styles.seccion}>Agregar a Mi lista como…</Text>
            <View style={styles.agregar}>
              {(Object.keys(NOMBRES_ESTADO) as EstadoLista[]).map((e) => (
                <Boton key={e} texto={NOMBRES_ESTADO[e]} tipo={e === 'viendo' ? 'primario' : 'secundario'} onPress={() => (e === 'terminado' ? agregarALista(anime, e) : setEditor({ estado: e }))} style={styles.botonAgregar} />
              ))}
            </View>
          </View>
        )}

        <Text style={styles.seccion}>Sinopsis</Text>
        <Text style={styles.sinopsis}>{sinopsis}</Text>
      </View>

      <EditorEpisodio
        datos={datosEditor}
        onCerrar={() => setEditor(null)}
        onGuardar={(ep) => {
          if (editor?.estado) agregarALista(anime, editor.estado, ep);
          else fijarEpisodio(idNum, ep);
          setEditor(null);
        }}
      />
    </ScrollView>
  );
}

const getStyles = (c: Paleta) =>
  StyleSheet.create({
    pantalla: { flex: 1, backgroundColor: c.fondo },
    relleno: { paddingHorizontal: 20 },
    banner: { width: '100%', height: 170 },
    volver: { position: 'absolute', left: 16 },
    botonVolver: { paddingVertical: 6, paddingHorizontal: 14 },
    cabecera: { flexDirection: 'row', gap: 14, marginTop: -56, alignItems: 'flex-end' },
    portada: { width: 110, height: 156, borderRadius: 12, borderWidth: 3, borderColor: c.fondo, backgroundColor: c.borde },
    cabeceraTextos: { flex: 1, paddingBottom: 4 },
    titulo: { fontSize: 22, fontWeight: 'bold', color: c.texto },
    nativo: { fontSize: 14, color: c.suave, marginTop: 2 },
    cuerpo: { gap: 16, marginTop: 16 },
    tabla: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: c.tarjeta, borderRadius: 14, padding: 6 },
    celda: { width: '50%', padding: 8 },
    celdaClave: { fontSize: 12, color: c.suave, textTransform: 'uppercase', letterSpacing: 0.5 },
    celdaValor: { fontSize: 15, color: c.texto, fontWeight: '600', marginTop: 2 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    proximo: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 2, borderColor: c.acento, borderRadius: 14, padding: 12 },
    proximoTexto: { flex: 1, color: c.acento, fontSize: 15, fontWeight: '600' },
    botonChico: { paddingVertical: 6, paddingHorizontal: 12 },
    miLista: { gap: 12, backgroundColor: c.tarjeta, borderRadius: 14, padding: 14 },
    seccion: { fontSize: 18, fontWeight: 'bold', color: c.texto },
    episodios: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    episodioToque: { flex: 1, alignItems: 'center', paddingVertical: 4 },
    episodioTexto: { textAlign: 'center', fontSize: 16, color: c.texto, fontWeight: '600' },
    episodioAyuda: { fontSize: 11, color: c.acento, marginTop: 2 },
    botonEp: { paddingVertical: 8, paddingHorizontal: 18 },
    agregar: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    botonAgregar: { paddingVertical: 8, paddingHorizontal: 16 },
    sinopsis: { fontSize: 15, lineHeight: 23, color: c.texto },
  });
