import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { CORES, RAIOS } from '../../theme/tokens';

const BANNER_DURACAO_MS = 10_000;
const BANNER_ANIMACAO_MS = 280;
const BANNER_DESLOCAMENTO = -140;

type BannerBoasVindasProps = {
  readonly mensagem: string;
  readonly prontoParaExibir: boolean;
};

/**
 * Toast não-bloqueante de boas-vindas exibido uma única vez ao entrar na aba Início.
 * Tem duração de 10s para leitura confortável e botão explícito de fechar.
 */
export default function BannerBoasVindas({
  mensagem,
  prontoParaExibir,
}: BannerBoasVindasProps): React.ReactElement | null {
  const [montado, setMontado] = React.useState(false);
  const translateY = React.useRef(new Animated.Value(BANNER_DESLOCAMENTO)).current;
  const opacidade = React.useRef(new Animated.Value(0)).current;
  const timeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const jaExibidoRef = React.useRef(false);

  const esconder = React.useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: BANNER_DESLOCAMENTO,
        duration: BANNER_ANIMACAO_MS,
        useNativeDriver: true,
      }),
      Animated.timing(opacidade, {
        toValue: 0,
        duration: BANNER_ANIMACAO_MS,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        setMontado(false);
      }
    });
  }, [opacidade, translateY]);

  const mostrar = React.useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    setMontado(true);
    translateY.setValue(BANNER_DESLOCAMENTO);
    opacidade.setValue(0);
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: 0,
        duration: BANNER_ANIMACAO_MS,
        useNativeDriver: true,
      }),
      Animated.timing(opacidade, {
        toValue: 1,
        duration: BANNER_ANIMACAO_MS,
        useNativeDriver: true,
      }),
    ]).start();
    timeoutRef.current = setTimeout(esconder, BANNER_DURACAO_MS);
  }, [esconder, opacidade, translateY]);

  React.useEffect(() => {
    if (prontoParaExibir && !jaExibidoRef.current) {
      jaExibidoRef.current = true;
      mostrar();
    }
  }, [mostrar, prontoParaExibir]);

  // Limpeza isolada apenas na desmontagem para não cancelar o timer em re-renders.
  React.useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };
  }, []);

  if (!montado) {
    return null;
  }

  return (
    <Animated.View
      style={[
        styles.bannerWrapper,
        {
          opacity: opacidade,
          transform: [{ translateY }],
        },
      ]}
      pointerEvents="box-none"
    >
      <View
        style={styles.bannerCartao}
        accessible
        accessibilityRole="alert"
        accessibilityLabel={mensagem}
        accessibilityLiveRegion="polite"
      >
        <Text style={styles.bannerTexto}>{mensagem}</Text>
        <Pressable
          onPress={esconder}
          style={({ pressed }) => [styles.fecharBotao, pressed && styles.fecharPressionado]}
          accessibilityRole="button"
          accessibilityLabel="Fechar mensagem de boas-vindas"
          hitSlop={8}
        >
          <MaterialCommunityIcons name="close" size={20} color={CORES.primariaTextoBanner} />
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bannerWrapper: {
    position: 'absolute',
    top: 12,
    left: 14,
    right: 14,
    zIndex: 50,
    elevation: 8,
  },
  bannerCartao: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: RAIOS.medio,
    backgroundColor: CORES.primariaClara,
    borderWidth: 1,
    borderColor: CORES.primariaBorda,
    paddingLeft: 16,
    paddingRight: 10,
    paddingVertical: 14,
    shadowColor: '#1c2333',
    shadowOpacity: 0.2,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
  },
  bannerTexto: {
    flex: 1,
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '600',
    color: CORES.primariaTextoBanner,
  },
  fecharBotao: {
    minWidth: 36,
    minHeight: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fecharPressionado: {
    backgroundColor: CORES.primariaBorda,
  },
});

