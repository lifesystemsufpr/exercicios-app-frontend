import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

type Props = { children: React.ReactNode };
type State = { falhou: boolean };

/** Impede tela branca/fechamento se o primeiro render lançar exceção (build Play, sem Metro). */
export default class ErrorBoundary extends React.Component<Props, State> {
  state: State = { falhou: false };

  static getDerivedStateFromError(): State {
    return { falhou: true };
  }

  render() {
    if (this.state.falhou) {
      return (
        <View style={styles.caixa}>
          <Text style={styles.titulo}>Não foi possível abrir o Meraki</Text>
          <Text style={styles.texto}>Feche o aplicativo e abra de novo. Se persistir, reinstale a versão de teste.</Text>
        </View>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  caixa: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: '#ffffff',
  },
  titulo: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1d2433',
    marginBottom: 8,
  },
  texto: {
    fontSize: 16,
    lineHeight: 22,
    color: '#4b5366',
  },
});
