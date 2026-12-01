import { FontAwesome } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CartaGrande } from '@/componentes/CartaPersonaje';
import { Boton, Encabezado } from '@/componentes/ui';
import { ErrorApi, TOTAL_ROLL, personajeAlAzar } from '@/lib/anilist';
import { useDatos } from '@/lib/datos';
import { faltaParaManana, fechaCorta, hoy } from '@/lib/fechas';
import { usePaleta } from '@/lib/tema';

/** Pantalla 1 · Roll diario: un personaje al azar por día que se guarda en la galería. */
export default function RollDiario() {
  const { c } = usePaleta();
  const insets = useSafeAreaInsets();
  const { roll, galeria, ajustes, perfil, registrarRoll } = useDatos();

  const [ahora, setAhora] = useState(() => new Date());
  const [tirando, setTirando] = useState(false);
  const [error, setError] = useState('');
  const [repetida, setRepetida] = useState(false);

  // Reloj para la cuenta regresiva (y para notar el cambio de día a medianoche)
  useEffect(() => {
    const t = setInterval(() => setAhora(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const yaTiroHoy = roll?.dia === hoy(ahora);
  const puedeTirar = !yaTiroHoy || ajustes.rollsIlimitados;
  const cartaDeHoy = yaTiroHoy ? galeria.find((x) => x.id === roll?.personajeId) : undefined;

  const tirar = async () => {
    setTirando(true);
    setError('');
    try {
      const personaje = await personajeAlAzar();
      const resultado = registrarRoll(personaje);
      setRepetida(resultado.repetida);
    } catch (e) {
      setError(e instanceof ErrorApi ? e.message : 'Ocurrió un error inesperado.');
    } finally {
      setTirando(false);
    }
  };

  const saludo = perfil.nombre ? `¡Hola, ${perfil.nombre}!` : 'Tu roll de hoy';

  return (
    <ScrollView
      style={{ backgroundColor: c.fondo }}
      contentContainerStyle={[styles.contenido, { paddingTop: insets.top + 16, paddingLeft: insets.left + 20, paddingRight: insets.right + 20 }]}>
      <Encabezado titulo={saludo} subtitulo={`${fechaCorta(ahora)} · ${galeria.length} personaje${galeria.length === 1 ? '' : 's'} en tu galería`} />

      <View style={styles.centro}>
        {cartaDeHoy ? (
          <Pressable onPress={() => router.push(`/personaje/${cartaDeHoy.id}`)} style={{ width: '100%', alignItems: 'center' }}>
            <CartaGrande carta={cartaDeHoy} repetida={repetida} />
          </Pressable>
        ) : (
          <View style={[styles.misterio, { borderColor: c.acento, backgroundColor: c.tarjeta }]}>
            <FontAwesome name="question" size={90} color={c.acento} />
            <Text style={[styles.misterioTexto, { color: c.suave }]}>
              Toca “¡Tirar!” para descubrir qué personaje te toca hoy entre los {TOTAL_ROLL.toLocaleString('es-MX')} más populares del anime.
            </Text>
          </View>
        )}

        {error ? (
          <View style={styles.error}>
            <FontAwesome name="wifi" size={18} color={c.peligro} />
            <Text style={[styles.errorTexto, { color: c.peligro }]}>{error}</Text>
          </View>
        ) : null}

        {puedeTirar ? (
          <Boton texto={error ? 'Reintentar' : '¡Tirar!'} icono="star" onPress={tirar} cargando={tirando} style={styles.boton} />
        ) : (
          <Text style={[styles.cuenta, { color: c.suave }]}>
            Próximo roll en <Text style={{ color: c.acento, fontWeight: 'bold' }}>{faltaParaManana(ahora)}</Text>
          </Text>
        )}

        {cartaDeHoy ? <Text style={[styles.nota, { color: c.suave }]}>Guardado en tu galería · toca la carta para ver su ficha</Text> : null}
        {ajustes.rollsIlimitados ? <Text style={[styles.nota, { color: c.acento2 }]}>Modo demo: rolls ilimitados (se cambia en Ajustes)</Text> : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenido: { flexGrow: 1, paddingBottom: 24, gap: 20 },
  centro: { alignItems: 'center', gap: 16 },
  misterio: {
    width: '100%',
    maxWidth: 340,
    aspectRatio: 0.72,
    borderWidth: 3,
    borderStyle: 'dashed',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
    padding: 24,
  },
  misterioTexto: { fontSize: 15, textAlign: 'center', lineHeight: 22 },
  boton: { alignSelf: 'stretch', maxWidth: 340, width: '100%', alignItems: 'center' },
  cuenta: { fontSize: 16 },
  nota: { fontSize: 13, textAlign: 'center' },
  error: { flexDirection: 'row', alignItems: 'center', gap: 8, maxWidth: 340 },
  errorTexto: { fontSize: 14, flexShrink: 1 },
});
