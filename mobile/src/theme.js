export const COLORS = {
  bg: '#070B14',
  surface: '#0F172A',
  surfaceAlt: '#162038',
  border: '#233252',
  primary: '#00E5FF',     // Neon Cyber Cyan
  secondary: '#A855F7',   // Electric Purple
  success: '#10B981',     // Emerald
  warning: '#F59E0B',     // Amber
  danger: '#F43F5E',      // Crimson
  text: '#F8FAFC',
  textMuted: '#94A3B8',
  textDim: '#64748B',
};

export const CATEGORIES = [
  'Todos',
  'GPUs',
  'CPUs',
  'PCs Gamer',
  'Monitores',
  'Periféricos',
];

export const ORDER_STATUSES = [
  'Todos',
  'Processando',
  'Em Separação',
  'Enviado',
  'Entregue',
  'Cancelado',
];

export function formatBRL(value) {
  const num = Number(value || 0);
  return `R$ ${num
    .toFixed(2)
    .replace('.', ',')
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

export function formatUSD(brlValue, usdBrlRate) {
  if (!usdBrlRate || usdBrlRate <= 0) return 'US$ --';
  const usd = Number(brlValue || 0) / usdBrlRate;
  return `US$ ${usd.toFixed(2)}`;
}
