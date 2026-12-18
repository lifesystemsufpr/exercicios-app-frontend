import { StyleSheet, Text, View } from 'react-native';

import { formatarSegundosCronometro } from '../../utils/treino';
import { cores } from './cores';

type TimerExecucaoProps = {
  readonly segundosRestantes: number;
  readonly duracaoTotalSegundos: number;
};

export default function TimerExecucao({
  segundosRestantes,
  duracaoTotalSegundos,
}: TimerExecucaoProps) {
  const total = Math.max(duracaoTotalSegundos, 0);
  const restantes = Math.max(Math.min(segundosRestantes, total), 0);
  const progresso = total > 0 ? 1 - restantes / total : 0;
  const percentual = Math.round(progresso * 100);
  const tempoFormatado = formatarSegundosCronometro(restantes);

  return (
    <View
      style={styles.container}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Progresso do exercício, restam ${tempoFormatado}`}
      accessibilityValue={{ min: 0, max: 100, now: percentual }}
    >
      <View style={styles.cabecalho}>
        <Text style={styles.legenda}>Progresso do exercício</Text>
        <Text style={styles.tempoRestante}>{`Restam ${tempoFormatado}`}</Text>
      </View>
      <View style={styles.trilho}>
        <View style={[styles.preenchimento, { width: `${percentual}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'stretch',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: 8,
    gap: 8,
  },
  legenda: {
    fontSize: 14,
    fontWeight: '600',
    color: cores.textoSecundario,
  },
  tempoRestante: {
    fontSize: 18,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    color: cores.azul,
  },
  trilho: {
    width: '100%',
    height: 14,
    borderRadius: 999,
    backgroundColor: cores.azulClaro,
    overflow: 'hidden',
  },
  preenchimento: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: cores.azul,
  },
});
