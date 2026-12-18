import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import {
  Image,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
  type LayoutChangeEvent,
} from 'react-native';

import { ALVO_TOQUE_MINIMO, CORES, RAIOS } from '../theme/tokens';

type TelaFeedbackProps = {
  readonly onSubmit?: (rating: number) => void | Promise<void>;
  readonly onSair?: () => void;
  readonly isSubmitting?: boolean;
  readonly errorMessage?: string | null;
};

const legendaPorNota: Record<number, string> = {
  0: 'Muito Fácil',
  2: 'Fácil',
  4: 'Moderado',
  6: 'Um pouco difícil',
  8: 'Difícil',
  10: 'Muito difícil',
};

function descricaoDaNota(nota: number): string {
  if (nota <= 1) return 'Muito Fácil';
  if (nota <= 3) return 'Fácil';
  if (nota <= 5) return 'Moderado';
  if (nota <= 7) return 'Um pouco difícil';
  if (nota <= 9) return 'Difícil';
  return 'Muito difícil';
}

const avatarPorNota: Partial<Record<number, ImageSourcePropType>> = {
  0: require('../assets/bonecos/Esforco_Barra_01_Facil.png'),
  3: require('../assets/bonecos/Esforco_Barra_02_Medio.png'),
  7: require('../assets/bonecos/Esforco_Barra_03_Dificil.png'),
  10: require('../assets/bonecos/Esforco_Barra_04_MuitoDificil.png'),
};

const notas = Array.from({ length: 11 }, (_, i) => 10 - i);
const TOTAL_LINHAS = notas.length;

const PROPORCAO_AVATAR = 4 / 3;
const LARGURA_COLUNA_AVATAR = '38%';
const LARGURA_TRILHA = 44;
const TAMANHO_SELETOR = 32;

function centroDaNota(nota: number, alturaLinha: number): number {
  return (10 - nota + 0.5) * alturaLinha;
}

export default function TelaFeedback({
  onSubmit,
  onSair,
  isSubmitting,
  errorMessage,
}: TelaFeedbackProps) {
  const [selectedRating, setSelectedRating] = React.useState<number | null>(null);
  const [escala, setEscala] = React.useState({ largura: 0, altura: 0 });
  const escalaRef = React.useRef<View>(null);
  const topoEscalaRef = React.useRef(0);
  const isRatingActive = selectedRating !== null;

  const alturaLinha = escala.altura / TOTAL_LINHAS;
  const larguraColunaAvatar = escala.largura * 0.38;
  const alturaAvatar = Math.min(
    96,
    escala.altura / 4 - 12,
    (larguraColunaAvatar - 8) / PROPORCAO_AVATAR,
  );
  const larguraAvatar = alturaAvatar * PROPORCAO_AVATAR;

  const atualizarTopoEscala = React.useCallback(() => {
    escalaRef.current?.measureInWindow((_x, y) => {
      if (Number.isFinite(y)) {
        topoEscalaRef.current = y;
      }
    });
  }, []);

  const handleEscalaLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setEscala({ largura: width, altura: height });
    atualizarTopoEscala();
  };

  const notaPelaPosicao = React.useCallback(
    (pageY: number) => {
      if (alturaLinha <= 0) {
        return null;
      }
      const y = pageY - topoEscalaRef.current;
      const linha = Math.min(TOTAL_LINHAS - 1, Math.max(0, Math.floor(y / alturaLinha)));
      return 10 - linha;
    },
    [alturaLinha],
  );

  const selecionarPelaPosicao = React.useCallback(
    (pageY: number) => {
      const nota = notaPelaPosicao(pageY);
      if (nota !== null) {
        setSelectedRating(nota);
      }
    },
    [notaPelaPosicao],
  );

  const sliderPanResponder = React.useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (event) => {
          const pageY = event.nativeEvent.pageY;
          escalaRef.current?.measureInWindow((_x, y) => {
            if (Number.isFinite(y)) {
              topoEscalaRef.current = y;
            }
            selecionarPelaPosicao(pageY);
          });
        },
        onPanResponderMove: (event) => {
          selecionarPelaPosicao(event.nativeEvent.pageY);
        },
      }),
    [selecionarPelaPosicao],
  );

  const ajustarNota = (delta: number) => {
    setSelectedRating((atual) => {
      const base = atual === null ? (delta > 0 ? 0 : 10) : atual + delta;
      return Math.min(10, Math.max(0, base));
    });
  };

  const podeEnviar = Boolean(onSubmit) && !isSubmitting && isRatingActive;

  return (
    <ScrollView
      style={styles.feedbackCard}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.title} accessibilityRole="header">
        Como foi o treino?
      </Text>
      <Text style={styles.subtitle}>
        Toque na barra abaixo ou use os botões − e + para avaliar o esforço de 0 a 10.
      </Text>

      <View
        ref={escalaRef}
        style={styles.escalaWrap}
        onLayout={handleEscalaLayout}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Esforço do treino, de 0 (muito fácil) a 10 (muito difícil)"
        accessibilityValue={{
          min: 0,
          max: 10,
          now: selectedRating ?? undefined,
          text:
            selectedRating === null
              ? 'Nenhuma nota escolhida'
              : `${selectedRating}, ${descricaoDaNota(selectedRating)}`,
        }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(event) =>
          ajustarNota(event.nativeEvent.actionName === 'increment' ? 1 : -1)
        }
        {...sliderPanResponder.panHandlers}
      >
        <View style={styles.colunaAvatar} pointerEvents="none">
          {alturaAvatar > 0 &&
            [10, 7, 3, 0].map((nota) => (
              <Image
                key={nota}
                source={avatarPorNota[nota]}
                resizeMode="contain"
                style={{ width: larguraAvatar, height: alturaAvatar }}
              />
            ))}
        </View>

        <View style={styles.colunaTrilha} pointerEvents="none">
          {alturaLinha > 0 && (
            <>
              <View
                style={[
                  styles.linhaVertical,
                  { top: centroDaNota(10, alturaLinha), bottom: alturaLinha / 2 },
                ]}
              />
              {notas.map((nota) => (
                <View
                  key={nota}
                  style={[
                    styles.marca,
                    { top: centroDaNota(nota, alturaLinha) - styles.marca.height / 2 },
                  ]}
                />
              ))}
              {selectedRating !== null ? (
                <View
                  style={[
                    styles.seletor,
                    { top: centroDaNota(selectedRating, alturaLinha) - TAMANHO_SELETOR / 2 },
                  ]}
                />
              ) : (
                <View
                  style={[
                    styles.seletorGuia,
                    { top: centroDaNota(5, alturaLinha) - TAMANHO_SELETOR / 2 },
                  ]}
                />
              )}
            </>
          )}
        </View>

        <View style={styles.notas} pointerEvents="none">
          {notas.map((nota) => {
            const isSelected = nota === selectedRating;
            return (
              <View key={nota} style={styles.notaLinha}>
                <Text style={[styles.notaNumero, isSelected && styles.notaAtiva]}>{nota}</Text>
                {legendaPorNota[nota] ? (
                  <Text
                    style={[styles.notaLegenda, isSelected && styles.notaAtiva]}
                    numberOfLines={1}
                  >
                    {legendaPorNota[nota]}
                  </Text>
                ) : null}
              </View>
            );
          })}
        </View>
      </View>

      <View style={styles.controleRapido}>
        <Pressable
          style={({ pressed }) => [
            styles.botaoAjuste,
            selectedRating === 0 && styles.botaoAjusteDesabilitado,
            pressed && styles.pressionado,
          ]}
          onPress={() => ajustarNota(-1)}
          disabled={selectedRating === 0}
          accessibilityRole="button"
          accessibilityLabel="Diminuir nota de esforço"
        >
          <MaterialCommunityIcons
            name="minus"
            size={24}
            color={selectedRating === 0 ? CORES.desabilitadoTexto : CORES.primaria}
          />
        </Pressable>

        <View style={styles.resumoNota}>
          <Text style={styles.resumoNotaTitulo}>
            {selectedRating === null ? 'Escolha uma nota' : `Nota ${selectedRating} de 10`}
          </Text>
          <Text style={styles.resumoNotaSubtitulo}>
            {selectedRating === null
              ? 'Toque na barra ou nos botões'
              : descricaoDaNota(selectedRating)}
          </Text>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.botaoAjuste,
            selectedRating === 10 && styles.botaoAjusteDesabilitado,
            pressed && styles.pressionado,
          ]}
          onPress={() => ajustarNota(1)}
          disabled={selectedRating === 10}
          accessibilityRole="button"
          accessibilityLabel="Aumentar nota de esforço"
        >
          <MaterialCommunityIcons
            name="plus"
            size={24}
            color={selectedRating === 10 ? CORES.desabilitadoTexto : CORES.primaria}
          />
        </Pressable>
      </View>

      {errorMessage ? (
        <View style={styles.alertaErro} accessibilityRole="alert">
          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      ) : null}

      <Pressable
        style={({ pressed }) => [
          styles.submitButton,
          podeEnviar ? styles.submitButtonEnabled : styles.submitButtonDisabled,
          pressed && podeEnviar && styles.pressionado,
        ]}
        onPress={() => {
          if (!podeEnviar || !onSubmit || selectedRating === null) {
            return;
          }
          void onSubmit(selectedRating);
        }}
        disabled={!podeEnviar}
        accessibilityRole="button"
        accessibilityLabel="Enviar avaliação"
        accessibilityState={{ disabled: !podeEnviar, busy: Boolean(isSubmitting) }}
      >
        <Text
          style={[
            styles.submitButtonText,
            !podeEnviar && styles.submitButtonTextDisabled,
          ]}
        >
          {isSubmitting ? 'Salvando...' : 'Enviar avaliação'}
        </Text>
      </Pressable>

      {errorMessage && onSair ? (
        <Pressable
          style={({ pressed }) => [styles.botaoSair, pressed && styles.pressionado]}
          onPress={onSair}
          accessibilityRole="button"
          accessibilityLabel="Voltar ao início"
        >
          <Text style={styles.botaoSairTexto}>Voltar ao início</Text>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  feedbackCard: {
    width: '100%',
    flex: 1,
    backgroundColor: CORES.fundoBranco,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 24,
  },
  title: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
    color: CORES.textoPrincipal,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 22,
    color: CORES.textoSecundario,
    marginBottom: 12,
  },
  escalaWrap: {
    height: 396,
    flexDirection: 'row',
    marginTop: 6,
    marginBottom: 16,
  },
  colunaAvatar: {
    width: LARGURA_COLUNA_AVATAR,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  colunaTrilha: {
    width: LARGURA_TRILHA,
    alignItems: 'center',
  },
  linhaVertical: {
    position: 'absolute',
    width: 8,
    borderRadius: 4,
    backgroundColor: CORES.trilha,
  },
  marca: {
    position: 'absolute',
    width: 14,
    height: 2,
    borderRadius: 1,
    backgroundColor: '#98a1b5',
  },
  seletor: {
    position: 'absolute',
    width: TAMANHO_SELETOR,
    height: TAMANHO_SELETOR,
    borderRadius: TAMANHO_SELETOR / 2,
    backgroundColor: CORES.primaria,
    borderWidth: 4,
    borderColor: '#ffffff',
    shadowColor: CORES.primaria,
    shadowOpacity: 0.35,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  seletorGuia: {
    position: 'absolute',
    width: TAMANHO_SELETOR,
    height: TAMANHO_SELETOR,
    borderRadius: TAMANHO_SELETOR / 2,
    backgroundColor: CORES.primariaClara,
    borderWidth: 2.5,
    borderColor: CORES.primaria,
    borderStyle: 'dashed',
  },
  notas: {
    flex: 1,
    paddingLeft: 8,
  },
  notaLinha: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  notaNumero: {
    width: 26,
    fontSize: 18,
    lineHeight: 22,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
    fontWeight: '600',
    color: CORES.textoPrincipal,
  },
  notaLegenda: {
    flexShrink: 1,
    fontSize: 15,
    lineHeight: 20,
    color: CORES.textoSecundario,
  },
  notaAtiva: {
    fontWeight: '800',
    color: CORES.primaria,
  },
  controleRapido: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: 12,
    borderRadius: RAIOS.medio,
    borderWidth: 1,
    borderColor: CORES.borda,
    backgroundColor: CORES.fundoPagina,
    marginBottom: 14,
  },
  botaoAjuste: {
    width: ALVO_TOQUE_MINIMO,
    height: ALVO_TOQUE_MINIMO,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: CORES.primaria,
    backgroundColor: CORES.fundoBranco,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botaoAjusteDesabilitado: {
    borderColor: CORES.borda,
    backgroundColor: CORES.desabilitadoFundo,
  },
  resumoNota: {
    flex: 1,
    alignItems: 'center',
  },
  resumoNotaTitulo: {
    fontSize: 17,
    fontWeight: '800',
    color: CORES.textoPrincipal,
  },
  resumoNotaSubtitulo: {
    fontSize: 14,
    color: CORES.textoSecundario,
    marginTop: 2,
  },
  alertaErro: {
    padding: 12,
    borderRadius: RAIOS.pequeno,
    borderWidth: 1,
    borderColor: CORES.erroBorda,
    backgroundColor: CORES.erroFundo,
    marginBottom: 12,
  },
  errorText: {
    fontSize: 15,
    lineHeight: 20,
    color: CORES.erroTextoEscuro,
    textAlign: 'center',
    fontWeight: '600',
  },
  submitButton: {
    minHeight: 54,
    borderRadius: RAIOS.pilula,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonEnabled: {
    backgroundColor: CORES.primaria,
  },
  submitButtonDisabled: {
    backgroundColor: CORES.desabilitadoFundo,
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '800',
  },
  submitButtonTextDisabled: {
    color: CORES.desabilitadoTexto,
  },
  botaoSair: {
    marginTop: 10,
    minHeight: ALVO_TOQUE_MINIMO,
    borderRadius: RAIOS.pilula,
    borderWidth: 1.5,
    borderColor: CORES.borda,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botaoSairTexto: {
    fontSize: 16,
    fontWeight: '700',
    color: CORES.textoPrincipal,
  },
  pressionado: {
    opacity: 0.82,
  },
});
