/**
 * Tokens visuais centralizados do Meraki.
 * Todas as combinacoes de texto/fundo atingem WCAG 2.2 AA (>= 4.5:1 para texto normal).
 */
export const CORES = {
  // Marca e acoes primarias
  primaria: '#3250d8', // 6.55:1 com #ffffff
  primariaEscura: '#2640b8',
  primariaClara: '#eef2ff',
  primariaBorda: '#c5d2ff',
  primariaTextoBanner: '#24307a', // 10.56:1 sobre #eef2ff

  // Sucesso / iniciar treino
  sucesso: '#137a3a', // 5.36:1 com #ffffff
  sucessoClaro: '#eafaf0',
  sucessoBorda: '#bdeccf',
  sucessoTexto: '#155d33', // 7.45:1 sobre #eafaf0
  sucessoCalendario: '#d5f2df',

  // Erro / acoes destrutivas
  erro: '#c92a2f', // 5.65:1 com #ffffff; 5.29:1 sobre #fff5f5
  erroFundo: '#fff5f5',
  erroBorda: '#f2b8bc',
  erroTextoEscuro: '#8a1c13',

  // Superficies e neutros
  fundoPagina: '#f7f8fb',
  fundoBranco: '#ffffff',
  borda: '#dce2ee',
  bordaForte: '#cfd5e3',
  trilha: '#e6e9f0',

  // Tipografia (WCAG 2.2 AA sobre branco e #f7f8fb)
  textoPrincipal: '#1d2433', // 15.2:1 sobre branco
  textoSecundario: '#525b6e', // 6.84:1 sobre branco; 6.42:1 sobre #f7f8fb
  placeholder: '#616a7d', // 5.45:1 sobre branco

  // Estados desabilitados legiveis (>= 4.5:1)
  desabilitadoFundo: '#dfe4f0',
  desabilitadoTexto: '#525b6e', // 5.36:1 sobre #dfe4f0

  // Overlay de modais
  overlay: 'rgba(15, 20, 35, 0.55)',
} as const;

export const RAIOS = {
  pequeno: 10,
  medio: 14,
  grande: 20,
  pilula: 28,
} as const;

export const ESPACAMENTO = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 20,
  xl: 24,
} as const;

export const ALVO_TOQUE_MINIMO = 48;

