import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ALVO_TOQUE_MINIMO } from '../../theme/tokens';
import { cores } from './cores';

type InstrucoesExercicioProps = {
  readonly instrucoes: string[];
};

export default function InstrucoesExercicio({ instrucoes }: InstrucoesExercicioProps) {
  const [aberto, setAberto] = React.useState(false);

  if (instrucoes.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      <Pressable
        onPress={() => setAberto((v) => !v)}
        style={({ pressed }) => [styles.toggle, pressed && styles.pressionado]}
        accessibilityRole="button"
        accessibilityLabel={aberto ? 'Ocultar instruções do exercício' : 'Ver instruções do exercício'}
        accessibilityState={{ expanded: aberto }}
      >
        <Text style={styles.toggleTexto}>{aberto ? 'Ocultar instruções' : 'Ver instruções'}</Text>
        <Text style={styles.seta}>{aberto ? '▲' : '▼'}</Text>
      </Pressable>

      {aberto ? (
        <View style={styles.lista}>
          {instrucoes.map((instrucao, indice) => (
            <View key={indice} style={styles.item}>
              <Text style={styles.marcador}>•</Text>
              <Text style={styles.itemTexto}>{instrucao}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 20,
    marginTop: 6,
  },
  toggle: {
    minHeight: ALVO_TOQUE_MINIMO,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: cores.cartao,
    borderWidth: 1,
    borderColor: cores.borda,
  },
  pressionado: {
    opacity: 0.8,
  },
  toggleTexto: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700',
    color: cores.azul,
  },
  seta: {
    fontSize: 16,
    color: cores.azul,
  },
  lista: {
    marginTop: 10,
    paddingHorizontal: 8,
    gap: 10,
  },
  item: {
    flexDirection: 'row',
    gap: 10,
  },
  marcador: {
    fontSize: 20,
    lineHeight: 27,
    color: cores.azul,
    fontWeight: '800',
  },
  itemTexto: {
    flex: 1,
    fontSize: 19,
    lineHeight: 27,
    color: cores.texto,
  },
});
