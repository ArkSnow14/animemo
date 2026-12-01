// Rareza de una carta según los favoritos del personaje en AniList
export type Rareza = 'legendario' | 'epico' | 'raro' | 'comun';

export const RAREZAS: Record<Rareza, { nombre: string; estrellas: number; color: string; minimo: number }> = {
  legendario: { nombre: 'Legendario', estrellas: 5, color: '#F59E0B', minimo: 20_000 },
  epico: { nombre: 'Épico', estrellas: 4, color: '#A855F7', minimo: 8_000 },
  raro: { nombre: 'Raro', estrellas: 3, color: '#3B82F6', minimo: 2_000 },
  comun: { nombre: 'Común', estrellas: 2, color: '#9CA3AF', minimo: 0 },
};

export function rarezaDe(favoritos: number): Rareza {
  if (favoritos >= RAREZAS.legendario.minimo) return 'legendario';
  if (favoritos >= RAREZAS.epico.minimo) return 'epico';
  if (favoritos >= RAREZAS.raro.minimo) return 'raro';
  return 'comun';
}

export const estrellas = (r: Rareza) => '★'.repeat(RAREZAS[r].estrellas) + '☆'.repeat(5 - RAREZAS[r].estrellas);

export const formatearNumero = (n: number) => n.toLocaleString('es-MX');
