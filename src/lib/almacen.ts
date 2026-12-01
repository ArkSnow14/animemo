import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';

/**
 * Igual que useState, pero el valor se guarda en el teléfono (AsyncStorage)
 * y se recupera al volver a abrir la app.
 *
 * @param clave    nombre con el que se guarda
 * @param inicial  valor si todavía no hay nada guardado
 * @param validar  revisa que lo leído tenga la forma correcta (si no, usa `inicial`)
 */
export function useEstadoGuardado<T>(
  clave: string,
  inicial: T,
  validar: (dato: unknown) => dato is T,
): [T, Dispatch<SetStateAction<T>>, boolean] {
  const [valor, setValor] = useState<T>(inicial);
  const [cargando, setCargando] = useState(true);
  const cargado = useRef(false);

  // 1) Leer una sola vez al abrir
  useEffect(() => {
    let vigente = true;
    AsyncStorage.getItem(clave)
      .then((texto) => {
        if (!vigente || texto === null) return;
        const dato: unknown = JSON.parse(texto);
        if (validar(dato)) setValor(dato);
      })
      .catch((e) => console.warn(`No se pudo leer "${clave}":`, e))
      .finally(() => {
        if (!vigente) return;
        cargado.current = true;
        setCargando(false);
      });
    return () => {
      vigente = false;
    };
    // validar no cambia entre renders; solo importa la clave
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  // 2) Guardar cada vez que cambia (después de haber leído, para no borrar lo guardado)
  useEffect(() => {
    if (!cargado.current) return;
    AsyncStorage.setItem(clave, JSON.stringify(valor)).catch((e) => console.warn(`No se pudo guardar "${clave}":`, e));
  }, [clave, valor]);

  return [valor, setValor, cargando];
}

/** Ayudantes para validar lo que se lee del almacenamiento. */
export const esObjeto = (d: unknown): d is Record<string, unknown> => typeof d === 'object' && d !== null && !Array.isArray(d);
export const esLista =
  <T>(esItem: (x: unknown) => x is T) =>
  (d: unknown): d is T[] =>
    Array.isArray(d) && d.every(esItem);
