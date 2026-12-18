import { MaterialCommunityIcons } from '@expo/vector-icons';
import type React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { RankingFaseDTO, RankingItemDTO } from '../../types/engajamento';
import type { FaseTreino } from '../../types/treino';
import { coresRanking, estiloBase, iconesPremio, obterCorDaFase } from './estilo';

type TabelaRankingProps = {
  readonly ranking: RankingFaseDTO;
  readonly fase: FaseTreino;
  readonly faseLabel: string;
};

const colunas = [
  { chave: 'pontos', icone: iconesPremio.pontos, rotulo: 'Pontos', sigla: 'Pts' },
  { chave: 'estrelas', icone: iconesPremio.estrelas, rotulo: 'Estrelas', sigla: 'Estr.' },
  { chave: 'medalhas', icone: iconesPremio.medalhas, rotulo: 'Medalhas', sigla: 'Med.' },
  { chave: 'trofeus', icone: iconesPremio.trofeus, rotulo: 'Troféus', sigla: 'Trof.' },
] as const;

function LinhaRanking({ linha }: { readonly linha: RankingItemDTO }): React.ReactElement {
  const nome = linha.ehVoce ? `Você (${linha.nome})` : linha.nome;

  return (
    <View
      style={[styles.linha, linha.ehVoce && styles.linhaVoce]}
      accessible
      accessibilityLabel={`${linha.posicao}º lugar, ${nome}: ${linha.pontos} pontos, ${linha.estrelas} estrelas, ${linha.medalhas} medalhas, ${linha.trofeus} troféus`}
    >
      <Text style={[styles.posicao, linha.ehVoce && styles.textoVoce]}>{linha.posicao}º</Text>
      <Text style={[styles.nome, linha.ehVoce && styles.textoVoce]} numberOfLines={1}>
        {nome}
      </Text>
      {colunas.map((coluna) => (
        <Text key={coluna.chave} style={[styles.valor, linha.ehVoce && styles.textoVoce]}>
          {linha[coluna.chave]}
        </Text>
      ))}
    </View>
  );
}

export default function TabelaRanking({
  ranking,
  fase,
  faseLabel,
}: TabelaRankingProps): React.ReactElement {
  const cor = obterCorDaFase(fase);
  const textoParticipantes =
    ranking.totalParticipantes === 1
      ? '1 participante nesta fase'
      : `${ranking.totalParticipantes} participantes nesta fase`;

  return (
    <View style={[estiloBase.cartao, styles.cartao]}>
      <View style={styles.cabecalho}>
        <Text style={estiloBase.tituloCartao}>Ranking da sua fase</Text>
        <View style={[styles.selo, { backgroundColor: cor.fundo }]}>
          <Text style={[styles.seloTexto, { color: cor.texto }]}>{faseLabel}</Text>
        </View>
      </View>

      <View style={styles.linhaIcones} importantForAccessibility="no-hide-descendants">
        <View style={styles.espacoPosicao} />
        <View style={styles.espacoNome} />
        {colunas.map((coluna) => (
          <View key={coluna.chave} style={styles.colunaIcone}>
            <MaterialCommunityIcons name={coluna.icone} size={20} color={cor.principal} />
            <Text style={styles.colunaSigla}>{coluna.sigla}</Text>
          </View>
        ))}
      </View>

      {ranking.itens.map((linha) => (
        <LinhaRanking key={linha.participanteId} linha={linha} />
      ))}

      {ranking.participanteForaDoTopo ? (
        <>
          <Text style={styles.reticencias} importantForAccessibility="no">
            ⋯
          </Text>
          <LinhaRanking linha={ranking.participanteForaDoTopo} />
        </>
      ) : null}

      {ranking.itens.length === 0 ? (
        <Text style={[estiloBase.textoApoio, styles.vazio]}>
          Faça seu primeiro treino para entrar no ranking.
        </Text>
      ) : null}

      <Text style={[estiloBase.textoApoio, styles.rodape]}>{textoParticipantes}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  cartao: {
    paddingHorizontal: 8,
  },
  cabecalho: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 6,
    marginBottom: 6,
    gap: 8,
  },
  selo: {
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  seloTexto: {
    fontSize: 14,
    fontWeight: '700',
  },
  linhaIcones: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  espacoPosicao: { width: 32 },
  espacoNome: { flex: 1 },
  colunaIcone: {
    width: 38,
    alignItems: 'center',
    gap: 2,
  },
  colunaSigla: {
    fontSize: 11,
    fontWeight: '700',
    color: coresRanking.textoSecundario,
  },
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    paddingHorizontal: 6,
    borderRadius: 10,
  },
  linhaVoce: {
    backgroundColor: coresRanking.azulClaro,
  },
  posicao: {
    width: 32,
    fontSize: 16,
    color: coresRanking.texto,
  },
  nome: {
    flex: 1,
    fontSize: 16,
    color: coresRanking.texto,
    paddingRight: 4,
  },
  valor: {
    width: 38,
    textAlign: 'center',
    fontSize: 16,
    color: coresRanking.texto,
  },
  textoVoce: {
    fontWeight: '700',
    color: coresRanking.azul,
  },
  reticencias: {
    textAlign: 'center',
    fontSize: 18,
    color: coresRanking.textoSecundario,
  },
  vazio: {
    paddingHorizontal: 6,
    paddingVertical: 8,
  },
  rodape: {
    textAlign: 'center',
    marginTop: 6,
    fontSize: 14,
  },
});
