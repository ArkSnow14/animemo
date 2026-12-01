import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Boton } from '@/componentes/ui';
import { usePaleta } from '@/lib/tema';

export type DatosEditor = {
  titulo: string;
  /** Episodio con el que se abre (ej. en el que ya vas) */
  inicial: number;
  /** Total del anime, si se conoce */
  total: number | null;
  /** Episodios que ya salieron, si el anime sigue en emisión */
  emitidos: number | null;
  /** Texto del botón principal ("Guardar", "Agregar a Viendo"…) */
  textoGuardar: string;
};

/** Revisa lo escrito. Devuelve el número o un mensaje de error para mostrar. */
export function validarEpisodio(texto: string, total: number | null, emitidos: number | null): { ok: true; valor: number } | { ok: false; error: string } {
  const limpio = texto.trim();
  if (limpio === '') return { ok: false, error: 'Escribe el número del episodio.' };
  if (!/^\d+$/.test(limpio)) return { ok: false, error: 'Solo se permiten números enteros, sin puntos ni signos.' };
  const valor = Number(limpio);
  if (!Number.isSafeInteger(valor)) return { ok: false, error: 'Ese número es demasiado grande.' };
  if (total !== null && valor > total) return { ok: false, error: `Este anime solo tiene ${total} episodios.` };
  if (total === null && emitidos !== null && valor > emitidos)
    return { ok: false, error: `Hasta hoy solo han salido ${emitidos} episodios.` };
  if (total === null && emitidos === null && valor > 9999) return { ok: false, error: 'Revisa el número: parece demasiado alto.' };
  return { ok: true, valor };
}

/**
 * Ventana para escribir a mano en qué episodio vas, con teclado numérico.
 * Útil para animes largos: nadie quiere presionar +1 setecientas veces en One Piece.
 */
export function EditorEpisodio({ datos, onGuardar, onCerrar }: { datos: DatosEditor | null; onGuardar: (episodio: number) => void; onCerrar: () => void }) {
  return (
    <Modal visible={datos !== null} transparent animationType="fade" onRequestClose={onCerrar}>
      {/* `key` hace que el formulario empiece limpio cada vez que se abre para otro anime */}
      {datos ? <Contenido key={`${datos.titulo}-${datos.inicial}`} datos={datos} onGuardar={onGuardar} onCerrar={onCerrar} /> : null}
    </Modal>
  );
}

function Contenido({ datos, onGuardar, onCerrar }: { datos: DatosEditor; onGuardar: (episodio: number) => void; onCerrar: () => void }) {
  const { c } = usePaleta();
  // Empieza con el episodio actual (0 si es nuevo): así "Enter" de inmediato guarda 0.
  // El texto se selecciona al abrir, por lo que escribir un número lo reemplaza.
  const [texto, setTexto] = useState(String(datos.inicial));
  const [error, setError] = useState('');

  const limite = datos.total ?? datos.emitidos;
  const ayuda = datos.total !== null ? `Del 0 al ${datos.total}` : datos.emitidos !== null ? `Del 0 al ${datos.emitidos} (los que han salido)` : 'Todavía no se sabe cuántos episodios tiene';

  // No se borra nada mientras escribes (eso movía el cursor): si hay algo que no es número, se avisa al momento
  const cambiar = (t: string) => {
    // "012" → "12" (pasa al escribir después del 0 inicial), pero solo si todo son dígitos
    setTexto(/^\d+$/.test(t) ? t.replace(/^0+(?=\d)/, '') : t);
    setError(/[^\d\s]/.test(t) ? 'Solo se permiten números enteros, sin puntos ni signos.' : '');
  };

  const guardar = () => {
    const r = validarEpisodio(texto, datos.total, datos.emitidos);
    if (!r.ok) return setError(r.error);
    onGuardar(r.valor);
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.fondo}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onCerrar} accessibilityLabel="Cerrar" />
      <View style={[styles.caja, { backgroundColor: c.tarjeta, borderColor: c.borde }]}>
        <Text style={[styles.titulo, { color: c.texto }]} numberOfLines={2}>
          {datos.titulo}
        </Text>
        <Text style={[styles.pregunta, { color: c.suave }]}>¿En qué episodio vas?</Text>

        <TextInput
          value={texto}
          onChangeText={cambiar}
          keyboardType="number-pad"
          inputMode="numeric"
          maxLength={6}
          autoFocus
          selectTextOnFocus
          placeholder="0"
          placeholderTextColor={c.suave}
          returnKeyType="done"
          onSubmitEditing={guardar}
          accessibilityLabel="Número de episodio"
          style={[styles.input, { color: c.texto, borderColor: error ? c.peligro : c.acento }]}
        />
        <Text style={[styles.ayuda, { color: error ? c.peligro : c.suave }]}>{error || ayuda}</Text>

        {limite !== null && limite > 0 ? (
          <View style={styles.atajos}>
            <Atajo texto="Desde 0" onPress={() => cambiar('0')} />
            <Atajo texto={datos.total !== null ? `Último (${limite})` : `Al día (${limite})`} onPress={() => cambiar(String(limite))} />
          </View>
        ) : null}

        <View style={styles.botones}>
          <Boton texto="Cancelar" tipo="secundario" onPress={onCerrar} style={{ flex: 1 }} />
          <Boton texto={datos.textoGuardar} onPress={guardar} style={{ flex: 1 }} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

function Atajo({ texto, onPress }: { texto: string; onPress: () => void }) {
  const { c } = usePaleta();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.atajo, { borderColor: c.borde }, pressed && { opacity: 0.6 }]} accessibilityRole="button">
      <Text style={{ color: c.acento, fontWeight: '600', fontSize: 13 }}>{texto}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', padding: 24 },
  caja: { borderRadius: 20, borderWidth: 1, padding: 20, gap: 10, width: '100%', maxWidth: 400, alignSelf: 'center' },
  titulo: { fontSize: 19, fontWeight: 'bold' },
  pregunta: { fontSize: 15 },
  input: { borderWidth: 2, borderRadius: 14, fontSize: 40, fontWeight: 'bold', textAlign: 'center', paddingVertical: 10 },
  ayuda: { fontSize: 13, textAlign: 'center', minHeight: 18 },
  atajos: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  atajo: { borderWidth: 1.5, borderRadius: 999, paddingVertical: 5, paddingHorizontal: 12 },
  botones: { flexDirection: 'row', gap: 10, marginTop: 6 },
});
