import { FontAwesome } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { usePaleta } from '@/lib/tema';

type Icono = ComponentProps<typeof FontAwesome>['name'];

/** Encabezado de pantalla: título, subtítulo, botón "volver" opcional y algo a la derecha. */
export function Encabezado({ titulo, subtitulo, onVolver, derecha }: { titulo: string; subtitulo?: string; onVolver?: () => void; derecha?: ReactNode }) {
  const { c } = usePaleta();
  return (
    <View style={styles.encabezado}>
      {onVolver && (
        <Pressable onPress={onVolver} hitSlop={12} accessibilityRole="button" accessibilityLabel="Volver" style={({ pressed }) => pressed && { opacity: 0.6 }}>
          <FontAwesome name="chevron-left" size={20} color={c.acento} />
        </Pressable>
      )}
      <View style={{ flex: 1 }}>
        <Text style={[styles.titulo, { color: c.texto }]} numberOfLines={1}>
          {titulo}
        </Text>
        {subtitulo ? <Text style={[styles.subtitulo, { color: c.suave }]}>{subtitulo}</Text> : null}
      </View>
      {derecha}
    </View>
  );
}

/** Botón redondeado. `tipo` primario (relleno) o secundario (con borde). */
export function Boton({
  texto,
  onPress,
  icono,
  tipo = 'primario',
  deshabilitado,
  cargando,
  style,
}: {
  texto: string;
  onPress: () => void;
  icono?: Icono;
  tipo?: 'primario' | 'secundario' | 'peligro';
  deshabilitado?: boolean;
  cargando?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { c } = usePaleta();
  const relleno = tipo === 'primario' ? c.acento : 'transparent';
  const colorTexto = tipo === 'primario' ? c.sobreAcento : tipo === 'peligro' ? c.peligro : c.acento;
  const borde = tipo === 'peligro' ? c.peligro : c.acento;
  return (
    <Pressable
      onPress={onPress}
      disabled={deshabilitado || cargando}
      accessibilityRole="button"
      accessibilityState={{ disabled: deshabilitado || cargando }}
      style={({ pressed }) => [
        styles.boton,
        { backgroundColor: relleno, borderColor: borde },
        (deshabilitado || cargando) && { opacity: 0.5 },
        pressed && { opacity: 0.75 },
        style,
      ]}>
      {cargando ? <ActivityIndicator color={colorTexto} /> : icono ? <FontAwesome name={icono} size={16} color={colorTexto} /> : null}
      <Text style={[styles.botonTexto, { color: colorTexto }]}>{texto}</Text>
    </Pressable>
  );
}

/** Pantalla de carga centrada. */
export function Cargando({ mensaje }: { mensaje: string }) {
  const { c } = usePaleta();
  return (
    <View style={styles.centro}>
      <ActivityIndicator size="large" color={c.acento} />
      <Text style={[styles.mensaje, { color: c.suave }]}>{mensaje}</Text>
    </View>
  );
}

/** Mensaje de error con botón Reintentar (sin internet, servidor caído, etc.). */
export function ErrorConReintentar({ mensaje, onReintentar }: { mensaje: string; onReintentar: () => void }) {
  const { c } = usePaleta();
  return (
    <View style={styles.centro}>
      <FontAwesome name="wifi" size={48} color={c.peligro} />
      <Text style={[styles.mensaje, { color: c.suave }]}>{mensaje}</Text>
      <Boton texto="Reintentar" icono="refresh" onPress={onReintentar} />
    </View>
  );
}

/** Mensaje centrado para listas vacías. */
export function Vacio({ icono, mensaje, children }: { icono: Icono; mensaje: string; children?: ReactNode }) {
  const { c } = usePaleta();
  return (
    <View style={styles.centro}>
      <FontAwesome name={icono} size={44} color={c.suave} />
      <Text style={[styles.mensaje, { color: c.suave }]}>{mensaje}</Text>
      {children}
    </View>
  );
}

/** Pastilla seleccionable (filtros, géneros). */
export function Chip({ texto, activo, onPress }: { texto: string; activo?: boolean; onPress?: () => void }) {
  const { c } = usePaleta();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityState={{ selected: activo }}
      style={({ pressed }) => [
        styles.chip,
        { borderColor: c.acento, backgroundColor: activo ? c.acento : 'transparent' },
        pressed && { opacity: 0.7 },
      ]}>
      <Text style={[styles.chipTexto, { color: activo ? c.sobreAcento : c.acento }]}>{texto}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  encabezado: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  titulo: { fontSize: 28, fontWeight: 'bold' },
  subtitulo: { fontSize: 15, marginTop: 2 },
  boton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 2,
    borderRadius: 999,
    paddingVertical: 12,
    paddingHorizontal: 22,
  },
  botonTexto: { fontSize: 16, fontWeight: 'bold' },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 32 },
  mensaje: { fontSize: 16, textAlign: 'center', lineHeight: 23 },
  chip: { borderWidth: 1.5, borderRadius: 999, paddingVertical: 5, paddingHorizontal: 12 },
  chipTexto: { fontSize: 13, fontWeight: '600' },
});
