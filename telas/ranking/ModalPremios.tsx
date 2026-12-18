import { MaterialCommunityIcons } from '@expo/vector-icons';
import type React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import AppModal from '../../componentes/AppModal';
import { ALVO_TOQUE_MINIMO, CORES } from '../../theme/tokens';
import type { FaseTreino } from '../../types/treino';
import { coresRanking, iconesPremio, obterCorDaFase } from './estilo';

type ModalPremiosProps = {
  readonly visivel: boolean;
  readonly fase: FaseTreino;
  readonly onFechar: () => void;
};

const regras = [
  {
    icone: iconesPremio.pontos,
    titulo: 'Pontos',
    texto:
      '+10 pontos a cada treino concluído. No 2º treino da semana, você ganha +10 pontos de bônus.',
  },
  {
    icone: iconesPremio.medalhas,
    titulo: 'Medalha',
    texto: 'Fez 3 treinos na semana? Ganha uma medalha e +50 pontos de bônus.',
  },
  {
    icone: iconesPremio.estrelas,
    titulo: 'Estrela',
    texto: 'Fez 3 treinos por semana durante 3 semanas seguidas? Ganha uma estrela e +100 pontos.',
  },
  {
    icone: iconesPremio.trofeus,
    titulo: 'Troféu',
    texto: 'Ao completar cada nível de treino, você ganha um troféu, uma estrela e +100 pontos.',
  },
] as const;

export default function ModalPremios({
  visivel,
  fase,
  onFechar,
}: ModalPremiosProps): React.ReactElement {
  const cor = obterCorDaFase(fase);

  return (
    <AppModal visivel={visivel} onFechar={onFechar} fecharAoTocarFundo estiloCartao={styles.caixa}>
      <View style={styles.cabecalho}>
        <Text style={styles.titulo} accessibilityRole="header">
          Como ganhar prêmios
        </Text>
        <Pressable
          onPress={onFechar}
          style={({ pressed }) => [styles.botaoFechar, pressed && styles.botaoFecharPressionado]}
          accessibilityRole="button"
          accessibilityLabel="Fechar explicação dos prêmios"
          hitSlop={6}
        >
          <MaterialCommunityIcons name="close" size={24} color={CORES.textoSecundario} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.conteudo} showsVerticalScrollIndicator={false}>
        {regras.map((regra) => (
          <View key={regra.titulo} style={styles.regra}>
            <View style={[styles.iconeFundo, { backgroundColor: cor.fundo }]}>
              <MaterialCommunityIcons name={regra.icone} size={28} color={cor.principal} />
            </View>
            <View style={styles.regraTexto}>
              <Text style={styles.regraTitulo}>{regra.titulo}</Text>
              <Text style={styles.regraDescricao}>{regra.texto}</Text>
            </View>
          </View>
        ))}

        <View style={styles.nota}>
          <Text style={styles.notaTexto}>
            Ao passar de fase, você entra em um novo ranking: os pontos e as medalhas recomeçam, e
            as estrelas e os troféus continuam com você.
          </Text>
        </View>
      </ScrollView>

      <Pressable
        style={({ pressed }) => [styles.botao, pressed && styles.botaoPressionado]}
        onPress={onFechar}
        accessibilityRole="button"
        accessibilityLabel="Entendi, fechar explicação dos prêmios"
      >
        <Text style={styles.botaoTexto}>Entendi</Text>
      </Pressable>
    </AppModal>
  );
}

const styles = StyleSheet.create({
  caixa: {
    padding: 18,
  },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 12,
  },
  titulo: {
    flex: 1,
    fontSize: 22,
    fontWeight: '800',
    color: coresRanking.texto,
  },
  botaoFechar: {
    minWidth: 44,
    minHeight: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botaoFecharPressionado: {
    backgroundColor: CORES.trilha,
  },
  conteudo: {
    gap: 16,
    paddingBottom: 14,
  },
  regra: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  iconeFundo: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  regraTexto: {
    flex: 1,
  },
  regraTitulo: {
    fontSize: 18,
    fontWeight: '700',
    color: coresRanking.texto,
  },
  regraDescricao: {
    fontSize: 16,
    lineHeight: 23,
    color: coresRanking.textoSecundario,
  },
  nota: {
    backgroundColor: CORES.fundoPagina,
    borderRadius: 12,
    padding: 12,
  },
  notaTexto: {
    fontSize: 15,
    lineHeight: 22,
    color: coresRanking.texto,
  },
  botao: {
    marginTop: 8,
    minHeight: ALVO_TOQUE_MINIMO + 4,
    borderRadius: 26,
    backgroundColor: coresRanking.azul,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botaoPressionado: {
    opacity: 0.85,
  },
  botaoTexto: {
    color: CORES.fundoBranco,
    fontSize: 18,
    fontWeight: '700',
  },
});
