import { Platform, useWindowDimensions } from 'react-native';

/** Largura máxima do frame de celular só no navegador. */
export const LARGURA_MAX_TELA = 390;

/** Altura de referência do frame em monitores; em janelas menores encolhe. */
export const ALTURA_REF_TELA = 720;

/** Padding externo do frame no navegador. */
export const PADDING_SHELL = 16;

export type DimensoesTela = {
  larguraShell: number;
  alturaShell: number;
  /**
   * Frame web baixo ou estreito. A execução do exercício usa este valor.
   * Telas de leitura não devem encolher por causa dele no celular.
   */
  compacta: boolean;
};

/** No celular a letra fica no tamanho normal. O encolhimento vale só no frame web. */
export function useEncolherTipografia(): boolean {
  const { compacta } = useDimensoesTela();
  return Platform.OS === 'web' && compacta;
}

/** Sobe o conteúdo junto com o teclado. No navegador o sistema já faz isso. */
export function comportamentoTeclado(): 'padding' | 'height' | undefined {
  if (Platform.OS === 'ios') {
    return 'padding';
  }
  if (Platform.OS === 'android') {
    return 'height';
  }
  return undefined;
}

/**
 * Dimensões do shell das telas do app.
 * - No celular: a tela real, sem limite de 390 e sem descontar moldura.
 * - Na web: frame de celular, adaptado à janela para não estourar.
 */
export function useDimensoesTela(): DimensoesTela {
  const { width, height } = useWindowDimensions();

  if (Platform.OS !== 'web') {
    return {
      larguraShell: width,
      alturaShell: height,
      compacta: height < 640 || width < 360,
    };
  }

  const larguraDisponivel = Math.max(280, width - PADDING_SHELL * 2);
  const alturaDisponivel = Math.max(480, height - PADDING_SHELL * 2);
  const larguraShell = Math.min(LARGURA_MAX_TELA, larguraDisponivel);
  const alturaShell = Math.min(ALTURA_REF_TELA, alturaDisponivel);

  return {
    larguraShell,
    alturaShell,
    compacta: alturaShell < 640 || larguraShell < 360,
  };
}
