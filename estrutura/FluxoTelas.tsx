import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { StatusBar } from 'expo-status-bar';
import {
  ActivityIndicator,
  BackHandler,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  buscarPerfilParticipante,
  buscarTreinoAtivoDoParticipante,
  encerrarSessao,
  enviarFeedback,
  invalidarCacheSessao,
  login,
  redefinirSenha,
  salvarAvatar,
  solicitarCodigoSenha,
  type GeneroAvatar,
  type ParticipanteLogado,
} from '../services/treinoService';
import {
  ouvirRespostaNotificacao,
  registrarNotificacoesPush,
  removerNotificacoesPush,
} from '../services/pushNotifications';
import {
  aoExpirar,
  carregarSessaoPersistida,
  definirTokenSessao,
  limparSessaoPersistida,
  salvarSessaoPersistida,
} from '../services/sessao';
import { preCarregarVideosTreino } from '../services/videoCache';
import TelaEscolhaAvatar from '../telas/TelaEscolhaAvatar';
import ModalPremiosTreino from '../telas/premios/ModalPremiosTreino';
import TelaFeedback from '../telas/TelaFeedback';
import TelaEngajamento from '../telas/TelaEngajamento';
import TelaInicio, {
  MENSAGEM_LIMITE_TREINOS_SEMANA,
  MENSAGEM_TREINO_CONCLUIDO_HOJE,
  type ProximoTreinoResumo,
} from '../telas/TelaInicio';
import TelaInstrucao from '../telas/TelaInstrucao';
import TelaLogin from '../telas/TelaLogin';
import TelaPerfil from '../telas/TelaPerfil';
import TelaRedefinirSenha from '../telas/TelaRedefinirSenha';
import TelaTreinoExecucao from '../telas/TelaTreinoExecucao';
import { ALVO_TOQUE_MINIMO, CORES, RAIOS } from '../theme/tokens';
import type { ResultadoFeedback } from '../types/premios';
import type { RegistroExecucao, TreinoDetalhadoDTO } from '../types/treino';
import { PADDING_SHELL, useDimensoesTela } from '../utils/layoutTela';
import {
  calcularDuracaoTreinoSegundos,
  calcularPercentualConcluido,
  PERCENTUAL_MINIMO_SESSAO_VALIDA,
} from '../utils/treino';

type Etapa = 'login' | 'redefinirSenha' | 'escolhaAvatar' | 'app';
type TrainingStep = 'intro' | 'execucao' | 'feedback';
type Aba = 'inicio' | 'treino' | 'ranking' | 'perfil';

type IconeAba = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

const itensAba: readonly {
  readonly key: Aba;
  readonly icone: IconeAba;
  readonly iconeAtivo: IconeAba;
  readonly label: string;
}[] = [
  { key: 'inicio', icone: 'home-outline', iconeAtivo: 'home', label: 'Início' },
  { key: 'treino', icone: 'dumbbell', iconeAtivo: 'dumbbell', label: 'Treino' },
  { key: 'ranking', icone: 'trophy-outline', iconeAtivo: 'trophy', label: 'Ranking' },
  { key: 'perfil', icone: 'account-outline', iconeAtivo: 'account', label: 'Perfil' },
];

export default function FluxoTelas() {
  const { larguraShell, alturaShell } = useDimensoesTela();
  const molduraWeb = Platform.OS === 'web';
  const estiloShell = React.useMemo(
    () => (molduraWeb ? { width: larguraShell, height: alturaShell } : undefined),
    [molduraWeb, larguraShell, alturaShell],
  );

  const [restaurandoSessao, setRestaurandoSessao] = React.useState(true);
  const [etapa, setEtapa] = React.useState<Etapa>('login');
  const [editandoAvatarOverlay, setEditandoAvatarOverlay] = React.useState(false);
  const [redefinirDePerfil, setRedefinirDePerfil] = React.useState(false);
  const [abaAtiva, setAbaAtiva] = React.useState<Aba>('inicio');
  const [screenIndex, setScreenIndex] = React.useState<TrainingStep>('intro');
  const [isLoggingIn, setIsLoggingIn] = React.useState(false);
  const [isResettingPassword, setIsResettingPassword] = React.useState(false);
  const [isSavingAvatar, setIsSavingAvatar] = React.useState(false);
  const [isSubmittingFeedback, setIsSubmittingFeedback] = React.useState(false);
  const [loginError, setLoginError] = React.useState<string | null>(null);
  const [mensagemSucessoLogin, setMensagemSucessoLogin] = React.useState<string | null>(null);
  const [redefinirSenhaError, setRedefinirSenhaError] = React.useState<string | null>(null);
  const [avatarError, setAvatarError] = React.useState<string | null>(null);
  const [feedbackError, setFeedbackError] = React.useState<string | null>(null);
  const [premiosDoTreino, setPremiosDoTreino] = React.useState<ResultadoFeedback | null>(null);
  const [participante, setParticipante] = React.useState<ParticipanteLogado | null>(null);
  const [avatarGenero, setAvatarGenero] = React.useState<GeneroAvatar | null>(null);
  const [nomeAvatar, setNomeAvatar] = React.useState<string>('');
  const [treino, setTreino] = React.useState<TreinoDetalhadoDTO | null>(null);
  const [treinoLoading, setTreinoLoading] = React.useState(true);
  const [treinoError, setTreinoError] = React.useState<string | null>(null);
  const [sessaoId, setSessaoId] = React.useState<number | null>(null);
  const [treinouHoje, setTreinouHoje] = React.useState(false);
  const [semanaCompleta, setSemanaCompleta] = React.useState(false);
  const [, setTreinosNaSemana] = React.useState(0);
  const [metaSemana, setMetaSemana] = React.useState(3);

  const recarregarTreinoAtivo = React.useCallback(async (participanteId: number) => {
    setTreinoLoading(true);
    try {
      const proximo = await buscarTreinoAtivoDoParticipante(participanteId);
      setTreino(proximo);
      setTreinoError(null);
      void preCarregarVideosTreino(proximo.itens.map((item) => item.exercicio.videoUrl));
    } catch (error) {
      setTreinoError(error instanceof Error ? error.message : 'Erro ao carregar o próximo treino');
    } finally {
      setTreinoLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let ativo = true;
    void (async () => {
      try {
        const sessaoSalva = await carregarSessaoPersistida();
        if (!sessaoSalva || !ativo) {
          return;
        }
        setParticipante(sessaoSalva);
        try {
          const perfil = await buscarPerfilParticipante(sessaoSalva.participanteId, {
            forcarAtualizacao: true,
          });
          if (!ativo) {
            return;
          }
          setAvatarGenero(perfil.avatarGenero);
          setNomeAvatar(perfil.nomeAvatar ?? '');
          setEtapa(perfil.avatarGenero ? 'app' : 'escolhaAvatar');
          void recarregarTreinoAtivo(sessaoSalva.participanteId);
        } catch {
          // Sessão expirada (401) já dispara limparEstadoLocal; erro de rede mantém login.
          if (!ativo) {
            return;
          }
          await limparSessaoPersistida();
          definirTokenSessao(null);
          setParticipante(null);
          setEtapa('login');
        }
      } finally {
        if (ativo) {
          setRestaurandoSessao(false);
        }
      }
    })();
    return () => {
      ativo = false;
    };
  }, [recarregarTreinoAtivo]);

  React.useEffect(() => {
    return ouvirRespostaNotificacao(() => {
      setEtapa((atual) => (atual === 'app' ? 'app' : atual));
      setAbaAtiva('inicio');
      setScreenIndex('intro');
    });
  }, []);

  const materiaisTreino = React.useMemo(() => {
    return (treino?.instrucao ?? '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }, [treino]);

  const duracaoTotalTreinoSegundos = React.useMemo(
    () => calcularDuracaoTreinoSegundos(treino),
    [treino],
  );

  const proximoTreinoResumo: ProximoTreinoResumo | null = React.useMemo(() => {
    if (!treino) {
      return null;
    }

    return {
      nome: treino.nome,
      fase: treino.fase,
      nivel: treino.nivel,
      quantidadeExercicios: treino.itens.length,
      duracaoTotalSegundos: calcularDuracaoTreinoSegundos(treino),
    };
  }, [treino]);

  const handleIniciarTreinoPelaHome = () => {
    if (treinouHoje || semanaCompleta) {
      return;
    }
    setAbaAtiva('treino');
    setScreenIndex('intro');
  };

  const handleBackPress = React.useCallback(() => {
    if (screenIndex === 'feedback') {
      setFeedbackError(null);
      setScreenIndex('intro');
      setAbaAtiva('inicio');
      return;
    }

    if (screenIndex === 'execucao') {
      setScreenIndex('intro');
      return;
    }

    setAbaAtiva('inicio');
  }, [screenIndex]);

  const resetarEstadoLocal = React.useCallback(() => {
    invalidarCacheSessao();
    definirTokenSessao(null);
    setParticipante(null);
    setAvatarGenero(null);
    setNomeAvatar('');
    setEditandoAvatarOverlay(false);
    setRedefinirDePerfil(false);
    setTreino(null);
    setTreinoLoading(true);
    setTreinoError(null);
    setSessaoId(null);
    setTreinouHoje(false);
    setSemanaCompleta(false);
    setTreinosNaSemana(0);
    setMetaSemana(3);
    setPremiosDoTreino(null);
    setAbaAtiva('inicio');
    setScreenIndex('intro');
    setLoginError(null);
    setRedefinirSenhaError(null);
    setAvatarError(null);
    setFeedbackError(null);
    setEtapa('login');
  }, []);

  const handleLogout = React.useCallback(() => {
    const participanteAtual = participante;
    setMensagemSucessoLogin(null);
    void (async () => {
      if (participanteAtual) {
        await removerNotificacoesPush(participanteAtual.participanteId);
      }
      await encerrarSessao();
    })();
    resetarEstadoLocal();
  }, [participante, resetarEstadoLocal]);

  React.useEffect(() => {
    aoExpirar(() => {
      setMensagemSucessoLogin(null);
      resetarEstadoLocal();
      setLoginError('Sua sessão expirou. Entre novamente para continuar.');
    });
    return () => aoExpirar(null);
  }, [resetarEstadoLocal]);

  React.useEffect(() => {
    const assinatura = BackHandler.addEventListener('hardwareBackPress', () => {
      if (editandoAvatarOverlay) {
        setAvatarError(null);
        setEditandoAvatarOverlay(false);
        return true;
      }
      if (etapa === 'redefinirSenha') {
        setRedefinirSenhaError(null);
        if (redefinirDePerfil && participante) {
          setRedefinirDePerfil(false);
          setEtapa('app');
        } else {
          setEtapa('login');
        }
        return true;
      }
      if (etapa === 'escolhaAvatar') {
        if (avatarGenero) {
          setAvatarError(null);
          setEtapa('app');
        }
        return true;
      }
      if (etapa === 'app') {
        if (abaAtiva === 'treino' && screenIndex === 'execucao') {
          return false;
        }
        if (abaAtiva === 'treino') {
          handleBackPress();
          return true;
        }
        if (abaAtiva !== 'inicio') {
          setAbaAtiva('inicio');
          return true;
        }
      }
      return false;
    });
    return () => assinatura.remove();
  }, [
    abaAtiva,
    avatarGenero,
    editandoAvatarOverlay,
    etapa,
    handleBackPress,
    participante,
    redefinirDePerfil,
    screenIndex,
  ]);

  const handleTreinoFinish = (registro: RegistroExecucao, sessaoIdFinalizada: number | null) => {
    setSessaoId(sessaoIdFinalizada);
    const percentual = calcularPercentualConcluido(registro.itens, treino);

    if (percentual < PERCENTUAL_MINIMO_SESSAO_VALIDA) {
      setScreenIndex('intro');
      setAbaAtiva('inicio');
      return;
    }

    setTreinouHoje(true);
    setTreinosNaSemana((atual) => {
      const proximos = Math.min(atual + 1, metaSemana);
      setSemanaCompleta(proximos >= metaSemana);
      return proximos;
    });
    setScreenIndex('feedback');
  };

  const handleFeedbackSubmit = async (rating: number) => {
    if (sessaoId === null) {
      setFeedbackError('Sessão não encontrada para salvar a avaliação.');
      return;
    }

    try {
      setIsSubmittingFeedback(true);
      const resultado = await enviarFeedback(sessaoId, rating);
      setPremiosDoTreino(resultado);
      setFeedbackError(null);
      setScreenIndex('intro');
      setAbaAtiva('ranking');

      if (participante) {
        void recarregarTreinoAtivo(participante.participanteId);
      }
    } catch (error) {
      setFeedbackError(
        error instanceof Error ? error.message : 'Não foi possível salvar sua avaliação.',
      );
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  const salvarAvatarDoParticipante = async (genero: GeneroAvatar, nome: string) => {
    if (!participante) {
      setAvatarGenero(genero);
      setNomeAvatar(nome);
      setAvatarError(null);
      setEditandoAvatarOverlay(false);
      setEtapa('app');
      return;
    }

    try {
      setIsSavingAvatar(true);
      await salvarAvatar(participante.participanteId, genero, nome);
      setAvatarGenero(genero);
      setNomeAvatar(nome);
      setAvatarError(null);
      const atualizado: ParticipanteLogado = { ...participante, avatarConfigurado: true };
      setParticipante(atualizado);
      await salvarSessaoPersistida(atualizado);
      setEditandoAvatarOverlay(false);
      setEtapa('app');
      void recarregarTreinoAtivo(participante.participanteId);
    } catch (error) {
      setAvatarError(
        error instanceof Error ? error.message : 'Não foi possível salvar o avatar.',
      );
    } finally {
      setIsSavingAvatar(false);
    }
  };

  const renderCartaoTreinoBloqueado = (
    titulo: string,
    mensagem: string,
    iconeBadge: 'calendar' | 'sun',
    textoBadge: string,
  ) => (
    <View style={styles.treinoConcluidoTela}>
      <View style={styles.treinoConcluidoCartao}>
        <View style={styles.treinoConcluidoIconeWrap}>
          <Feather name="check" size={36} color="#ffffff" />
        </View>
        <Text style={styles.treinoConcluidoTitulo}>{titulo}</Text>
        <Text style={styles.treinoConcluidoMensagem}>{mensagem}</Text>
        <View style={styles.treinoConcluidoBadge}>
          <Feather name={iconeBadge} size={16} color={CORES.sucessoTexto} />
          <Text style={styles.treinoConcluidoBadgeTexto}>{textoBadge}</Text>
        </View>
        <Pressable
          style={({ pressed }) => [styles.treinoConcluidoBotao, pressed && styles.pressionado]}
          onPress={() => setAbaAtiva('ranking')}
          accessibilityRole="button"
          accessibilityLabel="Ver meu progresso e ranking"
        >
          <Text style={styles.treinoConcluidoBotaoTexto}>Ver meu progresso e ranking</Text>
        </Pressable>
      </View>
    </View>
  );

  const renderPlaceholder = (titulo: string, descricao: string) => (
    <View style={styles.placeholder}>
      <Text style={styles.placeholderTitle}>{titulo}</Text>
      <Text style={styles.placeholderText}>{descricao}</Text>
    </View>
  );

  const renderTreino = () => {
    if (!treino) {
      return renderPlaceholder(
        'Treino',
        treinoLoading
          ? 'Carregando treino...'
          : treinoError ?? 'Nenhum treino disponível no momento.',
      );
    }

    if (semanaCompleta && screenIndex === 'intro') {
      return renderCartaoTreinoBloqueado(
        'Semana completa',
        MENSAGEM_LIMITE_TREINOS_SEMANA,
        'calendar',
        'Volte na segunda',
      );
    }

    if (treinouHoje && screenIndex === 'intro') {
      return renderCartaoTreinoBloqueado(
        'Treino de hoje concluído',
        MENSAGEM_TREINO_CONCLUIDO_HOJE,
        'sun',
        'Volte amanhã',
      );
    }

    return (
      <View style={styles.trainingArea}>
        <View style={styles.screensRow}>
          {screenIndex === 'feedback' ? (
            <TelaFeedback
              onSubmit={handleFeedbackSubmit}
              onSair={handleBackPress}
              isSubmitting={isSubmittingFeedback}
              errorMessage={feedbackError}
            />
          ) : screenIndex === 'execucao' ? (
            <View style={styles.phoneBoundary}>
              {participante ? (
                <TelaTreinoExecucao
                  treino={treino}
                  participanteId={participante.participanteId}
                  onFinish={handleTreinoFinish}
                  onBackPress={handleBackPress}
                />
              ) : (
                <View style={styles.phoneBoundaryPlaceholder}>
                  <Text style={styles.placeholderText}>Faça login para iniciar o treino.</Text>
                </View>
              )}
            </View>
          ) : (
            <TelaInstrucao
              avatarGenero={avatarGenero}
              materiais={materiaisTreino}
              nomeTreino={treino.nome}
              quantidadeExercicios={treino.itens.length}
              duracaoTotalSegundos={duracaoTotalTreinoSegundos}
              primaryLabel={treinoLoading ? 'Carregando...' : 'Iniciar treino'}
              disabled={treinoLoading}
              onBackPress={handleBackPress}
              onPrimaryPress={() => setScreenIndex('execucao')}
            />
          )}
        </View>
      </View>
    );
  };

  if (restaurandoSessao) {
    return (
      <SafeAreaView style={[styles.appShell, !molduraWeb && styles.appShellNativo]} edges={['top', 'bottom']}>
        <StatusBar style="dark" />
        <View style={styles.placeholder}>
          <ActivityIndicator size="large" color={CORES.primaria} />
          <Text style={styles.placeholderText}>Carregando Meraki...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (etapa === 'login') {
    return (
      <SafeAreaView style={[styles.appShell, !molduraWeb && styles.appShellNativo]} edges={['top', 'bottom']}>
        <StatusBar style="dark" />
        <View style={[styles.modalScreen, molduraWeb && styles.modalScreenWeb]}>
          <View
            style={[
              styles.phoneShell,
              molduraWeb ? styles.phoneShellWeb : styles.phoneShellNativo,
              estiloShell,
            ]}
          >
            <TelaLogin
              isSubmitting={isLoggingIn}
              errorMessage={loginError}
              successMessage={mensagemSucessoLogin}
              onClearFeedback={() => {
                setLoginError(null);
                setMensagemSucessoLogin(null);
              }}
              onForgotPasswordPress={() => {
                setLoginError(null);
                setMensagemSucessoLogin(null);
                setRedefinirSenhaError(null);
                setRedefinirDePerfil(false);
                setEtapa('redefinirSenha');
              }}
              onSubmit={async (cpf, senha) => {
                try {
                  setIsLoggingIn(true);
                  setMensagemSucessoLogin(null);
                  const participanteLogado = await login(cpf, senha);
                  setLoginError(null);
                  setParticipante(participanteLogado);
                  setAbaAtiva('inicio');
                  setScreenIndex('intro');

                  void registrarNotificacoesPush(participanteLogado.participanteId);

                  if (!participanteLogado.avatarConfigurado) {
                    setEtapa('escolhaAvatar');
                  } else {
                    try {
                      const perfil = await buscarPerfilParticipante(participanteLogado.participanteId);
                      setAvatarGenero(perfil.avatarGenero);
                      setNomeAvatar(perfil.nomeAvatar ?? '');
                    } catch {
                      // Perfil indisponível: segue no app com o token já gravado.
                    }
                    setEtapa('app');
                  }

                  void recarregarTreinoAtivo(participanteLogado.participanteId);
                } catch (error) {
                  setLoginError(error instanceof Error ? error.message : 'Não foi possível entrar.');
                } finally {
                  setIsLoggingIn(false);
                }
              }}
            />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (etapa === 'redefinirSenha') {
    return (
      <SafeAreaView style={[styles.appShell, !molduraWeb && styles.appShellNativo]} edges={['top', 'bottom']}>
        <StatusBar style="dark" />
        <View style={[styles.modalScreen, molduraWeb && styles.modalScreenWeb]}>
          <View
            style={[
              styles.phoneShell,
              molduraWeb ? styles.phoneShellWeb : styles.phoneShellNativo,
              estiloShell,
            ]}
          >
            <TelaRedefinirSenha
              isSubmitting={isResettingPassword}
              errorMessage={redefinirSenhaError}
              onClearError={() => setRedefinirSenhaError(null)}
              onBackPress={() => {
                setRedefinirSenhaError(null);
                if (redefinirDePerfil && participante) {
                  setRedefinirDePerfil(false);
                  setEtapa('app');
                } else {
                  setEtapa('login');
                }
              }}
              onSolicitarCodigo={async (cpf, dataNascimento) => {
                setIsResettingPassword(true);
                try {
                  await solicitarCodigoSenha(cpf, dataNascimento);
                  setRedefinirSenhaError(null);
                } catch (error) {
                  setRedefinirSenhaError(
                    error instanceof Error ? error.message : 'Não foi possível enviar o código',
                  );
                  throw error;
                } finally {
                  setIsResettingPassword(false);
                }
              }}
              onConfirmarCodigo={async (cpf, novaSenha, confirmacaoSenha, codigo) => {
                try {
                  setIsResettingPassword(true);
                  await redefinirSenha(cpf, novaSenha, confirmacaoSenha, codigo);
                  setRedefinirSenhaError(null);
                  if (redefinirDePerfil && participante) {
                    setRedefinirDePerfil(false);
                    setEtapa('app');
                  } else {
                    setMensagemSucessoLogin(
                      'Senha redefinida com sucesso! Agora entre com sua nova senha.',
                    );
                    setEtapa('login');
                  }
                } catch (error) {
                  setRedefinirSenhaError(
                    error instanceof Error ? error.message : 'Os dados informados não conferem',
                  );
                  throw error;
                } finally {
                  setIsResettingPassword(false);
                }
              }}
            />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (etapa === 'escolhaAvatar') {
    const primeiroAcessoObrigatorio = !avatarGenero;
    return (
      <SafeAreaView style={[styles.appShell, !molduraWeb && styles.appShellNativo]} edges={['top', 'bottom']}>
        <StatusBar style="dark" />
        <View style={[styles.modalScreen, molduraWeb && styles.modalScreenWeb]}>
          <View
            style={[
              styles.phoneShell,
              molduraWeb ? styles.phoneShellWeb : styles.phoneShellNativo,
              estiloShell,
            ]}
          >
            <TelaEscolhaAvatar
              isSubmitting={isSavingAvatar}
              errorMessage={avatarError}
              initialGenero={avatarGenero}
              initialNomeAvatar={nomeAvatar}
              onBackPress={
                primeiroAcessoObrigatorio
                  ? undefined
                  : () => {
                      setAvatarError(null);
                      setEtapa('app');
                    }
              }
              onContinue={salvarAvatarDoParticipante}
            />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const escondeBottomBar =
    editandoAvatarOverlay || (abaAtiva === 'treino' && screenIndex !== 'intro');

  return (
    <SafeAreaView style={[styles.appShell, !molduraWeb && styles.appShellNativo]} edges={['top', 'bottom']}>
      <StatusBar style="dark" />

      <View style={[styles.phoneShellWrap, molduraWeb && styles.phoneShellWrapWeb]}>
        <View
          style={[
            styles.phoneShell,
            molduraWeb ? styles.phoneShellWeb : styles.phoneShellNativo,
            estiloShell,
          ]}
        >
          <View style={styles.phoneContent}>
            {abaAtiva === 'ranking' && (
              <View style={styles.rankingArea}>
                {participante ? (
                  <TelaEngajamento participanteId={participante.participanteId} />
                ) : (
                  renderPlaceholder(
                    'Ranking',
                    'Faça login para visualizar seu ranking e engajamento.',
                  )
                )}
              </View>
            )}
            {abaAtiva === 'treino' && renderTreino()}
            {abaAtiva === 'inicio' && !participante &&
              renderPlaceholder('Início', 'Faça login para visualizar seu início.')}
            {abaAtiva === 'perfil' && !participante &&
              renderPlaceholder('Perfil', 'Faça login para visualizar seu perfil.')}
            {participante && (
              <View
                style={[styles.tabLayer, abaAtiva !== 'inicio' && styles.tabLayerHidden]}
                pointerEvents={abaAtiva === 'inicio' ? 'auto' : 'none'}
              >
                <TelaInicio
                  participanteId={participante.participanteId}
                  nome={participante.nome}
                  avatarGenero={avatarGenero}
                  proximoTreino={proximoTreinoResumo}
                  proximoTreinoCarregando={treinoLoading}
                  onIniciarTreino={handleIniciarTreinoPelaHome}
                  onAbrirPerfil={() => setAbaAtiva('perfil')}
                  onAbrirRanking={() => setAbaAtiva('ranking')}
                  visivel={abaAtiva === 'inicio' && !editandoAvatarOverlay}
                  onTreinouHojeChange={setTreinouHoje}
                  onSemanaChange={({ completa, realizados, meta }) => {
                    setSemanaCompleta(completa);
                    setTreinosNaSemana(realizados);
                    setMetaSemana(meta);
                  }}
                  onRefazerRespondido={() => {
                    void recarregarTreinoAtivo(participante.participanteId);
                  }}
                  onPullRefresh={() => {
                    void recarregarTreinoAtivo(participante.participanteId);
                  }}
                />
              </View>
            )}
            {participante && (
              <View
                style={[styles.tabLayer, abaAtiva !== 'perfil' && styles.tabLayerHidden]}
                pointerEvents={abaAtiva === 'perfil' ? 'auto' : 'none'}
              >
                <TelaPerfil
                  participanteId={participante.participanteId}
                  onAlterarAvatar={() => {
                    setAvatarError(null);
                    setEditandoAvatarOverlay(true);
                  }}
                  onAlterarSenha={() => {
                    setRedefinirSenhaError(null);
                    setRedefinirDePerfil(true);
                    setEtapa('redefinirSenha');
                  }}
                  onLogout={handleLogout}
                  visivel={abaAtiva === 'perfil' && !editandoAvatarOverlay}
                />
              </View>
            )}

            {editandoAvatarOverlay ? (
              <View style={styles.avatarOverlayLayer}>
                <TelaEscolhaAvatar
                  isSubmitting={isSavingAvatar}
                  errorMessage={avatarError}
                  initialGenero={avatarGenero}
                  initialNomeAvatar={nomeAvatar}
                  onBackPress={() => {
                    setAvatarError(null);
                    setEditandoAvatarOverlay(false);
                  }}
                  onContinue={salvarAvatarDoParticipante}
                />
              </View>
            ) : null}
          </View>

          {!escondeBottomBar && (
            <View style={styles.tabBar} accessibilityRole="tablist">
              {itensAba.map((item) => {
                const ativo = item.key === abaAtiva;
                return (
                  <Pressable
                    key={item.key}
                    style={({ pressed }) => [
                      styles.tabButton,
                      ativo && styles.tabButtonActive,
                      pressed && styles.pressionado,
                    ]}
                    onPress={() => setAbaAtiva(item.key)}
                    accessibilityRole="tab"
                    accessibilityLabel={item.label}
                    accessibilityState={{ selected: ativo }}
                  >
                    <MaterialCommunityIcons
                      name={ativo ? item.iconeAtivo : item.icone}
                      size={24}
                      color={ativo ? CORES.primaria : CORES.textoSecundario}
                      importantForAccessibility="no"
                    />
                    <Text style={[styles.tabLabel, ativo && styles.tabLabelActive]}>
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}

          <ModalPremiosTreino
            resultado={premiosDoTreino}
            onFechar={() => setPremiosDoTreino(null)}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  appShell: {
    flex: 1,
    backgroundColor: CORES.fundoPagina,
  },
  appShellNativo: {
    backgroundColor: CORES.fundoBranco,
  },
  phoneShellWrap: {
    flex: 1,
  },
  phoneShellWrapWeb: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: PADDING_SHELL,
    paddingVertical: PADDING_SHELL,
  },
  phoneShell: {
    backgroundColor: CORES.fundoBranco,
    flexDirection: 'column',
  },
  phoneShellNativo: {
    flex: 1,
    width: '100%',
    alignSelf: 'stretch',
  },
  phoneShellWeb: {
    borderRadius: 22,
    overflow: 'hidden',
    shadowColor: '#121826',
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: {
      width: 0,
      height: 10,
    },
    elevation: 6,
  },
  phoneContent: {
    flex: 1,
    overflow: 'hidden',
  },
  rankingArea: {
    flex: 1,
    width: '100%',
    alignSelf: 'stretch',
  },
  tabLayer: {
    ...StyleSheet.absoluteFillObject,
  },
  tabLayerHidden: {
    display: 'none',
  },
  avatarOverlayLayer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 20,
    backgroundColor: CORES.fundoBranco,
  },
  modalScreen: {
    flex: 1,
  },
  modalScreenWeb: {
    paddingHorizontal: PADDING_SHELL,
    paddingVertical: PADDING_SHELL,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trainingArea: {
    flex: 1,
  },
  screensRow: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'stretch',
  },
  phoneBoundary: {
    flex: 1,
    overflow: 'hidden',
  },
  phoneBoundaryPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: CORES.fundoBranco,
    paddingHorizontal: 24,
  },
  placeholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
    gap: 12,
  },
  placeholderTitle: {
    fontSize: 26,
    lineHeight: 32,
    color: CORES.textoPrincipal,
    fontWeight: '800',
  },
  placeholderText: {
    fontSize: 17,
    lineHeight: 24,
    color: CORES.textoSecundario,
    textAlign: 'center',
  },
  treinoConcluidoTela: {
    flex: 1,
    backgroundColor: '#f3faf6',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  treinoConcluidoCartao: {
    borderRadius: RAIOS.grande,
    backgroundColor: CORES.fundoBranco,
    borderWidth: 1,
    borderColor: CORES.sucessoBorda,
    paddingHorizontal: 22,
    paddingTop: 28,
    paddingBottom: 24,
    alignItems: 'center',
    shadowColor: CORES.sucessoTexto,
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  treinoConcluidoIconeWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: CORES.sucesso,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  treinoConcluidoTitulo: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
    color: CORES.textoPrincipal,
    textAlign: 'center',
    marginBottom: 12,
  },
  treinoConcluidoMensagem: {
    fontSize: 16,
    lineHeight: 23,
    color: CORES.textoSecundario,
    textAlign: 'center',
    marginBottom: 18,
  },
  treinoConcluidoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: CORES.sucessoClaro,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: CORES.sucessoBorda,
    marginBottom: 18,
  },
  treinoConcluidoBadgeTexto: {
    fontSize: 15,
    fontWeight: '700',
    color: CORES.sucessoTexto,
  },
  treinoConcluidoBotao: {
    width: '100%',
    minHeight: ALVO_TOQUE_MINIMO,
    borderRadius: RAIOS.pilula,
    backgroundColor: CORES.primaria,
    paddingHorizontal: 20,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  treinoConcluidoBotaoTexto: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
  },
  tabBar: {
    borderTopWidth: 1,
    borderColor: CORES.borda,
    backgroundColor: CORES.fundoBranco,
    paddingTop: 6,
    paddingBottom: 8,
    paddingHorizontal: 8,
    flexDirection: 'row',
    justifyContent: 'space-around',
    gap: 4,
  },
  tabButton: {
    flex: 1,
    minHeight: 54,
    borderRadius: RAIOS.medio,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 4,
    gap: 2,
  },
  tabButtonActive: {
    backgroundColor: CORES.primariaClara,
  },
  tabLabel: {
    fontSize: 14,
    color: CORES.textoSecundario,
    fontWeight: '600',
  },
  tabLabelActive: {
    color: CORES.primaria,
    fontWeight: '800',
  },
  pressionado: {
    opacity: 0.8,
  },
});
