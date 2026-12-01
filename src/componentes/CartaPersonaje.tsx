import { Image } from 'expo-image';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Carta } from '@/lib/datos';
import { RAREZAS, estrellas, formatearNumero, rarezaDe } from '@/lib/rareza';
import { usePaleta } from '@/lib/tema';

/** Carta grande del roll diario. */
export function CartaGrande({ carta, repetida }: { carta: Carta; repetida?: boolean }) {
  const { c } = usePaleta();
  const r = rarezaDe(carta.favoritos);
  const color = RAREZAS[r].color;
  return (
    <View style={[styles.grande, { backgroundColor: c.tarjeta, borderColor: color }]}>
      <Image source={{ uri: carta.imagen ?? undefined }} style={[styles.grandeFoto, { backgroundColor: c.borde }]} contentFit="cover" transition={300} />
      <Text style={[styles.rareza, { color }]}>
        {estrellas(r)} {RAREZAS[r].nombre.toUpperCase()}
      </Text>
      <Text style={[styles.grandeNombre, { color: c.texto }]} numberOfLines={2}>
        {carta.nombre}
      </Text>
      {carta.nativo ? <Text style={[styles.nativo, { color: c.suave }]}>{carta.nativo}</Text> : null}
      <Text style={[styles.dato, { color: c.suave }]} numberOfLines={1}>
        {carta.anime ?? 'Anime desconocido'}
      </Text>
      <Text style={[styles.dato, { color: c.suave }]}>♥ {formatearNumero(carta.favoritos)} favoritos</Text>
      {repetida ? <Text style={[styles.repetida, { backgroundColor: color }]}>Repetida ×{carta.veces}</Text> : null}
    </View>
  );
}

/** Carta pequeña de la galería. */
export const CartaMini = memo(function CartaMini({ carta, onPress, ancho }: { carta: Carta; onPress: (id: number) => void; ancho: number }) {
  const { c } = usePaleta();
  const r = rarezaDe(carta.favoritos);
  return (
    <Pressable
      onPress={() => onPress(carta.id)}
      accessibilityLabel={`${carta.nombre}, ${RAREZAS[r].nombre}`}
      style={({ pressed }) => [styles.mini, { width: ancho, backgroundColor: c.tarjeta, borderColor: RAREZAS[r].color }, pressed && { opacity: 0.7 }]}>
      <Image source={{ uri: carta.imagen ?? undefined }} style={[styles.miniFoto, { backgroundColor: c.borde }]} contentFit="cover" transition={150} />
      <Text style={[styles.miniNombre, { color: c.texto }]} numberOfLines={1}>
        {carta.nombre}
      </Text>
      <Text style={[styles.miniRareza, { color: RAREZAS[r].color }]}>{'★'.repeat(RAREZAS[r].estrellas)}</Text>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  grande: { borderWidth: 3, borderRadius: 20, padding: 16, alignItems: 'center', gap: 4, width: '100%', maxWidth: 340 },
  grandeFoto: { width: 190, height: 270, borderRadius: 12, marginBottom: 10 },
  rareza: { fontSize: 15, fontWeight: 'bold', letterSpacing: 1 },
  grandeNombre: { fontSize: 22, fontWeight: 'bold', textAlign: 'center' },
  nativo: { fontSize: 14 },
  dato: { fontSize: 14, textAlign: 'center' },
  repetida: { marginTop: 8, color: '#fff', fontWeight: 'bold', paddingHorizontal: 12, paddingVertical: 3, borderRadius: 999, overflow: 'hidden' },
  mini: { borderWidth: 2, borderRadius: 12, padding: 5, alignItems: 'center', gap: 2 },
  miniFoto: { width: '100%', aspectRatio: 0.72, borderRadius: 8 },
  miniNombre: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  miniRareza: { fontSize: 10 },
});
