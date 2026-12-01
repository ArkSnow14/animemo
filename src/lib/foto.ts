import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { Linking, Platform } from 'react-native';

import { avisar, confirmar, elegir } from '@/lib/avisos';

// Foto de perfil con la cámara o la galería (sesión 07: permisos en tiempo de ejecución)

type Origen = 'camara' | 'galeria';

/** Explica para qué se usa el permiso, lo pide y maneja el "no". Devuelve true si se puede seguir. */
async function pedirPermiso(origen: Origen): Promise<boolean> {
  const nombre = origen === 'camara' ? 'la cámara' : 'tus fotos';
  const leer = origen === 'camara' ? ImagePicker.getCameraPermissionsAsync : ImagePicker.getMediaLibraryPermissionsAsync;
  const pedir = origen === 'camara' ? ImagePicker.requestCameraPermissionsAsync : ImagePicker.requestMediaLibraryPermissionsAsync;

  const actual = await leer();
  if (actual.granted) return true;

  if (!actual.canAskAgain) {
    const abrir = await confirmar(
      'Permiso desactivado',
      `Animemo no tiene acceso a ${nombre}. Puedes activarlo en los ajustes del teléfono.`,
      'Abrir ajustes',
    );
    if (abrir) Linking.openSettings().catch(() => {});
    return false;
  }

  // Primero explicamos para qué es, y solo entonces el sistema pregunta
  const seguir = await confirmar(
    origen === 'camara' ? 'Usar la cámara' : 'Usar tus fotos',
    `Animemo usa ${nombre} solo para tu foto de perfil. La foto se guarda en tu teléfono y no se sube a internet.`,
    'Continuar',
  );
  if (!seguir) return false;

  const respuesta = await pedir();
  if (respuesta.granted) return true;
  avisar('Sin permiso', 'No pasa nada: puedes seguir usando Animemo con el avatar por defecto.');
  return false;
}

/** Copia la imagen a la carpeta de la app para que no se borre con la caché. */
function guardarCopia(uri: string): string {
  if (Platform.OS === 'web') return uri;
  try {
    const carpeta = new Directory(Paths.document, 'perfil');
    if (!carpeta.exists) carpeta.create();
    const destino = new File(carpeta, `foto-${Date.now()}.jpg`);
    new File(uri).copy(destino);
    // Borra fotos anteriores
    for (const item of carpeta.list()) if (item instanceof File && item.uri !== destino.uri) item.delete();
    return destino.uri;
  } catch (e) {
    console.warn('No se pudo copiar la foto:', e);
    return uri;
  }
}

/** Pregunta cámara o galería, pide permiso y devuelve la URI de la foto (o null). */
export async function elegirFotoDePerfil(): Promise<string | null> {
  const opcion = await elegir('Foto de perfil', '¿De dónde quieres tomar tu foto?', ['Tomar foto', 'Elegir de la galería']);
  if (opcion < 0) return null;
  const origen: Origen = opcion === 0 ? 'camara' : 'galeria';

  try {
    // En web el navegador maneja el selector de archivos: no hay permiso que pedir
    if (Platform.OS !== 'web' && !(await pedirPermiso(origen))) return null;
    const opciones: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.6 };
    const resultado = origen === 'camara' ? await ImagePicker.launchCameraAsync(opciones) : await ImagePicker.launchImageLibraryAsync(opciones);
    if (resultado.canceled || !resultado.assets[0]) return null;
    return guardarCopia(resultado.assets[0].uri);
  } catch (e) {
    // Por ejemplo, un emulador sin cámara
    avisar('No se pudo abrir', e instanceof Error ? e.message : 'Intenta con la otra opción.');
    return null;
  }
}
