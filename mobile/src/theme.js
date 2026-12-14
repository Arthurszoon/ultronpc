export const COLORS = {
  bg: '#F4F7F5',          // Fundo geral (branco levemente esverdeado)
  surface: '#FFFFFF',     // Cards e barras
  surfaceAlt: '#EEF5F0',  // Campos, chips inativos
  border: '#D5E3DA',
  primary: '#16A34A',     // Verde principal
  primaryDark: '#15803D',
  primarySoft: '#DCFCE7', // Verde bem claro para destaques
  secondary: '#0F766E',   // Verde-petróleo
  info: '#2563EB',
  success: '#15803D',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  text: '#0F172A',
  textMuted: '#475569',
  textDim: '#94A3B8',
  onPrimary: '#FFFFFF',   // Texto/ícones sobre botões verdes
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
