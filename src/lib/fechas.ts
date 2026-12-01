/** Día local en formato AAAA-MM-DD (cambia a medianoche del teléfono). */
export function hoy(fecha = new Date()): string {
  const d = String(fecha.getDate()).padStart(2, '0');
  const m = String(fecha.getMonth() + 1).padStart(2, '0');
  return `${fecha.getFullYear()}-${m}-${d}`;
}

/** Tiempo que falta para la medianoche, como HH:MM:SS. */
export function faltaParaManana(ahora = new Date()): string {
  const manana = new Date(ahora);
  manana.setHours(24, 0, 0, 0);
  const s = Math.max(0, Math.floor((manana.getTime() - ahora.getTime()) / 1000));
  const hh = String(Math.floor(s / 3600)).padStart(2, '0');
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** "martes 1 dic" */
export const fechaCorta = (fecha = new Date()) => `${DIAS[fecha.getDay()]} ${fecha.getDate()} ${MESES[fecha.getMonth()]}`;

/** "en 2 días", "en 5 horas", "en 20 min" para un timestamp en segundos. */
export function dentroDe(segundosUnix: number, ahora = Date.now()): string {
  const s = segundosUnix - Math.floor(ahora / 1000);
  if (s <= 0) return 'ya salió';
  const dias = Math.floor(s / 86400);
  if (dias >= 1) return `en ${dias} día${dias === 1 ? '' : 's'}`;
  const horas = Math.floor(s / 3600);
  if (horas >= 1) return `en ${horas} hora${horas === 1 ? '' : 's'}`;
  return `en ${Math.max(1, Math.floor(s / 60))} min`;
}
