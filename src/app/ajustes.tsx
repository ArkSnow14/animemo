import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Boton, Chip, Encabezado } from '@/componentes/ui';
import { avisar, confirmar } from '@/lib/avisos';
import { useDatos, type Tema } from '@/lib/datos';
import { pedirPermisoNotificaciones, programarAvisoDiario } from '@/lib/notificaciones';
import { usePaleta, type Paleta } from '@/lib/tema';

const TEMAS: { valor: Tema; nombre: string }[] = [
  { valor: 'sistema', nombre: 'Sistema' },
  { valor: 'claro', nombre: 'Claro' },
  { valor: 'oscuro', nombre: 'Oscuro' },
];

/** Ajustes: nombre, tema, aviso diario (notificaciones) y modo demo. Todo se guarda en el teléfono. */
export default function Ajustes() {
  const { c } = usePaleta();
  const styles = getStyles(c);
  const insets = useSafeAreaInsets();
  const { perfil, ajustes, cambiarPerfil, cambiarAjustes, borrarTodo } = useDatos();
  const [nombre, setNombre] = useState(perfil.nombre);
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Guarda el nombre medio segundo después de dejar de escribir.
  // Solo se guarda cuando TÚ escribes (antes, abrir la pantalla podía guardar un nombre vacío).
  const escribirNombre = (texto: string) => {
    setNombre(texto);
    if (temporizador.current) clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => cambiarPerfil({ nombre: texto.trim() }), 500);
  };
  useEffect(
    () => () => {
      if (temporizador.current) clearTimeout(temporizador.current);
    },
    [],
  );

  const volver = () => (router.canGoBack() ? router.back() : router.replace('/galeria'));

  const alternarAviso = async (activar: boolean) => {
    if (!activar) {
      cambiarAjustes({ avisoDiario: false });
      await programarAvisoDiario(false);
      return;
    }
    const permiso = await pedirPermisoNotificaciones();
    if (permiso === 'no-disponible') return avisar('No disponible', 'Las notificaciones solo funcionan en la app del teléfono.');
    if (permiso === 'bloqueado') return avisar('Permiso desactivado', 'Activa las notificaciones de Animemo en los ajustes del teléfono.');
    if (permiso === 'negado') return avisar('Sin permiso', 'Sin notificaciones no hay aviso diario, pero la app funciona igual.');
    cambiarAjustes({ avisoDiario: true });
    await programarAvisoDiario(true);
    avisar('¡Listo!', 'Te avisaremos todos los días a las 10:00 a.m. cuando tu roll esté listo.');
  };

  const borrar = async () => {
    if (await confirmar('Borrar mis datos', 'Se borran tu lista, tu galería, tu foto y tu nombre. No se puede deshacer.', 'Borrar todo', true)) {
      if (temporizador.current) clearTimeout(temporizador.current);
      borrarTodo();
      setNombre('');
    }
  };

  return (
    <ScrollView style={styles.pantalla} contentContainerStyle={[styles.contenido, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}>
      <Encabezado titulo="Ajustes" subtitulo="Se guardan en tu teléfono" onVolver={volver} />

      <View style={styles.tarjeta}>
        <Text style={styles.etiqueta}>Tu nombre</Text>
        <TextInput
          value={nombre}
          onChangeText={escribirNombre}
          placeholder="¿Cómo te llamas?"
          placeholderTextColor={c.suave}
          maxLength={24}
          style={styles.input}
          returnKeyType="done"
        />
      </View>

      <View style={styles.tarjeta}>
        <Text style={styles.etiqueta}>Tema</Text>
        <View style={styles.fila}>
          {TEMAS.map((t) => (
            <Chip key={t.valor} texto={t.nombre} activo={ajustes.tema === t.valor} onPress={() => cambiarAjustes({ tema: t.valor })} />
          ))}
        </View>
        {Platform.OS === 'web' ? <Text style={styles.ayuda}>En la versión web se usa el tema del navegador.</Text> : null}
      </View>

      <View style={[styles.tarjeta, styles.filaEntre]}>
        <View style={{ flex: 1 }}>
          <Text style={styles.etiqueta}>Aviso diario</Text>
          <Text style={styles.ayuda}>Notificación a las 10:00 a.m.: “Tu roll de hoy está listo”.</Text>
        </View>
        <Switch value={ajustes.avisoDiario} onValueChange={alternarAviso} trackColor={{ true: c.acento, false: c.borde }} thumbColor="#fff" />
      </View>

      <View style={[styles.tarjeta, styles.filaEntre]}>
        <View style={{ flex: 1 }}>
          <Text style={styles.etiqueta}>Modo demo</Text>
          <Text style={styles.ayuda}>Permite tirar el roll las veces que quieras (para probar o grabar el video).</Text>
        </View>
        <Switch value={ajustes.rollsIlimitados} onValueChange={(v) => cambiarAjustes({ rollsIlimitados: v })} trackColor={{ true: c.acento, false: c.borde }} thumbColor="#fff" />
      </View>

      <Boton texto="Borrar mis datos" icono="trash" tipo="peligro" onPress={borrar} />
      <Text style={[styles.ayuda, { textAlign: 'center' }]}>Animemo · datos de AniList (anilist.co)</Text>
    </ScrollView>
  );
}

const getStyles = (c: Paleta) =>
  StyleSheet.create({
    pantalla: { flex: 1, backgroundColor: c.fondo },
    contenido: { paddingHorizontal: 20, gap: 14 },
    tarjeta: { backgroundColor: c.tarjeta, borderRadius: 14, padding: 14, gap: 10 },
    etiqueta: { fontSize: 16, fontWeight: 'bold', color: c.texto },
    ayuda: { fontSize: 13, color: c.suave, lineHeight: 18 },
    input: { borderWidth: 2, borderColor: c.borde, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, color: c.texto },
    fila: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
    filaEntre: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  });
