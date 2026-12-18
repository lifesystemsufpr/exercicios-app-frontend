import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { cores } from './cores';

type AnelProgressoProps = {
  readonly valor: number;
  readonly progresso: number; // 0..1 — fração de tempo restante (1 = anel cheio, 0 = vazio)
  readonly tamanho?: number;
};

export default function AnelProgresso({ valor, progresso, tamanho = 240 }: AnelProgressoProps) {
  const espessura = 12;
  const raio = (tamanho - espessura) / 2;
  const circunferencia = 2 * Math.PI * raio;
  const fracaoVisivel = Math.max(0, Math.min(1, progresso));
  const offset = circunferencia * (1 - fracaoVisivel);

  return (
    <View
      style={[styles.container, { width: tamanho, height: tamanho }]}
      accessible
      accessibilityRole="timer"
      accessibilityLabel={`${valor} segundos restantes`}
    >
      <Svg width={tamanho} height={tamanho}>
        <Circle
          cx={tamanho / 2}
          cy={tamanho / 2}
          r={raio}
          stroke={cores.azulClaro}
          strokeWidth={espessura}
          fill="none"
        />
        <Circle
          cx={tamanho / 2}
          cy={tamanho / 2}
          r={raio}
          stroke={cores.azul}
          strokeWidth={espessura}
          strokeDasharray={`${circunferencia} ${circunferencia}`}
          strokeDashoffset={offset}
          strokeLinecap="round"
          fill="none"
          rotation={-90}
          origin={`${tamanho / 2}, ${tamanho / 2}`}
        />
      </Svg>
      <View style={styles.centro} pointerEvents="none">
        <Text style={styles.valor}>{valor}</Text>
        <Text style={styles.unidade}>segundos</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centro: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  valor: {
    fontSize: 60,
    lineHeight: 66,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    color: cores.azul,
  },
  unidade: {
    fontSize: 15,
    fontWeight: '600',
    color: cores.textoSecundario,
  },
});
