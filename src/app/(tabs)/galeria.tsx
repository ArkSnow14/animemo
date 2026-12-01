import { FontAwesome } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CartaMini } from '@/componentes/CartaPersonaje';
import { Boton, Chip, Vacio } from '@/componentes/ui';
import { useDatos } from '@/lib/datos';
import { elegirFotoDePerfil } from '@/lib/foto';
import { RAREZAS, rarezaDe, type Rareza } from '@/lib/rareza';
import { usePaleta, type Paleta } from '@/lib/tema';

type Orden = 'recientes' | 'rareza' | 'nombre';
const ORDEN_RAREZA: Rareza[] = ['legendario', 'epico', 'raro', 'comun'];
const ESPACIO = 10;

/** Pantalla 5 · Galería de personajes coleccionados + perfil con foto (cámara o galería). */
export default function Galeria() {
  const { c } = usePaleta();
  const styles = getStyles(c);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { galeria, perfil, cambiarPerfil } = useDatos();
  const [orden, setOrden] = useState<Orden>('recientes');
  const [cambiandoFoto, setCambiandoFoto] = useState(false);

  const columnas = width >= 700 ? 5 : 3;
  const anchoUtil = Math.min(width, 900) - insets.left - insets.right - 40;
  const ancho = Math.floor((anchoUtil - ESPACIO * (columnas - 1)) / columnas);

  const ordenadas = useMemo(() => {
    const copia = [...galeria];
    if (orden === 'recientes') copia.sort((a, b) => b.obtenido - a.obtenido);
    if (orden === 'nombre') copia.sort((a, b) => a.nombre.localeCompare(b.nombre));
    if (orden === 'rareza') copia.sort((a, b) => b.favoritos - a.favoritos);
    return copia;
  }, [galeria, orden]);

  const resumen = useMemo(() => {
    const cuenta: Record<Rareza, number> = { legendario: 0, epico: 0, raro: 0, comun: 0 };
    for (const carta of galeria) cuenta[rarezaDe(carta.favoritos)]++;
    return cuenta;
  }, [galeria]);

  const cambiarFoto = async () => {
    setCambiandoFoto(true);
    try {
      const uri = await elegirFotoDePerfil();
      if (uri) cambiarPerfil({ foto: uri });
    } finally {
      setCambiandoFoto(false);
    }
  };

  const abrir = useCallback((id: number) => router.push(`/personaje/${id}`), []);

  const cabecera = (
    <View style={styles.cabecera}>
      <View style={styles.perfil}>
        <Pressable onPress={cambiarFoto} disabled={cambiandoFoto} accessibilityRole="button" accessibilityLabel="Cambiar foto de perfil" style={({ pressed }) => pressed && { opacity: 0.7 }}>
          {perfil.foto ? (
            <Image source={{ uri: perfil.foto }} style={styles.avatar} contentFit="cover" />
          ) : (
            <View style={[styles.avatar, styles.avatarVacio]}>
              <FontAwesome name="camera" size={26} color={c.acento} />
            </View>
          )}
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.nombre} numberOfLines={1}>
            {perfil.nombre || 'Sin nombre'}
          </Text>
          <Text style={styles.suave}>
            {galeria.length} personaje{galeria.length === 1 ? '' : 's'} coleccionado{galeria.length === 1 ? '' : 's'}
          </Text>
          <Pressable onPress={cambiarFoto} hitSlop={6}>
            <Text style={styles.enlace}>{perfil.foto ? 'Cambiar foto' : 'Agregar foto'}</Text>
          </Pressable>
        </View>
        <Pressable onPress={() => router.push('/ajustes')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Ajustes" style={({ pressed }) => pressed && { opacity: 0.6 }}>
          <FontAwesome name="cog" size={26} color={c.suave} />
        </Pressable>
      </View>

      <View style={styles.resumen}>
        {ORDEN_RAREZA.map((r) => (
          <View key={r} style={styles.resumenItem}>
            <Text style={[styles.resumenNumero, { color: RAREZAS[r].color }]}>{resumen[r]}</Text>
            <Text style={styles.resumenTexto}>{RAREZAS[r].nombre}</Text>
          </View>
        ))}
      </View>

      {galeria.length > 1 ? (
        <View style={styles.filtros}>
          <Chip texto="Recientes" activo={orden === 'recientes'} onPress={() => setOrden('recientes')} />
          <Chip texto="Rareza" activo={orden === 'rareza'} onPress={() => setOrden('rareza')} />
          <Chip texto="A–Z" activo={orden === 'nombre'} onPress={() => setOrden('nombre')} />
        </View>
      ) : null}
    </View>
  );

  return (
    <View style={[styles.pantalla, { paddingTop: insets.top + 16, paddingLeft: insets.left, paddingRight: insets.right }]}>
      <FlatList
        key={columnas} // cambiar numColumns exige volver a montar la lista
        data={ordenadas}
        numColumns={columnas}
        keyExtractor={(x) => String(x.id)}
        renderItem={({ item }) => <CartaMini carta={item} onPress={abrir} ancho={ancho} />}
        columnWrapperStyle={{ gap: ESPACIO }}
        contentContainerStyle={styles.lista}
        ListHeaderComponent={cabecera}
        ListEmptyComponent={
          <Vacio icono="th-large" mensaje="Tu galería está vacía. Cada día puedes conseguir un personaje nuevo en el Roll.">
            <Boton texto="Ir al Roll" icono="star" onPress={() => router.navigate('/')} />
          </Vacio>
        }
      />
    </View>
  );
}

const getStyles = (c: Paleta) =>
  StyleSheet.create({
    pantalla: { flex: 1, backgroundColor: c.fondo },
    lista: { flexGrow: 1, paddingHorizontal: 20, paddingBottom: 20, gap: ESPACIO, maxWidth: 900, width: '100%', alignSelf: 'center' },
    cabecera: { gap: 14, marginBottom: 4 },
    perfil: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    avatar: { width: 76, height: 76, borderRadius: 38, borderWidth: 3, borderColor: c.acento },
    avatarVacio: { alignItems: 'center', justifyContent: 'center', backgroundColor: c.tarjeta, borderStyle: 'dashed' },
    nombre: { fontSize: 24, fontWeight: 'bold', color: c.texto },
    suave: { fontSize: 14, color: c.suave },
    enlace: { fontSize: 14, color: c.acento, fontWeight: '600', marginTop: 2 },
    resumen: { flexDirection: 'row', backgroundColor: c.tarjeta, borderRadius: 14, paddingVertical: 10 },
    resumenItem: { flex: 1, alignItems: 'center' },
    resumenNumero: { fontSize: 20, fontWeight: 'bold' },
    resumenTexto: { fontSize: 12, color: c.suave },
    filtros: { flexDirection: 'row', gap: 8 },
  });
