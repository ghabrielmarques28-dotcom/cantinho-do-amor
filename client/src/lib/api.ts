const TOKEN_KEY = 'nosso_cantinho_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function apiRequest<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    formData?: FormData;
    token?: string | null;
  } = {}
): Promise<T> {
  const token = options.token !== undefined ? options.token : getStoredToken();
  const headers: Record<string, string> = {};

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (options.body !== undefined && !options.formData) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(path, {
    method: options.method || 'GET',
    headers,
    body: options.formData ? options.formData : options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    throw new ApiError(data?.error || 'Erro ao comunicar com o servidor.', response.status);
  }

  return data as T;
}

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
  { id: 'classic-parchment', name: 'Pergaminho Clássico', desc: 'Papel creme suave com bordas vintage' },
  { id: 'rose-petal', name: 'Pétala de Rosa', desc: 'Rosa delicado e romântico' },
  { id: 'lilac-dream', name: 'Sonho Lilás', desc: 'Lavanda serena e poética' },
  { id: 'midnight-wine', name: 'Vinho Noturno', desc: 'Elegância intensa em vinho escuro' },
  { id: 'wax-seal', name: 'Selo de Cera Real', desc: 'Visual clássico de carta lacrada' },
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

export function formatMoneyBrl(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
