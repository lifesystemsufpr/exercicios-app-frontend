import { MaterialCommunityIcons } from '@expo/vector-icons';
import type React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { SemanaEngajamentoDTO } from '../../types/engajamento';
import { coresRanking, estiloBase } from './estilo';

/** O que o próximo treino da semana rende, conforme as regras de gamificação. */
function textoProximoPremio(treinos: number, meta: number): string {
  if (treinos >= meta) {
    return 'Meta da semana cumprida! Seu próximo treino estará disponível na segunda-feira.';
  }
  if (treinos === 0) {
    return 'Faça o primeiro treino da semana e ganhe 10 pontos.';
  }
  if (treinos === meta - 1) {
    return 'Mais 1 treino: +50 pontos de bônus e uma medalha.';
  }
  if (treinos === 1) {
    return 'Mais 1 treino: 10 pontos + 10 pontos de bônus.';
  }
  return 'Continue assim! Cada treino aproxima você da medalha da semana.';
}

export default function CartaoSemana({
  semana,
}: {
  readonly semana: SemanaEngajamentoDTO;
}): React.ReactElement {
  const { treinosRealizados, meta, semanasSeguidasCompletas, semanasParaEstrela } = semana;
  const metaSegura = Math.max(1, meta);
  const mostrarSequenciaEstrela = semanasParaEstrela > 0;
  const textoEstrela =
    semanasSeguidasCompletas >= semanasParaEstrela
      ? `Sequência para estrela: ${semanasParaEstrela} de ${semanasParaEstrela} semanas concluídas!`
      : `Sequência para estrela: ${semanasSeguidasCompletas} de ${semanasParaEstrela} semanas seguidas`;

  return (
    <View
      style={estiloBase.cartao}
      accessible
      accessibilityLabel={`Sua semana: ${treinosRealizados} de ${metaSegura} treinos realizados. ${mostrarSequenciaEstrela ? textoEstrela : ''}`}
    >
      <View style={styles.cabecalho}>
        <Text style={estiloBase.tituloCartao}>Sua semana</Text>
        <Text style={styles.contador}>
          {treinosRealizados} de {metaSegura} treinos
        </Text>
      </View>

      <View style={styles.segmentos}>
        {Array.from({ length: metaSegura }, (_, index) => (
          <View
            key={index}
            style={[styles.segmento, index < treinosRealizados && styles.segmentoFeito]}
          />
        ))}
      </View>

      <Text style={styles.destaque}>{textoProximoPremio(treinosRealizados, metaSegura)}</Text>

      {mostrarSequenciaEstrela ? (
        <View style={styles.estrelaRow}>
          <MaterialCommunityIcons name="star-outline" size={18} color={coresRanking.azul} />
          <Text style={styles.estrelaTexto}>{textoEstrela}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  cabecalho: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  contador: {
    fontSize: 15,
    fontWeight: '600',
    color: coresRanking.textoSecundario,
  },
  segmentos: {
    flexDirection: 'row',
    gap: 8,
    marginVertical: 12,
  },
  segmento: {
    flex: 1,
    height: 12,
    borderRadius: 6,
    backgroundColor: coresRanking.trilha,
  },
  segmentoFeito: {
    backgroundColor: coresRanking.verde,
  },
  destaque: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
    color: coresRanking.texto,
  },
  estrelaRow: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: coresRanking.borda,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  estrelaTexto: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    color: coresRanking.textoSecundario,
  },
});
