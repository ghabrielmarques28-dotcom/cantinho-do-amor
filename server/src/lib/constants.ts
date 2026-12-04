export const LETTER_CATEGORIES = [
  'Declaração de amor',
  'Pedido de desculpas',
  'Saudade',
  'Aniversário de namoro',
  'Aniversário de casamento',
  'Dias difíceis',
  'Momentos especiais',
  'Bom dia, meu amor',
  'Boa noite, meu amor',
  'Cartas para o futuro',
  'Promessas',
  'Agradecimentos',
  'Surpresas românticas',
] as const;

export const PAPER_STYLES = [
  { id: 'classic-parchment', name: 'Pergaminho Clássico', accent: '#9f1239' },
  { id: 'rose-petal', name: 'Pétala de Rosa', accent: '#e11d48' },
  { id: 'lilac-dream', name: 'Sonho Lilás', accent: '#7e22ce' },
  { id: 'midnight-wine', name: 'Vinho Noturno', accent: '#881337' },
  { id: 'wax-seal', name: 'Selo de Cera Real', accent: '#be123c' },
] as const;

export const IMPORTANT_DATE_TYPES = [
  'Primeiro encontro',
  'Primeiro beijo',
  'Início do namoro',
  'Primeiro presente',
  'Primeira viagem',
  'Aniversários',
  'Aniversário de casamento',
  'Data especial personalizada',
] as const;

export const THEME_PRESETS = [
  {
    id: 'rosa-classico',
    name: 'Rosa Clássico',
    primaryColor: '#be123c',
    secondaryColor: '#fdf2f8',
    accentColor: '#9333ea',
  },
  {
    id: 'vinho-ouro',
    name: 'Vinho & Champanhe',
    primaryColor: '#701a3b',
    secondaryColor: '#fff5f5',
    accentColor: '#b45309',
  },
  {
    id: 'lilas-sonho',
    name: 'Lilás Romântico',
    primaryColor: '#7e22ce',
    secondaryColor: '#faf5ff',
    accentColor: '#e11d48',
  },
  {
    id: 'por-do-sol',
    name: 'Pôr do Sol Suave',
    primaryColor: '#e11d48',
    secondaryColor: '#fff1f2',
    accentColor: '#db2777',
  },
] as const;

export function slugifyCoupleNames(name1: string, name2: string): string {
  const clean = (value: string) =>
    value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()
      .split(/\s+/)[0]
      .replace(/[^a-z0-9]/g, '') || 'amor';

  return `${clean(name1)}-e-${clean(name2)}`;
}

export function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}
