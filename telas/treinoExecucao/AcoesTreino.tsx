import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ALVO_TOQUE_MINIMO, RAIOS } from '../../theme/tokens';
import { cores } from './cores';

type AcoesTreinoProps = {
  readonly pausado: boolean;
  readonly onTogglePause: () => void;
  readonly onFinalizar: () => void;
};

export default function AcoesTreino({ pausado, onTogglePause, onFinalizar }: AcoesTreinoProps) {
  const rotuloPausa = pausado ? 'Retomar treino' : 'Pausar treino';

  return (
    <View style={styles.container}>
      <Pressable
        style={({ pressed }) => [styles.botaoPausar, pressed && styles.pressionado]}
        onPress={onTogglePause}
        accessibilityRole="button"
        accessibilityLabel={rotuloPausa}
        accessibilityState={{ selected: pausado }}
      >
        <MaterialCommunityIcons
          name={pausado ? 'play-circle-outline' : 'pause-circle-outline'}
          size={22}
          color="#ffffff"
        />
        <Text style={styles.textoPausar}>{rotuloPausa}</Text>
      </Pressable>

      <Pressable
        style={({ pressed }) => [styles.botaoFinalizar, pressed && styles.pressionado]}
        onPress={onFinalizar}
        accessibilityRole="button"
        accessibilityLabel="Finalizar treino"
      >
        <MaterialCommunityIcons name="close-circle-outline" size={20} color={cores.vermelho} />
        <Text style={styles.textoFinalizar}>Finalizar treino</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    gap: 14,
    paddingHorizontal: 20,
  },
  botaoPausar: {
    minHeight: 52,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: RAIOS.medio,
    backgroundColor: cores.azul,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  textoPausar: {
    fontSize: 17,
    fontWeight: '800',
    color: '#ffffff',
  },
  botaoFinalizar: {
    minHeight: ALVO_TOQUE_MINIMO,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: RAIOS.medio,
    borderWidth: 1.5,
    borderColor: cores.vermelhoBorda,
    backgroundColor: cores.vermelhoFundo,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  textoFinalizar: {
    fontSize: 16,
    fontWeight: '700',
    color: cores.vermelho,
  },
  pressionado: {
    opacity: 0.82,
  },
});
