import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';

const DORADOS = ['#FFD700', '#F59E0B', '#FDE68A', '#FBBF24', '#FFF7CC'];
const PARTICULAS = 22;
const DURACION = 1100;
// En web no hay "native driver": ahí la animación corre en JavaScript
const NATIVO = Platform.OS !== 'web';

/** Número "al azar" entre 0 y 1, pero siempre igual para los mismos datos (así cada explosión es distinta). */
function azar(disparo: number, i: number, k: number) {
  const x = Math.sin(disparo * 127.1 + i * 311.7 + k * 74.7) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Explosión dorada: destello, anillo que crece y estrellas que salen volando.
 * Se dispara cada vez que cambia `disparo` (un contador) y avisa con `alTerminar`.
 */
export function ExplosionDorada({ disparo, alTerminar }: { disparo: number; alTerminar?: () => void }) {
  const progreso = useState(() => new Animated.Value(0))[0];
  const destello = useState(() => new Animated.Value(0))[0];
  const terminar = useRef(alTerminar);

  useEffect(() => {
    terminar.current = alTerminar;
  }, [alTerminar]);

  // Dirección, distancia, tamaño y color de cada estrella (cambian en cada explosión)
  const particulas = useMemo(
    () =>
      Array.from({ length: PARTICULAS }, (_, i) => {
        const angulo = (i / PARTICULAS) * Math.PI * 2 + azar(disparo, i, 1) * 0.6;
        const distancia = 110 + azar(disparo, i, 2) * 90;
        return {
          x: Math.cos(angulo) * distancia,
          y: Math.sin(angulo) * distancia,
          tamano: 14 + azar(disparo, i, 3) * 18,
          color: DORADOS[i % DORADOS.length],
          giro: `${Math.round(180 + azar(disparo, i, 4) * 360)}deg`,
        };
      }),
    [disparo],
  );

  useEffect(() => {
    if (disparo === 0) return;
    progreso.setValue(0);
    destello.setValue(0);
    Animated.parallel([
      Animated.timing(progreso, { toValue: 1, duration: DURACION, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVO }),
      Animated.sequence([
        Animated.timing(destello, { toValue: 1, duration: 120, useNativeDriver: NATIVO }),
        Animated.timing(destello, { toValue: 0, duration: 500, useNativeDriver: NATIVO }),
      ]),
    ]).start(() => terminar.current?.());
  }, [disparo, progreso, destello]);

  if (disparo === 0) return null;

  const anilloEscala = progreso.interpolate({ inputRange: [0, 1], outputRange: [0.2, 3.2] });
  const anilloOpacidad = progreso.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.9, 0] });
  const nucleoEscala = progreso.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0.3, 1.6, 0.4] });
  const nucleoOpacidad = progreso.interpolate({ inputRange: [0, 0.1, 0.6, 1], outputRange: [0, 1, 0.6, 0] });

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {/* Destello que ilumina toda la pantalla */}
      <Animated.View style={[StyleSheet.absoluteFill, styles.destello, { opacity: destello.interpolate({ inputRange: [0, 1], outputRange: [0, 0.55] }) }]} />
      <View style={styles.centro}>
        <Animated.View style={[styles.anillo, { opacity: anilloOpacidad, transform: [{ scale: anilloEscala }] }]} />
        <Animated.View style={[styles.nucleo, { opacity: nucleoOpacidad, transform: [{ scale: nucleoEscala }] }]} />
        {particulas.map((p, i) => (
          <Animated.Text
            key={`${disparo}-${i}`}
            style={[
              styles.particula,
              {
                color: p.color,
                fontSize: p.tamano,
                opacity: progreso.interpolate({ inputRange: [0, 0.1, 0.75, 1], outputRange: [0, 1, 1, 0] }),
                transform: [
                  { translateX: progreso.interpolate({ inputRange: [0, 1], outputRange: [0, p.x] }) },
                  { translateY: progreso.interpolate({ inputRange: [0, 1], outputRange: [0, p.y] }) },
                  { rotate: progreso.interpolate({ inputRange: [0, 1], outputRange: ['0deg', p.giro] }) },
                  { scale: progreso.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.3, 1.3, 0.6] }) },
                ],
              },
            ]}>
            ✦
          </Animated.Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  destello: { backgroundColor: '#FFD700' },
  centro: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  anillo: { position: 'absolute', width: 120, height: 120, borderRadius: 60, borderWidth: 6, borderColor: '#FFD700' },
  nucleo: {
    position: 'absolute',
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: '#FFE88A',
    shadowColor: '#FFD700',
    shadowOpacity: 0.9,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 0 },
  },
  particula: { position: 'absolute', fontWeight: 'bold' },
});
