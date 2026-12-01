import { useColorScheme } from 'react-native';

// Colores propios de Animemo (claro y oscuro)
export const Colores = {
  claro: {
    fondo: '#F6F4FB',
    tarjeta: '#FFFFFF',
    texto: '#1A1530',
    suave: '#6B6480',
    borde: '#E2DDF0',
    acento: '#7C3AED',
    acento2: '#EC4899',
    sobreAcento: '#FFFFFF',
    peligro: '#E11D48',
    exito: '#059669',
  },
  oscuro: {
    fondo: '#14111F',
    tarjeta: '#221D33',
    texto: '#F4F1FF',
    suave: '#A9A2C0',
    borde: '#342D4A',
    acento: '#A78BFA',
    acento2: '#F472B6',
    sobreAcento: '#14111F',
    peligro: '#FB7185',
    exito: '#34D399',
  },
};

export type Paleta = typeof Colores.claro;

/** Devuelve la paleta según el tema actual (sistema o el elegido en Ajustes). */
export function usePaleta(): { isDark: boolean; c: Paleta } {
  const isDark = useColorScheme() === 'dark';
  return { isDark, c: isDark ? Colores.oscuro : Colores.claro };
}
