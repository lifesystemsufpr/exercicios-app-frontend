import { StyleSheet } from 'react-native';

import { CORES, RAIOS } from '../../theme/tokens';
import type { FaseTreino } from '../../types/treino';

export const coresRanking = {
  fundo: CORES.fundoBranco,
  texto: CORES.textoPrincipal,
  textoSecundario: CORES.textoSecundario,
  borda: CORES.borda,
  azul: CORES.primaria,
  azulClaro: CORES.primariaClara,
  verde: CORES.sucesso,
  verdeTexto: CORES.sucessoTexto,
  trilha: CORES.trilha,
  roxo: '#5c47d6',
};

export type CorFaseConfig = {
  readonly principal: string;
  readonly fundo: string;
  readonly texto: string;
  readonly nome: string;
};

/** A cor dos prêmios depende da fase de treino (documento de gamificação). */
export const corDaFase: Record<FaseTreino, CorFaseConfig> = {
  INICIANTE: { principal: '#9e5d1b', fundo: '#faeeda', texto: '#633806', nome: 'Bronze' },
  INTERMEDIARIO: { principal: '#5e6b78', fundo: '#eef1f4', texto: '#3d4852', nome: 'Prata' },
  AVANCADO: { principal: '#9a6f00', fundo: '#fdf4d8', texto: '#5c4306', nome: 'Ouro' },
};

export function obterCorDaFase(fase: FaseTreino | string | undefined): CorFaseConfig {
  if (fase === 'INTERMEDIARIO' || fase === 'AVANCADO' || fase === 'INICIANTE') {
    return corDaFase[fase];
  }
  return corDaFase.INICIANTE;
}

/** Ícones usados para cada prêmio. */
export const iconesPremio = {
  pontos: 'circle-multiple',
  estrelas: 'star',
  medalhas: 'medal',
  trofeus: 'trophy',
} as const;

export const estiloBase = StyleSheet.create({
  cartao: {
    backgroundColor: coresRanking.fundo,
    borderWidth: 1,
    borderColor: coresRanking.borda,
    borderRadius: RAIOS.medio,
    padding: 14,
  },
  tituloCartao: {
    fontSize: 18,
    fontWeight: '700',
    color: coresRanking.texto,
  },
  textoApoio: {
    fontSize: 15,
    lineHeight: 21,
    color: coresRanking.textoSecundario,
  },
});
