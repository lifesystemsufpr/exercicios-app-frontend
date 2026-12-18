import type React from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { CORES, RAIOS } from '../theme/tokens';

type AppModalProps = {
  readonly visivel: boolean;
  readonly onFechar?: () => void;
  readonly fecharAoTocarFundo?: boolean;
  readonly estiloCartao?: StyleProp<ViewStyle>;
  readonly children: React.ReactNode;
};

/**
 * Modal padronizado sobre `<Modal transparent>` nativo.
 * Garante cobertura da tab bar, z-index/elevation corretos no Android
 * (inclusive sobre Video/WebView) e suporte ao botao Voltar do sistema.
 */
export default function AppModal({
  visivel,
  onFechar,
  fecharAoTocarFundo = false,
  estiloCartao,
  children,
}: AppModalProps) {
  return (
    <Modal
      visible={visivel}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onFechar}
    >
      <View style={styles.overlay}>
        {fecharAoTocarFundo && onFechar ? (
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={onFechar}
            accessibilityRole="button"
            accessibilityLabel="Fechar diálogo"
          />
        ) : null}
        <View style={[styles.cartao, estiloCartao]} accessibilityViewIsModal>
          {children}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: CORES.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  cartao: {
    width: '100%',
    maxWidth: 360,
    maxHeight: '90%',
    borderRadius: RAIOS.grande,
    backgroundColor: CORES.fundoBranco,
    padding: 20,
    shadowColor: '#121826',
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
});

