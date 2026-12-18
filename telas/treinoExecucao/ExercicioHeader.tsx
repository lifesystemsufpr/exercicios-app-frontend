import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ALVO_TOQUE_MINIMO } from '../../theme/tokens';
import { cores } from './cores';

type ExercicioHeaderProps = {
  readonly indice: number;
  readonly total: number;
  readonly nome: string;
  readonly compacta?: boolean;
  readonly onBackPress?: () => void;
};

export default function ExercicioHeader({
  indice,
  total,
  nome,
  compacta = false,
  onBackPress,
}: ExercicioHeaderProps) {
  return (
    <View style={[styles.container, compacta && styles.containerCompacto]}>
      <Pressable
        onPress={onBackPress}
        hitSlop={8}
        style={({ pressed }) => [styles.backButton, pressed && styles.pressionado]}
        accessibilityRole="button"
        accessibilityLabel="Encerrar ou pausar treino"
      >
        <MaterialCommunityIcons name="arrow-left" size={26} color={cores.texto} />
      </Pressable>
      <View style={styles.textos}>
        <Text style={styles.legenda}>{`Exercício ${indice} de ${total}`}</Text>
        <Text style={[styles.titulo, compacta && styles.tituloCompacto]} numberOfLines={2}>
          {nome}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 8,
  },
  containerCompacto: {
    paddingTop: 6,
    paddingBottom: 4,
  },
  backButton: {
    width: ALVO_TOQUE_MINIMO,
    height: ALVO_TOQUE_MINIMO,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  pressionado: {
    opacity: 0.7,
  },
  textos: {
    flex: 1,
    minWidth: 0,
  },
  legenda: {
    fontSize: 14,
    fontWeight: '600',
    color: cores.textoSecundario,
    marginBottom: 2,
  },
  titulo: {
    fontSize: 19,
    lineHeight: 24,
    fontWeight: '800',
    color: cores.texto,
  },
  tituloCompacto: {
    fontSize: 17,
    lineHeight: 22,
  },
});
