import { FontAwesome } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { memo, useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Boton, Encabezado, Vacio } from '@/componentes/ui';
import { confirmar } from '@/lib/avisos';
import { useDatos, type EstadoLista, type ItemLista } from '@/lib/datos';
import { usePaleta, type Paleta } from '@/lib/tema';

const PESTANAS: { estado: EstadoLista; nombre: string; vacio: string }[] = [
  { estado: 'viendo', nombre: 'Viendo', vacio: 'No estás viendo ningún anime. Busca uno en Explorar y agrégalo.' },
  { estado: 'pendiente', nombre: 'Pendiente', vacio: 'Aquí van los animes que quieres ver después.' },
  { estado: 'terminado', nombre: 'Terminado', vacio: 'Todavía no terminas ningún anime. ¡Ánimo!' },
];

/** Pantalla 4 · Mi lista: progreso guardado en el teléfono, con −/+1 por episodio. */
export default function MiLista() {
  const { c } = usePaleta();
  const styles = getStyles(c);
  const insets = useSafeAreaInsets();
  const { lista, cambiarEpisodio, quitarDeLista } = useDatos();
  const [pestana, setPestana] = useState<EstadoLista>('viendo');

  const visibles = useMemo(() => lista.filter((a) => a.estado === pestana).sort((a, b) => b.actualizado - a.actualizado), [lista, pestana]);
  const conteo = (e: EstadoLista) => lista.filter((a) => a.estado === e).length;

  const abrir = useCallback((id: number) => router.push(`/anime/${id}`), []);
  const quitar = useCallback(
    async (item: ItemLista) => {
      if (await confirmar('Quitar de Mi lista', `¿Quitar “${item.titulo}”?`, 'Quitar', true)) quitarDeLista(item.id);
    },
    [quitarDeLista],
  );

  const info = PESTANAS.find((p) => p.estado === pestana)!;

  return (
    <View style={[styles.pantalla, { paddingTop: insets.top + 16, paddingLeft: insets.left, paddingRight: insets.right }]}>
      <View style={styles.relleno}>
        <Encabezado titulo="Mi lista" subtitulo={lista.length === 1 ? '1 anime guardado en tu teléfono' : `${lista.length} animes guardados en tu teléfono`} />
        <View style={styles.pestanas} accessibilityRole="tablist">
          {PESTANAS.map((p) => {
            const activa = p.estado === pestana;
            return (
              <Pressable
                key={p.estado}
                onPress={() => setPestana(p.estado)}
                accessibilityRole="tab"
                accessibilityState={{ selected: activa }}
                style={[styles.pestana, activa && { borderBottomColor: c.acento }]}>
                <Text style={[styles.pestanaTexto, { color: activa ? c.acento : c.suave }]}>
                  {p.nombre} ({conteo(p.estado)})
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <FlatList
        data={visibles}
        keyExtractor={(a) => String(a.id)}
        renderItem={({ item }) => <Fila item={item} onAbrir={abrir} onCambiar={cambiarEpisodio} onQuitar={quitar} styles={styles} c={c} />}
        contentContainerStyle={styles.lista}
        ListEmptyComponent={
          <Vacio icono="list-ul" mensaje={info.vacio}>
            {pestana === 'viendo' ? <Boton texto="Ir a Explorar" icono="compass" onPress={() => router.navigate('/explorar')} /> : null}
          </Vacio>
        }
      />
    </View>
  );
}

const Fila = memo(function Fila({
  item,
  onAbrir,
  onCambiar,
  onQuitar,
  styles,
  c,
}: {
  item: ItemLista;
  onAbrir: (id: number) => void;
  onCambiar: (id: number, cambio: number) => void;
  onQuitar: (item: ItemLista) => void;
  styles: ReturnType<typeof getStyles>;
  c: Paleta;
}) {
  const progreso = item.episodios ? Math.min(1, item.episodio / item.episodios) : 0;
  return (
    <Pressable onPress={() => onAbrir(item.id)} onLongPress={() => onQuitar(item)} style={({ pressed }) => [styles.fila, pressed && { opacity: 0.8 }]}>
      <Image source={{ uri: item.portada ?? undefined }} style={styles.portada} contentFit="cover" transition={150} />
      <View style={styles.filaTextos}>
        <Text style={styles.titulo} numberOfLines={1}>
          {item.titulo}
        </Text>
        <Text style={styles.ep}>
          Ep {item.episodio} / {item.episodios ?? '?'}
        </Text>
        {item.episodios ? (
          <View style={styles.barra}>
            <View style={[styles.barraLlena, { width: `${progreso * 100}%` }]} />
          </View>
        ) : null}
        <View style={styles.botones}>
          <Pressable onPress={() => onCambiar(item.id, -1)} hitSlop={6} style={({ pressed }) => [styles.boton, styles.botonMenos, pressed && { opacity: 0.6 }]} accessibilityLabel="Restar un episodio">
            <FontAwesome name="minus" size={12} color={c.acento} />
          </Pressable>
          <Pressable onPress={() => onCambiar(item.id, 1)} hitSlop={6} style={({ pressed }) => [styles.boton, styles.botonMas, pressed && { opacity: 0.6 }]} accessibilityLabel="Sumar un episodio">
            <Text style={styles.botonMasTexto}>+1</Text>
          </Pressable>
          <View style={{ flex: 1 }} />
          <Pressable onPress={() => onQuitar(item)} hitSlop={8} accessibilityLabel={`Quitar ${item.titulo}`}>
            <FontAwesome name="trash-o" size={18} color={c.suave} />
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
});

const getStyles = (c: Paleta) =>
  StyleSheet.create({
    pantalla: { flex: 1, backgroundColor: c.fondo },
    relleno: { paddingHorizontal: 20, gap: 14 },
    pestanas: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: c.borde },
    pestana: { flex: 1, alignItems: 'center', paddingVertical: 10, borderBottomWidth: 3, borderBottomColor: 'transparent' },
    pestanaTexto: { fontSize: 14, fontWeight: 'bold' },
    lista: { flexGrow: 1, padding: 20, gap: 10 },
    fila: { flexDirection: 'row', backgroundColor: c.tarjeta, borderRadius: 14, padding: 8, gap: 12 },
    portada: { width: 64, height: 92, borderRadius: 8, backgroundColor: c.borde },
    filaTextos: { flex: 1, gap: 4 },
    titulo: { fontSize: 16, fontWeight: 'bold', color: c.texto },
    ep: { fontSize: 14, color: c.suave },
    barra: { height: 6, borderRadius: 3, backgroundColor: c.borde, overflow: 'hidden' },
    barraLlena: { height: '100%', backgroundColor: c.acento },
    botones: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 },
    boton: { height: 30, minWidth: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
    botonMenos: { borderWidth: 2, borderColor: c.acento },
    botonMas: { backgroundColor: c.acento },
    botonMasTexto: { color: c.sobreAcento, fontWeight: 'bold' },
  });
