import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { useKeepAwake } from 'expo-keep-awake';
import {
  ActivityIndicator,
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import AcoesTreino from './treinoExecucao/AcoesTreino';
import { cores } from './treinoExecucao/cores';
import ExercicioHeader from './treinoExecucao/ExercicioHeader';
import ExercicioMidia from './treinoExecucao/ExercicioMidia';
import InstrucoesExercicio from './treinoExecucao/InstrucoesExercicio';
import ModalFinalizarTreino from './treinoExecucao/ModalFinalizarTreino';
import StatsRow from './treinoExecucao/StatsRow';
import TelaDescanso from './treinoExecucao/TelaDescanso';
import TimerExecucao from './treinoExecucao/TimerExecucao';
import { DESCANSO_INICIAL_SEGUNDOS, useTreinoExecucao } from '../hooks/useTreinoExecucao';
import { preCarregarVideosTreino } from '../services/videoCache';
import { ALVO_TOQUE_MINIMO, CORES, RAIOS } from '../theme/tokens';
import type { RegistroExecucao, TreinoDetalhadoDTO } from '../types/treino';
import { useDimensoesTela } from '../utils/layoutTela';

type TelaTreinoExecucaoProps = {
  readonly treino: TreinoDetalhadoDTO;
  readonly participanteId: number;
  readonly onFinish?: (registro: RegistroExecucao, sessaoId: number | null) => void;
  readonly onBackPress?: () => void;
};

export default function TelaTreinoExecucao({
  treino,
  participanteId,
  onFinish,
  onBackPress,
}: TelaTreinoExecucaoProps) {
  useKeepAwake();
  const { compacta, alturaShell } = useDimensoesTela();

  const {
    status,
    faseVisivel,
    exercicioIndex,
    serieAtual,
    exercicioAtual,
    proximoExercicio,
    remaining,
    registro,
    sessaoId,
    isConfirmModalOpen,
    percentualConcluido,
    descansoInicial,
    iniciandoSessao,
    finalizando,
    erroFinalizar,
    erroIniciar,
    pausar,
    retomar,
    pedirFinalizar,
    confirmarFinalizar,
    continuarTreino,
    tentarFinalizarNovamente,
  } = useTreinoExecucao(treino, participanteId);

  const jaNotificouRef = React.useRef(false);
  const handleMensagemFinalizacaoConcluida = React.useCallback(() => {
    if (!jaNotificouRef.current) {
      jaNotificouRef.current = true;
      onFinish?.(registro, sessaoId);
    }
  }, [registro, onFinish, sessaoId]);

  const urlAtual = exercicioAtual?.exercicio.videoUrl;
  const urlProximo = proximoExercicio?.exercicio.videoUrl;
  React.useEffect(() => {
    void preCarregarVideosTreino([urlAtual, urlProximo]);
  }, [urlAtual, urlProximo]);

  React.useEffect(() => {
    const assinatura = BackHandler.addEventListener('hardwareBackPress', () => {
      if (erroIniciar) {
        onBackPress?.();
        return true;
      }
      if (status === 'CONCLUIDA' || status === 'INTERROMPIDA') {
        handleMensagemFinalizacaoConcluida();
        return true;
      }
      if (isConfirmModalOpen) {
        continuarTreino();
        return true;
      }
      pedirFinalizar();
      return true;
    });
    return () => assinatura.remove();
  }, [
    continuarTreino,
    erroIniciar,
    handleMensagemFinalizacaoConcluida,
    isConfirmModalOpen,
    onBackPress,
    pedirFinalizar,
    status,
  ]);

  const pausado = status === 'PAUSADO';
  const alturaMinimaMidia = compacta
    ? Math.round(alturaShell * 0.28)
    : Math.round(alturaShell * 0.34);

  if (erroIniciar || !exercicioAtual) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <StatusBar style="dark" />
        <View style={styles.estadoCentral}>
          <Text style={styles.estadoTitulo}>Não foi possível iniciar o treino</Text>
          <Text style={styles.estadoMensagem}>
            {erroIniciar ?? 'Nenhum exercício encontrado para este treino.'}
          </Text>
          <Pressable
            style={({ pressed }) => [styles.estadoBotao, pressed && styles.pressionado]}
            onPress={onBackPress}
            accessibilityRole="button"
            accessibilityLabel="Voltar"
          >
            <Text style={styles.estadoBotaoTexto}>Voltar</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  if (iniciandoSessao) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <StatusBar style="dark" />
        <View style={styles.estadoCentral}>
          <ActivityIndicator size="large" color={cores.azul} />
          <Text style={styles.estadoTitulo}>Preparando seu treino...</Text>
          <Text style={styles.estadoMensagem}>Conectando com o servidor para registrar sua sessão.</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (finalizando) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <StatusBar style="dark" />
        <View style={styles.estadoCentral}>
          <ActivityIndicator size="large" color={cores.azul} />
          <Text style={styles.estadoTitulo}>Salvando seu treino...</Text>
          <Text style={styles.estadoMensagem}>Aguarde um instante enquanto registramos seu progresso.</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (erroFinalizar) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <StatusBar style="dark" />
        <View style={styles.estadoCentral}>
          <Text style={styles.estadoTitulo}>Não foi possível salvar o treino</Text>
          <Text style={styles.estadoMensagem}>{erroFinalizar}</Text>
          <View style={styles.acoesErroFinalizar}>
            <Pressable
              style={({ pressed }) => [styles.estadoBotao, pressed && styles.pressionado]}
              onPress={tentarFinalizarNovamente}
              accessibilityRole="button"
              accessibilityLabel="Tentar salvar novamente"
            >
              <Text style={styles.estadoBotaoTexto}>Tentar novamente</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.estadoBotaoSecundario, pressed && styles.pressionado]}
              onPress={handleMensagemFinalizacaoConcluida}
              accessibilityRole="button"
              accessibilityLabel="Sair sem salvar"
            >
              <Text style={styles.estadoBotaoSecundarioTexto}>Voltar ao início</Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (status === 'CONCLUIDA' || status === 'INTERROMPIDA') {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <StatusBar style="dark" />
        <ModalFinalizarTreino
          visivel
          tipo={status === 'CONCLUIDA' ? 'concluido' : 'interrompido'}
          onContinuar={handleMensagemFinalizacaoConcluida}
        />
      </SafeAreaView>
    );
  }

  if (faseVisivel === 'DESCANSO') {
    const ultimaSerieDoExercicio = !descansoInicial && serieAtual >= exercicioAtual.series;
    const proximaSerieExibida = descansoInicial || ultimaSerieDoExercicio ? 1 : serieAtual + 1;
    const proximoItemExibido = ultimaSerieDoExercicio ? proximoExercicio : exercicioAtual;
    const nomeProximoExibido = proximoItemExibido?.exercicio.nome ?? exercicioAtual.exercicio.nome;
    const duracaoDescansoExibida = descansoInicial
      ? DESCANSO_INICIAL_SEGUNDOS
      : ultimaSerieDoExercicio
        ? exercicioAtual.descansoTransicaoSegundos
        : exercicioAtual.descansoSegundos;

    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <StatusBar style="dark" />
        <TelaDescanso
          segundosRestantes={remaining}
          duracaoTotalSegundos={duracaoDescansoExibida}
          proximaSerie={proximaSerieExibida}
          nomeProximoExercicio={nomeProximoExibido}
          pausado={pausado}
          descansoInicial={descansoInicial}
          compacta={compacta}
          onTogglePause={pausado ? retomar : pausar}
          onFinalizar={pedirFinalizar}
        />
        <ModalFinalizarTreino
          visivel={isConfirmModalOpen}
          percentualConcluido={percentualConcluido}
          onContinuar={continuarTreino}
          onEncerrar={confirmarFinalizar}
        />
      </SafeAreaView>
    );
  }

  const instrucoes = exercicioAtual.exercicio.instrucao ?? [];
  const ultimaSerieDoExercicioAtual = serieAtual >= exercicioAtual.series;
  const descansoExibido =
    ultimaSerieDoExercicioAtual && proximoExercicio
      ? exercicioAtual.descansoTransicaoSegundos
      : ultimaSerieDoExercicioAtual
        ? 0
        : exercicioAtual.descansoSegundos;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <StatusBar style="dark" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <ExercicioHeader
          indice={exercicioIndex + 1}
          total={treino.itens.length}
          nome={exercicioAtual.exercicio.nome}
          compacta={compacta}
          onBackPress={pedirFinalizar}
        />

        <View style={[styles.midiaWrap, { height: Math.max(200, alturaMinimaMidia) }]}>
          <ExercicioMidia
            videoUrl={exercicioAtual.exercicio.videoUrl}
            velocidade={exercicioAtual.velocidadeExecucao}
            duracaoTotalSegundos={exercicioAtual.duracaoEstimadaSegundos}
            isPaused={pausado}
          />
          {pausado ? (
            <View style={styles.overlayPausado} accessibilityRole="alert">
              <View style={styles.badgePausado}>
                <MaterialCommunityIcons name="pause-circle" size={22} color="#ffffff" />
                <Text style={styles.badgePausadoTexto}>Treino pausado</Text>
              </View>
            </View>
          ) : null}
        </View>

        <View style={styles.rodape}>
          <View style={[styles.timerWrap, compacta && styles.timerWrapCompacto]}>
            <TimerExecucao
              segundosRestantes={remaining}
              duracaoTotalSegundos={exercicioAtual.duracaoEstimadaSegundos}
            />
          </View>

          <StatsRow
            serieAtual={serieAtual}
            totalSeries={exercicioAtual.series}
            duracaoSegundos={exercicioAtual.duracaoEstimadaSegundos}
            descansoSegundos={descansoExibido}
            rotuloDescanso={exercicioAtual.series > 1 ? 'Descanso' : 'Intervalo'}
            compacta={compacta}
          />

          <InstrucoesExercicio instrucoes={instrucoes} />

          <View style={styles.acoesWrap}>
            <AcoesTreino
              pausado={pausado}
              onTogglePause={pausado ? retomar : pausar}
              onFinalizar={pedirFinalizar}
            />
          </View>
        </View>
      </ScrollView>

      <ModalFinalizarTreino
        visivel={isConfirmModalOpen}
        percentualConcluido={percentualConcluido}
        onContinuar={continuarTreino}
        onEncerrar={confirmarFinalizar}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: cores.fundo,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 16,
  },
  midiaWrap: {
    marginHorizontal: 16,
    marginBottom: 8,
    position: 'relative',
  },
  overlayPausado: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 18,
    backgroundColor: 'rgba(15, 20, 35, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgePausado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: RAIOS.pilula,
    backgroundColor: CORES.primaria,
  },
  badgePausadoTexto: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  rodape: {
    flexShrink: 0,
  },
  timerWrap: {
    justifyContent: 'center',
    paddingVertical: 12,
  },
  timerWrapCompacto: {
    paddingVertical: 8,
  },
  acoesWrap: {
    paddingBottom: 12,
    paddingTop: 14,
  },
  estadoCentral: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 12,
  },
  estadoTitulo: {
    fontSize: 20,
    fontWeight: '800',
    color: cores.texto,
    textAlign: 'center',
  },
  estadoMensagem: {
    fontSize: 16,
    lineHeight: 23,
    color: cores.textoSecundario,
    textAlign: 'center',
    marginBottom: 8,
  },
  acoesErroFinalizar: {
    width: '100%',
    gap: 12,
    marginTop: 8,
  },
  estadoBotao: {
    minHeight: ALVO_TOQUE_MINIMO,
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: RAIOS.medio,
    backgroundColor: cores.azul,
    alignItems: 'center',
    justifyContent: 'center',
  },
  estadoBotaoTexto: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
  },
  estadoBotaoSecundario: {
    minHeight: ALVO_TOQUE_MINIMO,
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: RAIOS.medio,
    borderWidth: 1.5,
    borderColor: cores.borda,
    backgroundColor: cores.cartao,
    alignItems: 'center',
    justifyContent: 'center',
  },
  estadoBotaoSecundarioTexto: {
    fontSize: 16,
    fontWeight: '700',
    color: cores.texto,
  },
  pressionado: {
    opacity: 0.82,
  },
});
