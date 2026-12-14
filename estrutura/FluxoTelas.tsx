import React from 'react';
import { Feather } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import {
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  buscarPerfilParticipante,
  buscarTreinoAtivoDoParticipante,
  enviarFeedback,
  encerrarSessao,
  login,
  redefinirSenha,
  salvarAvatar,
  solicitarCodigoSenha,
  type GeneroAvatar,
  type ParticipanteLogado,
} from '../services/treinoService';
import { registrarNotificacoesPush, removerNotificacoesPush } from '../services/pushNotifications';
import { aoExpirar, definirTokenSessao } from '../services/sessao';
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
import type { ResultadoFeedback } from '../types/premios';
import type { RegistroExecucao, TreinoDetalhadoDTO, TreinoExercicioDTO } from '../types/treino';
import { PADDING_SHELL, useDimensoesTela } from '../utils/layoutTela';

type Etapa = 'login' | 'redefinirSenha' | 'escolhaAvatar' | 'app';
type TrainingStep = 'intro' | 'execucao' | 'feedback';
type Aba = 'inicio' | 'treino' | 'ranking' | 'perfil';

const itensAba: Array<{ key: Aba; icon: string; label: string }> = [
  { key: 'inicio', icon: '🏠', label: 'Início' },
  { key: 'treino', icon: '🏋️', label: 'Treino' },
  { key: 'ranking', icon: '🏆', label: 'Ranking' },
  { key: 'perfil', icon: '👤', label: 'Perfil' },
];

function calcularDuracaoSegundos(treino: TreinoDetalhadoDTO | null): number {
  if (!treino) {
    return 0;
  }

  if (typeof treino.duracaoEstimadaMinutos === 'number') {
    return Math.max(0, treino.duracaoEstimadaMinutos * 60);
  }

  return treino.itens.reduce((total, item) => {
    const execucao = item.duracaoEstimadaSegundos * item.series;
    const descanso = item.descansoSegundos * Math.max(0, item.series - 1);
    return total + execucao + descanso;
  }, 0);
}

export default function FluxoTelas() {
  const { larguraShell, alturaShell } = useDimensoesTela();
  const molduraWeb = Platform.OS === 'web';
  const estiloShell = React.useMemo(
    () => (molduraWeb ? { width: larguraShell, height: alturaShell } : undefined),
    [molduraWeb, larguraShell, alturaShell],
  );

  const [etapa, setEtapa] = React.useState<Etapa>('login');
  const [abaAtiva, setAbaAtiva] = React.useState<Aba>('inicio');
  const [screenIndex, setScreenIndex] = React.useState<TrainingStep>('intro');
  const [isLoggingIn, setIsLoggingIn] = React.useState(false);
  const [isResettingPassword, setIsResettingPassword] = React.useState(false);
  const [isSavingAvatar, setIsSavingAvatar] = React.useState(false);
  const [isSubmittingFeedback, setIsSubmittingFeedback] = React.useState(false);
  const [loginError, setLoginError] = React.useState<string | null>(null);
  const [redefinirSenhaError, setRedefinirSenhaError] = React.useState<string | null>(null);
  const [avatarError, setAvatarError] = React.useState<string | null>(null);
  const [feedbackError, setFeedbackError] = React.useState<string | null>(null);
  // Prêmios do treino recém-avaliado: abre o pop-up por cima da tela de ranking.
  const [premiosDoTreino, setPremiosDoTreino] = React.useState<ResultadoFeedback | null>(null);
  const [participante, setParticipante] = React.useState<ParticipanteLogado | null>(null);
  const [avatarGenero, setAvatarGenero] = React.useState<GeneroAvatar | null>(null);
  const [nomeAvatar, setNomeAvatar] = React.useState<string>('');
  const [treino, setTreino] = React.useState<TreinoDetalhadoDTO | null>(null);
  const [treinoLoading, setTreinoLoading] = React.useState(true);
  const [treinoError, setTreinoError] = React.useState<string | null>(null);
  const [sessaoId, setSessaoId] = React.useState<number | null>(null);
  // Vem da TelaInicio (que já busca /inicio). Usado pra aba "Treino" do menu
  // inferior também respeitar 1 treino/dia e o limite de 3 treinos/semana,
  // sem entrar na tela de instrução só pra descobrir o bloqueio no final.
  const [treinouHoje, setTreinouHoje] = React.useState(false);
  const [semanaCompleta, setSemanaCompleta] = React.useState(false);
  /** Contagem local da semana (espelha engajamento); incrementa ao finalizar treino válido. */
  const [, setTreinosNaSemana] = React.useState(0);
  const [metaSemana, setMetaSemana] = React.useState(3);

  const materiaisTreino = React.useMemo(() => {
    return (treino?.instrucao ?? '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }, [treino]);

  const duracaoTotalTreinoSegundos = React.useMemo(
    () => calcularDuracaoSegundos(treino),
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
      duracaoTotalSegundos: calcularDuracaoSegundos(treino),
    };
  }, [treino]);

  const handleIniciarTreinoPelaHome = () => {
    if (treinouHoje || semanaCompleta) {
      return;
    }
    setAbaAtiva('treino');
    setScreenIndex('intro');
  };

  const handleBackPress = () => {
    if (screenIndex === 'feedback') {
      setScreenIndex('execucao');
      return;
    }

    if (screenIndex === 'execucao') {
      setScreenIndex('intro');
    }
  };

  const recarregarTreinoAtivo = React.useCallback(async (participanteId: number) => {
    try {
      const proximo = await buscarTreinoAtivoDoParticipante(participanteId);
      setTreino(proximo);
      setTreinoError(null);
    } catch (error) {
      setTreinoError(error instanceof Error ? error.message : 'Erro ao carregar o próximo treino');
    }
  }, []);

  const handleTreinoFinish = (registro: RegistroExecucao, sessaoIdFinalizada: number | null) => {
    setSessaoId(sessaoIdFinalizada);

    const totalSeries = treino?.itens.reduce((soma, item) => soma + item.series, 0) ?? 0;
    const concluidas = Object.values(registro.itens).filter((s) => s === 'concluida').length;
    const percentual = totalSeries === 0 ? 0 : (concluidas / totalSeries) * 100;

    // Feedback OMNI/PSE só para treino válido (≥50%). Abaixo disso, finaliza e volta à intro.
    if (percentual < 50) {
      setScreenIndex('intro');
      setAbaAtiva('inicio');
      return;
    }

    setTreinouHoje(true);
    // Atualiza meta semanal na hora (sem esperar novo GET /inicio).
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

      // Após sessão válida, busca o próximo treino da sequência (A→B→C→A…).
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

  const renderTreino = () => {
    if (!treino) {
      return renderPlaceholder(
        'Treino',
        treinoLoading
          ? 'Carregando treino...'
          : treinoError ?? 'Nenhum treino disponível no momento.',
      );
    }

    // Regras: máx. 3 treinos/semana e 1 treino/dia. Se chegou pela aba "Treino"
    // (sem passar pelo card da Início), barra aqui antes da instrução.
    if (semanaCompleta && screenIndex === 'intro') {
      return (
        <View style={styles.treinoConcluidoTela}>
          <View style={styles.treinoConcluidoCartao}>
            <View style={styles.treinoConcluidoIconeWrap}>
              <Feather name="check" size={36} color="#ffffff" />
            </View>
            <Text style={styles.treinoConcluidoTitulo}>Semana completa</Text>
            <Text style={styles.treinoConcluidoMensagem}>{MENSAGEM_LIMITE_TREINOS_SEMANA}</Text>
            <View style={styles.treinoConcluidoBadge}>
              <Feather name="calendar" size={14} color="#1f7a46" />
              <Text style={styles.treinoConcluidoBadgeTexto}>Volte na segunda</Text>
            </View>
          </View>
        </View>
      );
    }

    if (treinouHoje && screenIndex === 'intro') {
      return (
        <View style={styles.treinoConcluidoTela}>
          <View style={styles.treinoConcluidoCartao}>
            <View style={styles.treinoConcluidoIconeWrap}>
              <Feather name="check" size={36} color="#ffffff" />
            </View>
            <Text style={styles.treinoConcluidoTitulo}>Treino de hoje concluído</Text>
            <Text style={styles.treinoConcluidoMensagem}>{MENSAGEM_TREINO_CONCLUIDO_HOJE}</Text>
            <View style={styles.treinoConcluidoBadge}>
              <Feather name="sun" size={14} color="#1f7a46" />
              <Text style={styles.treinoConcluidoBadgeTexto}>Volte amanhã</Text>
            </View>
          </View>
        </View>
      );
    }

    return (
    <View style={styles.trainingArea}>
      <View style={styles.screensRow}>
        {screenIndex === 'feedback' ? (
          <TelaFeedback
            onBackPress={handleBackPress}
            onSubmit={handleFeedbackSubmit}
            isSubmitting={isSubmittingFeedback}
            errorMessage={feedbackError}
            nomeTreino={treino.nome}
            fase={treino.fase}
            nivel={treino.nivel}
            quantidadeExercicios={treino.itens.length}
            duracaoTotalSegundos={duracaoTotalTreinoSegundos}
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
            emoji={avatarGenero === 'MASCULINO' ? '🏋️' : avatarGenero === 'FEMININO' ? '🧘‍♀️' : '🤖'}
            materiais={materiaisTreino}
            nomeTreino={treino.nome}
            quantidadeExercicios={treino.itens.length}
            duracaoTotalSegundos={duracaoTotalTreinoSegundos}
            primaryLabel={treinoLoading ? 'Carregando...' : 'Iniciar treino'}
            primaryVariant="solid"
            onBackPress={handleBackPress}
            onPrimaryPress={() => setScreenIndex('execucao')}
          />
        )}
      </View>
    </View>
    );
  };

  const handleLogout = React.useCallback(() => {
    const participanteAtual = participante;
    void (async () => {
      if (participanteAtual) {
        await removerNotificacoesPush(participanteAtual.participanteId);
      }
      await encerrarSessao();
    })();
    setParticipante(null);
    setAvatarGenero(null);
    setNomeAvatar('');
    setTreino(null);
    setTreinoError(null);
    setSessaoId(null);
    setTreinouHoje(false);
    setSemanaCompleta(false);
    setTreinosNaSemana(0);
    setMetaSemana(3);
    setAbaAtiva('treino');
    setScreenIndex('intro');
    setLoginError(null);
    setEtapa('login');
  }, [participante]);

  const limparEstadoLocal = React.useCallback(() => {
    definirTokenSessao(null);
    setParticipante(null);
    setAvatarGenero(null);
    setNomeAvatar('');
    setTreino(null);
    setTreinoError(null);
    setSessaoId(null);
    setTreinouHoje(false);
    setSemanaCompleta(false);
    setTreinosNaSemana(0);
    setMetaSemana(3);
    setAbaAtiva('treino');
    setScreenIndex('intro');
    setLoginError(null);
    setEtapa('login');
  }, []);

  React.useEffect(() => {
    aoExpirar(() => {
      limparEstadoLocal();
    });
    return () => aoExpirar(null);
  }, [limparEstadoLocal]);

  const renderPlaceholder = (titulo: string, descricao: string) => (
    <View style={styles.placeholder}>
      <Text style={styles.placeholderTitle}>{titulo}</Text>
      <Text style={styles.placeholderText}>{descricao}</Text>
    </View>
  );

  if (etapa === 'login') {
    return (
      <SafeAreaView style={[styles.appShell, !molduraWeb && styles.appShellNativo]}>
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
              onForgotPasswordPress={() => setEtapa('redefinirSenha')}
              onSubmit={async (cpf, senha) => {
                try {
                  setIsLoggingIn(true);
                  const participanteLogado = await login(cpf, senha);
                  setLoginError(null);
                  setParticipante(participanteLogado);

                  // Lembrete padrão, lembrete repetido e lembrete semanal (push fora do app).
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

                  setTreinoLoading(true);
                  setTreinoError(null);
                  try {
                    const treinoDoParticipante = await buscarTreinoAtivoDoParticipante(
                      participanteLogado.participanteId,
                    );
                    setTreino(treinoDoParticipante);
                  } catch (error) {
                    setTreinoError(
                      error instanceof Error ? error.message : 'Erro ao carregar o treino',
                    );
                  } finally {
                    setTreinoLoading(false);
                  }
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
      <SafeAreaView style={[styles.appShell, !molduraWeb && styles.appShellNativo]}>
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
              onBackPress={() => setEtapa('login')}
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
                  setEtapa('login');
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
    return (
      <SafeAreaView style={[styles.appShell, !molduraWeb && styles.appShellNativo]}>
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
              onBackPress={() => setEtapa(participante ? 'app' : 'login')}
              onContinue={async (genero, nome) => {
                if (participante) {
                  try {
                    setIsSavingAvatar(true);
                    await salvarAvatar(participante.participanteId, genero, nome);
                    setAvatarGenero(genero);
                    setNomeAvatar(nome);
                    setAvatarError(null);
                    setEtapa('app');
                    void recarregarTreinoAtivo(participante.participanteId);
                  } catch (error) {
                    setAvatarError(
                      error instanceof Error
                        ? error.message
                        : 'Não foi possível salvar o avatar.',
                    );
                  } finally {
                    setIsSavingAvatar(false);
                  }
                } else {
                  setAvatarGenero(genero);
                  setNomeAvatar(nome);
                  setAvatarError(null);
                  setEtapa('app');
                }
              }}
            />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const escondeBottomBar = abaAtiva === 'treino' && screenIndex !== 'intro';

  return (
    <SafeAreaView style={[styles.appShell, !molduraWeb && styles.appShellNativo]}>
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
                  visivel={abaAtiva === 'inicio'}
                  onTreinouHojeChange={setTreinouHoje}
                  onSemanaChange={({ completa, realizados, meta }) => {
                    setSemanaCompleta(completa);
                    setTreinosNaSemana(realizados);
                    setMetaSemana(meta);
                  }}
                  onRefazerRespondido={() => {
                    if (participante) {
                      void recarregarTreinoAtivo(participante.participanteId);
                    }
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
                  onAlterarAvatar={() => setEtapa('escolhaAvatar')}
                  onLogout={handleLogout}
                  visivel={abaAtiva === 'perfil'}
                />
              </View>
            )}
          </View>

          {!escondeBottomBar && (
            <View style={styles.tabBar}>
              {itensAba.map((item) => {
                const ativo = item.key === abaAtiva;
                return (
                  <TouchableOpacity
                    key={item.key}
                    style={styles.tabButton}
                    onPress={() => setAbaAtiva(item.key)}
                    activeOpacity={0.85}
                  >
                    <Text style={[styles.tabIcon, ativo && styles.tabIconActive]}>
                      {item.icon}
                    </Text>
                    <Text style={[styles.tabLabel, ativo && styles.tabLabelActive]}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          <ModalPremiosTreino resultado={premiosDoTreino} onFechar={() => setPremiosDoTreino(null)} />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  appShell: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  appShellNativo: {
    backgroundColor: '#ffffff',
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
    backgroundColor: '#ffffff',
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
    backgroundColor: '#ffffff',
    paddingHorizontal: 24,
  },
  placeholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },
  placeholderTitle: {
    fontSize: 28,
    lineHeight: 33,
    color: '#20293a',
    fontWeight: '800',
    marginBottom: 8,
  },
  placeholderText: {
    fontSize: 18,
    lineHeight: 25,
    color: '#5a647b',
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
    borderRadius: 20,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#c9ecd7',
    paddingHorizontal: 22,
    paddingTop: 28,
    paddingBottom: 26,
    alignItems: 'center',
    shadowColor: '#1f7a46',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  treinoConcluidoIconeWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#11a84f',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  treinoConcluidoTitulo: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
    color: '#1d2433',
    textAlign: 'center',
    marginBottom: 12,
  },
  treinoConcluidoMensagem: {
    fontSize: 15,
    lineHeight: 22,
    color: '#4a5568',
    textAlign: 'center',
    marginBottom: 18,
  },
  treinoConcluidoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#eafaf0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#bdeccf',
  },
  treinoConcluidoBadgeTexto: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1f7a46',
  },
  tabBar: {
    borderTopWidth: 1,
    borderColor: '#e7ebf4',
    backgroundColor: '#ffffff',
    paddingTop: 8,
    paddingBottom: 12,
    paddingHorizontal: 6,
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  tabButton: {
    alignItems: 'center',
    minWidth: 62,
  },
  tabIcon: {
    fontSize: 22,
    color: '#7d869c',
    marginBottom: 4,
  },
  tabIconActive: {
    color: '#3b5cff',
  },
  tabLabel: {
    fontSize: 16,
    color: '#707a90',
    fontWeight: '600',
  },
  tabLabelActive: {
    color: '#3b5cff',
    fontWeight: '700',
  },
});
