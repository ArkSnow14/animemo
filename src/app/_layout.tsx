import { DarkTheme, DefaultTheme, Stack, ThemeProvider, type Theme } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { DatosProvider, useDatos } from '@/lib/datos';
import { configurarNotificaciones } from '@/lib/notificaciones';
import { Colores } from '@/lib/tema';

SplashScreen.preventAutoHideAsync();

const TemaClaro: Theme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: Colores.claro.fondo, card: Colores.claro.tarjeta, primary: Colores.claro.acento, text: Colores.claro.texto, border: Colores.claro.borde },
};
const TemaOscuro: Theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: Colores.oscuro.fondo, card: Colores.oscuro.tarjeta, primary: Colores.oscuro.acento, text: Colores.oscuro.texto, border: Colores.oscuro.borde },
};

export default function RootLayout() {
  useEffect(() => {
    configurarNotificaciones();
  }, []);

  return (
    <DatosProvider>
      <Navegacion />
    </DatosProvider>
  );
}

function Navegacion() {
  const esquema = useColorScheme();
  const { cargando } = useDatos();

  // Quita la pantalla de carga cuando ya se leyó lo guardado (lista, galería, ajustes…)
  useEffect(() => {
    if (!cargando) SplashScreen.hideAsync();
  }, [cargando]);

  // No se dibuja ninguna pantalla hasta leer lo guardado: así ninguna arranca con datos vacíos
  // (en el teléfono lo cubre la pantalla de carga; en web, unas milésimas en blanco)
  if (cargando) return null;

  return (
    <ThemeProvider value={esquema === 'dark' ? TemaOscuro : TemaClaro}>
      <StatusBar style={esquema === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="anime/[id]" />
        <Stack.Screen name="personaje/[id]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="ajustes" />
        <Stack.Screen name="agitar" />
      </Stack>
    </ThemeProvider>
  );
}
