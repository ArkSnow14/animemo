import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

// Notificaciones LOCALES (no necesitan servidor y funcionan en Expo Go).
// En web no existen: ahí las funciones solo devuelven 'no-disponible'.

export type ResultadoPermiso = 'concedido' | 'negado' | 'bloqueado' | 'no-disponible';

const ID_DIARIO = 'roll-diario';
const disponible = Platform.OS !== 'web';

/** Se llama una vez al abrir la app: cómo mostrar avisos con la app abierta y canal de Android. */
export async function configurarNotificaciones() {
  if (!disponible) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Avisos de Animemo',
      importance: AndroidImportance.DEFAULT,
    }).catch(() => {});
  }
}

/** Pide el permiso (si hace falta) y dice cómo quedó. */
export async function pedirPermisoNotificaciones(): Promise<ResultadoPermiso> {
  if (!disponible) return 'no-disponible';
  try {
    const actual = await Notifications.getPermissionsAsync();
    if (actual.granted) return 'concedido';
    if (!actual.canAskAgain) return 'bloqueado';
    const respuesta = await Notifications.requestPermissionsAsync();
    if (respuesta.granted) return 'concedido';
    return respuesta.canAskAgain ? 'negado' : 'bloqueado';
  } catch {
    return 'no-disponible';
  }
}

/** Activa o quita el aviso diario "Tu roll de hoy está listo" (10:00 a.m.). */
export async function programarAvisoDiario(activar: boolean, hora = 10) {
  if (!disponible) return;
  await Notifications.cancelScheduledNotificationAsync(ID_DIARIO).catch(() => {});
  if (!activar) return;
  await Notifications.scheduleNotificationAsync({
    identifier: ID_DIARIO,
    content: { title: '🎴 Tu roll de hoy está listo', body: 'Entra a Animemo y descubre qué personaje te toca.' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: hora, minute: 0 },
  });
}

/** Aviso único cuando salga el próximo episodio de un anime. */
export async function avisarEpisodio(animeId: number, titulo: string, episodio: number, salidaUnix: number) {
  if (!disponible) return;
  const fecha = new Date(salidaUnix * 1000);
  if (fecha.getTime() <= Date.now()) return;
  await Notifications.scheduleNotificationAsync({
    identifier: `episodio-${animeId}`,
    content: { title: `📺 ¡Salió el episodio ${episodio}!`, body: `${titulo} ya tiene episodio nuevo.` },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: fecha },
  });
}

export async function hayAvisoDeEpisodio(animeId: number): Promise<boolean> {
  if (!disponible) return false;
  const programadas = await Notifications.getAllScheduledNotificationsAsync().catch(() => []);
  return programadas.some((n) => n.identifier === `episodio-${animeId}`);
}

export async function quitarAvisoDeEpisodio(animeId: number) {
  if (!disponible) return;
  await Notifications.cancelScheduledNotificationAsync(`episodio-${animeId}`).catch(() => {});
}
