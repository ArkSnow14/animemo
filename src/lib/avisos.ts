import { Alert, Platform } from 'react-native';

// Alert.alert con botones no funciona en web; ahí se usa window.alert / window.confirm.

export function avisar(titulo: string, mensaje: string) {
  if (Platform.OS === 'web') window.alert(`${titulo}\n\n${mensaje}`);
  else Alert.alert(titulo, mensaje);
}

/** Pregunta Sí/No. Resuelve true si el usuario confirma. */
export function confirmar(titulo: string, mensaje: string, textoSi = 'Aceptar', destructivo = false): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(`${titulo}\n\n${mensaje}`));
  return new Promise((resolver) =>
    Alert.alert(
      titulo,
      mensaje,
      [
        { text: 'Cancelar', style: 'cancel', onPress: () => resolver(false) },
        { text: textoSi, style: destructivo ? 'destructive' : 'default', onPress: () => resolver(true) },
      ],
      { cancelable: true, onDismiss: () => resolver(false) },
    ),
  );
}

/** Muestra varias opciones y resuelve con el índice elegido (o -1 si cancela). */
export function elegir(titulo: string, mensaje: string, opciones: string[]): Promise<number> {
  if (Platform.OS === 'web') {
    // En web solo hay "aceptar/cancelar": se ofrece la última opción (ej. elegir de galería)
    return Promise.resolve(window.confirm(`${titulo}\n\n${mensaje}`) ? opciones.length - 1 : -1);
  }
  return new Promise((resolver) =>
    Alert.alert(
      titulo,
      mensaje,
      [
        ...opciones.map((texto, i) => ({ text: texto, onPress: () => resolver(i) })),
        { text: 'Cancelar', style: 'cancel' as const, onPress: () => resolver(-1) },
      ],
      { cancelable: true, onDismiss: () => resolver(-1) },
    ),
  );
}
