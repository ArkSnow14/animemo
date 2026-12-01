import { FontAwesome } from '@expo/vector-icons';
import { Tabs } from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';

import { usePaleta } from '@/lib/tema';

type Icono = ComponentProps<typeof FontAwesome>['name'];

const PESTANAS: { name: string; title: string; icono: Icono }[] = [
  { name: 'index', title: 'Roll', icono: 'star' },
  { name: 'explorar', title: 'Explorar', icono: 'compass' },
  { name: 'lista', title: 'Mi lista', icono: 'list-ul' },
  { name: 'galeria', title: 'Galería', icono: 'th-large' },
];

/** Barra inferior con las 4 pantallas principales. */
export default function TabsLayout() {
  const { c } = usePaleta();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.acento,
        tabBarInactiveTintColor: c.suave,
        tabBarStyle: { backgroundColor: c.tarjeta, borderTopColor: c.borde },
        tabBarLabelStyle: { fontWeight: '600' },
      }}>
      {PESTANAS.map((p) => (
        <Tabs.Screen
          key={p.name}
          name={p.name}
          options={{ title: p.title, tabBarIcon: ({ color, size }) => <FontAwesome name={p.icono} size={size - 2} color={String(color)} /> }}
        />
      ))}
    </Tabs>
  );
}
