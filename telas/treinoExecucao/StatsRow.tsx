import { StyleSheet, View } from 'react-native';

import StatBox from './StatBox';

type StatsRowProps = {
  serieAtual: number;
  totalSeries: number;
  duracaoSegundos: number;
  descansoSegundos: number;
  rotuloDescanso?: string;
  compacta?: boolean;
};

export default function StatsRow({
  serieAtual,
  totalSeries,
  duracaoSegundos,
  descansoSegundos,
  rotuloDescanso = 'Descanso',
  compacta = false,
}: StatsRowProps) {
  return (
    <View style={[styles.container, compacta && styles.containerCompacto]}>
      <StatBox label="Série" valor={`${serieAtual}/${totalSeries}`} compacta={compacta} />
      <StatBox label="Duração" valor={`${duracaoSegundos}s`} compacta={compacta} />
      <StatBox label={rotuloDescanso} valor={`${descansoSegundos}s`} compacta={compacta} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexShrink: 0,
    flexDirection: 'row',
    gap: 10,
    marginHorizontal: 20,
    marginBottom: 6,
  },
  containerCompacto: {
    gap: 8,
    marginBottom: 4,
  },
});
