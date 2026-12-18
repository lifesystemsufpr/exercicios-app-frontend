import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { CORES, RAIOS } from '../../theme/tokens';
import AcoesTreino from './AcoesTreino';
import AnelProgresso from './AnelProgresso';
import { cores } from './cores';

type TelaDescansoProps = {
  readonly segundosRestantes: number;
  readonly duracaoTotalSegundos: number;
  readonly proximaSerie: number;
  readonly nomeProximoExercicio: string;
  readonly pausado: boolean;
  readonly descansoInicial?: boolean;
  readonly compacta?: boolean;
  readonly onTogglePause: () => void;
  readonly onFinalizar: () => void;
};

export default function TelaDescanso({
  segundosRestantes,
  duracaoTotalSegundos,
  proximaSerie,
  nomeProximoExercicio,
  pausado,
  descansoInicial = false,
  compacta = false,
  onTogglePause,
  onFinalizar,
}: TelaDescansoProps) {
  const progresso = duracaoTotalSegundos > 0 ? segundosRestantes / duracaoTotalSegundos : 0;
  const tamanhoAnel = compacta ? 180 : 230;
  const tituloTela = descansoInicial ? 'Prepare-se!' : 'Descanso';

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.titulo, compacta && styles.tituloCompacto]} accessibilityRole="header">
        {tituloTela}
      </Text>

      {pausado ? (
        <View style={styles.badgePausado} accessibilityRole="alert">
          <MaterialCommunityIcons name="pause-circle" size={18} color={CORES.primariaTextoBanner} />
          <Text style={styles.badgePausadoTexto}>Treino pausado</Text>
        </View>
      ) : null}

      <View style={styles.centroWrap}>
        <View style={styles.anelWrap}>
          <AnelProgresso valor={segundosRestantes} progresso={progresso} tamanho={tamanhoAnel} />
        </View>

        <Text style={styles.proximoLegenda}>
          {descansoInicial ? 'Primeiro exercício' : `Próximo: Série ${proximaSerie}`}
        </Text>
        <Text style={styles.proximoNome} numberOfLines={3}>
          {nomeProximoExercicio}
        </Text>
      </View>

      <View style={styles.acoesWrap}>
        <AcoesTreino pausado={pausado} onTogglePause={onTogglePause} onFinalizar={onFinalizar} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 16,
    paddingBottom: 16,
    gap: 12,
  },
  titulo: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '800',
    color: cores.texto,
  },
  tituloCompacto: {
    fontSize: 26,
    lineHeight: 32,
  },
  badgePausado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: RAIOS.pilula,
    backgroundColor: CORES.primariaClara,
    borderWidth: 1,
    borderColor: CORES.primariaBorda,
  },
  badgePausadoTexto: {
    fontSize: 15,
    fontWeight: '700',
    color: CORES.primariaTextoBanner,
  },
  centroWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  anelWrap: {
    marginBottom: 18,
  },
  proximoLegenda: {
    fontSize: 15,
    fontWeight: '600',
    color: cores.textoSecundario,
    marginBottom: 4,
  },
  proximoNome: {
    fontSize: 19,
    lineHeight: 25,
    fontWeight: '800',
    color: cores.texto,
    textAlign: 'center',
  },
  acoesWrap: {
    width: '100%',
  },
});
