import { Accelerometer } from 'expo-sensors';
import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

/** Fuerza (en "g") a partir de la cual se considera que agitaste el teléfono. Quieto = 1 g. */
const UMBRAL = 1.8;
/** Tiempo mínimo entre dos agitadas, para no disparar varias veces seguidas. */
const ESPERA_MS = 1500;

/**
 * Escucha el acelerómetro mientras `activo` sea true y llama a `alAgitar` al detectar una sacudida.
 * Devuelve si el sensor existe (null mientras se revisa; en web o emuladores puede no haber).
 */
export function useAgitar(alAgitar: () => void, activo: boolean): boolean | null {
  // En web el navegador dice que sí hay sensor, pero expo-sensors no puede escucharlo
  const [disponible, setDisponible] = useState<boolean | null>(Platform.OS === 'web' ? false : null);
  const ultimo = useRef(0);
  const callback = useRef(alAgitar);

  // Siempre llama a la versión más nueva de `alAgitar` sin volver a suscribirse
  useEffect(() => {
    callback.current = alAgitar;
  }, [alAgitar]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    Accelerometer.isAvailableAsync()
      .then(setDisponible)
      .catch(() => setDisponible(false));
  }, []);

  useEffect(() => {
    if (!activo || !disponible) return;
    let sub: { remove: () => void } | undefined;
    try {
      Accelerometer.setUpdateInterval(100);
      sub = Accelerometer.addListener(({ x, y, z }) => {
        const fuerza = Math.sqrt(x * x + y * y + z * z);
        const ahora = Date.now();
        if (fuerza > UMBRAL && ahora - ultimo.current > ESPERA_MS) {
          ultimo.current = ahora;
          callback.current();
        }
      });
    } catch (e) {
      // Si el sensor falla, la app sigue funcionando con el botón "Sorpréndeme"
      console.warn('No se pudo usar el acelerómetro:', e);
    }
    return () => sub?.remove();
  }, [activo, disponible]);

  return disponible;
}
