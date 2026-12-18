import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import {
  ActivityIndicator,
  AppState,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import AppModal from '../componentes/AppModal';
import {
  buscarEngajamento,
  buscarInicioParticipante,
  responderPerguntaRefazer,
} from '../services/treinoService';
import { ALVO_TOQUE_MINIMO, CORES, RAIOS } from '../theme/tokens';
import type { NivelEngajamentoDTO } from '../types/engajamento';
import type { InicioParticipanteDTO } from '../types/inicio';
import type { GeneroAvatar } from '../types/perfil';
import type { FaseTreino } from '../types/treino';
import { escolherMensagemRotativa } from '../utils/mensagens';
import { formatarDuracaoEstimada } from '../utils/treino';
import AvatarImagem from './AvatarImagem';
import BannerBoasVindas from './inicio/BannerBoasVindas';
import CalendarioMensal from './inicio/CalendarioMensal';

const MENSAGENS_ENTRADA_NAO_TREINOU = [
  'Que bom te ver aqui! Fazer exercícios regularmente é ter compromisso com a sua saúde. Vamos começar o treino de hoje?',
  'Bem-vindo de volta! Ao fazer seus exercícios hoje, você terá mais força e disposição para fazer o que gosta. Vamos começar?',
  'Você sabia que fazer exercícios te deixa mais disposto e independente por mais tempo? Então vamos começar?',
  'Praticar exercícios regularmente melhora o equilíbrio e previne quedas. Vamos começar o treino de hoje?',
];

const MENSAGENS_ENTRADA_JA_TREINOU = [
  'Você já realizou os exercícios do dia! Parabéns pela sua dedicação!',
  'Você completou a sessão de exercícios do dia. Excelente trabalho! Continue assim!',
  'Parabéns pelo treino de hoje! Você está ficando mais forte a cada dia!',
  'A cada treino, você fica melhor! Parabéns pela dedicação!',
];

const MENSAGENS_ENTRADA_SEMANA_COMPLETA = [
  'Você realizou as sessões de exercícios da semana! Parabéns pela sua dedicação e cuidado com a saúde! Seu próximo treino estará disponível na segunda-feira! Te espero aqui! Até mais',
  'Você está muito comprometido/comprometida com a sua saúde, já realizou todos os treinos da semana! Continue assim! Te vejo na segunda-feira para nosso próximo treino!',
  'Todas as sessões de treino da semana foram concluídas com sucesso! Você está cada dia melhor! Nos encontramos na segunda-feira, para nosso próximo treino!',
  'Parabéns pelos treinos dessa semana! Acompanhe sua evolução na aba de progresso e ranking! Te vejo no nosso próximo treino, até lá!',
];

export const MENSAGEM_TREINO_CONCLUIDO_HOJE =
  'Você já completou o treino de hoje! Parabéns pela sua dedicação e cuidado com a saúde. Descanse bem, te espero amanhã para o próximo treino!';

export const MENSAGEM_LIMITE_TREINOS_SEMANA =
  'Você já realizou os 3 treinos desta semana! Parabéns pela dedicação. Seu próximo treino estará disponível na segunda-feira.';

function escolherMensagemEntrada(treinouHoje: boolean, semanaCompleta: boolean): string {
  if (semanaCompleta) {
    return escolherMensagemRotativa('entrada-semana-completa', MENSAGENS_ENTRADA_SEMANA_COMPLETA);
  }
  if (treinouHoje) {
    return escolherMensagemRotativa('entrada-ja-treinou', MENSAGENS_ENTRADA_JA_TREINOU);
  }
  return escolherMensagemRotativa('entrada-nao-treinou', MENSAGENS_ENTRADA_NAO_TREINOU);
}

function tituloTreino(nome: string): string {
  return (nome.trim() || 'Treino').toUpperCase();
}

export interface ProximoTreinoResumo {
  nome: string;
  fase?: FaseTreino;
  nivel?: number;
  quantidadeExercicios: number;
  duracaoTotalSegundos: number;
}

type TelaInicioProps = {
  readonly participanteId: number;
  readonly nome: string;
  readonly avatarGenero: GeneroAvatar | null;
  readonly proximoTreino: ProximoTreinoResumo | null;
  readonly proximoTreinoCarregando: boolean;
  readonly onIniciarTreino: () => void;
  readonly onAbrirPerfil: () => void;
  readonly onAbrirRanking?: () => void;
  readonly onPullRefresh?: () => void;
  readonly visivel?: boolean;
  readonly onTreinouHojeChange?: (treinouHoje: boolean) => void;
  readonly onSemanaChange?: (info: { completa: boolean; realizados: number; meta: number }) => void;
  readonly onRefazerRespondido?: (desejaRefazer: boolean) => void;
};

export default function TelaInicio({
  participanteId,
  nome,
  avatarGenero,
  proximoTreino,
  proximoTreinoCarregando,
  onIniciarTreino,
  onAbrirPerfil,
  onAbrirRanking,
  onPullRefresh,
  visivel = true,
  onTreinouHojeChange,
  onSemanaChange,
  onRefazerRespondido,
}: TelaInicioProps): React.ReactElement {
  const [hoje, setHoje] = React.useState<Date>(() => new Date());
  const [mesExibido, setMesExibido] = React.useState(() => {
    const agora = new Date();
    return { mes: agora.getMonth() + 1, ano: agora.getFullYear() };
  });
  const [dados, setDados] = React.useState<InicioParticipanteDTO | null>(null);
  const [progresso, setProgresso] = React.useState<
    (NivelEngajamentoDTO & { faseLabel: string }) | null
  >(null);
  const [loading, setLoading] = React.useState(true);
  const [mesCarregando, setMesCarregando] = React.useState(false);
  const [erroMes, setErroMes] = React.useState<string | null>(null);
  const [erro, setErro] = React.useState<string | null>(null);
  const [refreshing, setRefreshing] = React.useState(false);
  const [perguntaRefazerVisivel, setPerguntaRefazerVisivel] = React.useState(false);
  const [respondendoPerguntaRefazer, setRespondendoPerguntaRefazer] = React.useState(false);
  const [diaSelecionado, setDiaSelecionado] = React.useState<number | null>(null);

  const mesExibidoRef = React.useRef(mesExibido);
  mesExibidoRef.current = mesExibido;

  const onSemanaChangeRef = React.useRef(onSemanaChange);
  onSemanaChangeRef.current = onSemanaChange;

  const onTreinouHojeChangeRef = React.useRef(onTreinouHojeChange);
  onTreinouHojeChangeRef.current = onTreinouHojeChange;

  const carregarTudo = React.useCallback(
    async (mes: number, ano: number, opcoes?: { forcarAtualizacao?: boolean }) => {
      try {
        setErro(null);
        const [inicio, engajamento] = await Promise.all([
          buscarInicioParticipante(participanteId, mes, ano),
          buscarEngajamento(participanteId, {
            forcarAtualizacao: opcoes?.forcarAtualizacao,
          }),
        ]);
        setDados(inicio);
        setProgresso({ ...engajamento.nivel, faseLabel: engajamento.faseLabel });
        onSemanaChangeRef.current?.({
          completa: inicio.semanaCompleta,
          realizados: engajamento.semana.treinosRealizados,
          meta: engajamento.semana.meta,
        });
      } catch (error) {
        setErro(error instanceof Error ? error.message : 'Erro ao carregar o início');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [participanteId],
  );

  const carregarMes = React.useCallback(
    async (mes: number, ano: number, mesAnterior: { mes: number; ano: number }) => {
      try {
        setErroMes(null);
        setMesCarregando(true);
        const inicio = await buscarInicioParticipante(participanteId, mes, ano);
        setDados(inicio);
      } catch {
        setMesExibido(mesAnterior);
        setErroMes('Não foi possível carregar este mês. Tente novamente.');
      } finally {
        setMesCarregando(false);
      }
    },
    [participanteId],
  );

  React.useEffect(() => {
    void carregarTudo(mesExibidoRef.current.mes, mesExibidoRef.current.ano);
  }, [carregarTudo]);

  const primeiraExecucao = React.useRef(true);
  React.useEffect(() => {
    if (primeiraExecucao.current) {
      primeiraExecucao.current = false;
      return;
    }
    if (visivel) {
      setHoje(new Date());
      void carregarTudo(mesExibidoRef.current.mes, mesExibidoRef.current.ano);
    }
  }, [carregarTudo, visivel]);

  React.useEffect(() => {
    const assinatura = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') {
        setHoje(new Date());
      }
    });
    return () => assinatura.remove();
  }, []);

  const treinouHojeDados = dados?.treinouHoje;
  React.useEffect(() => {
    if (typeof treinouHojeDados === 'boolean') {
      onTreinouHojeChangeRef.current?.(treinouHojeDados);
    }
  }, [treinouHojeDados]);

  const onRefresh = (): void => {
    setRefreshing(true);
    setHoje(new Date());
    onPullRefresh?.();
    void carregarTudo(mesExibido.mes, mesExibido.ano, { forcarAtualizacao: true });
  };

  const tentarNovamente = (): void => {
    setLoading(true);
    setErro(null);
    void carregarTudo(mesExibido.mes, mesExibido.ano, { forcarAtualizacao: true });
  };

  const irParaMesAnterior = (): void => {
    const mesAtual = mesExibido;
    const novoMes =
      mesAtual.mes === 1
        ? { mes: 12, ano: mesAtual.ano - 1 }
        : { mes: mesAtual.mes - 1, ano: mesAtual.ano };
    setMesExibido(novoMes);
    setDiaSelecionado(null);
    void carregarMes(novoMes.mes, novoMes.ano, mesAtual);
  };

  const irParaProximoMes = (): void => {
    const mesAtual = mesExibido;
    const novoMes =
      mesAtual.mes === 12
        ? { mes: 1, ano: mesAtual.ano + 1 }
        : { mes: mesAtual.mes + 1, ano: mesAtual.ano };
    setMesExibido(novoMes);
    setDiaSelecionado(null);
    void carregarMes(novoMes.mes, novoMes.ano, mesAtual);
  };

  const alternarDiaSelecionado = (dia: number): void => {
    setDiaSelecionado((atual) => (atual === dia ? null : dia));
  };

  const treinoDoDiaSelecionado =
    diaSelecionado !== null ? dados?.treinosPorDia[diaSelecionado] ?? null : null;
  const jaTreinouHoje = dados?.treinouHoje ?? false;
  const semanaCompleta = dados?.semanaCompleta ?? false;
  const primeiroNome = nome.trim().split(' ')[0] || 'Participante';

  const mensagemEntrada = React.useMemo(
    () => escolherMensagemEntrada(dados?.treinouHoje ?? false, dados?.semanaCompleta ?? false),
    [dados?.treinouHoje, dados?.semanaCompleta],
  );

  const perguntaRefazer = dados?.perguntaRefazer ?? null;
  const perguntaRefazerSessaoId = perguntaRefazer?.sessaoId ?? null;

  React.useEffect(() => {
    setPerguntaRefazerVisivel(perguntaRefazerSessaoId !== null);
  }, [perguntaRefazerSessaoId]);

  const responderRefazer = React.useCallback(
    async (desejaRefazer: boolean) => {
      if (!perguntaRefazer || respondendoPerguntaRefazer) {
        return;
      }
      setRespondendoPerguntaRefazer(true);
      try {
        await responderPerguntaRefazer(perguntaRefazer.sessaoId, desejaRefazer);
      } catch {
        // Falha ao registrar a resposta não deve travar a navegação do participante.
      } finally {
        setRespondendoPerguntaRefazer(false);
        setPerguntaRefazerVisivel(false);
      }
      onRefazerRespondido?.(desejaRefazer);
      if (desejaRefazer && !jaTreinouHoje && !semanaCompleta) {
        onIniciarTreino();
      }
    },
    [
      perguntaRefazer,
      respondendoPerguntaRefazer,
      onIniciarTreino,
      onRefazerRespondido,
      jaTreinouHoje,
      semanaCompleta,
    ],
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={CORES.primaria} />
        <Text style={styles.loadingText}>Carregando início...</Text>
      </View>
    );
  }

  if (erro || !dados) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorTitle}>Não foi possível abrir o início</Text>
        <Text style={styles.errorDescription}>
          {erro ?? 'Verifique sua conexão e tente novamente.'}
        </Text>
        <Pressable
          style={({ pressed }) => [styles.retryButton, pressed && styles.pressionado]}
          onPress={tentarNovamente}
          accessibilityRole="button"
        >
          <Text style={styles.retryButtonText}>Tentar novamente</Text>
        </Pressable>
      </View>
    );
  }

  const progressoPercentual = progresso
    ? Math.min(100, Math.max(0, progresso.progressoPercentual))
    : 0;

  return (
    <View style={styles.raiz}>
      <ScrollView
        style={styles.page}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.header}>
          <Text style={styles.saudacao} accessibilityRole="header">
            Olá, {primeiroNome}
          </Text>
          <Pressable
            style={({ pressed }) => [styles.avatarBotao, pressed && styles.pressionado]}
            onPress={onAbrirPerfil}
            accessibilityRole="button"
            accessibilityLabel="Abrir perfil"
          >
            <AvatarImagem genero={avatarGenero} modo="rosto" tamanho={48} />
          </Pressable>
        </View>

        <CalendarioMensal
          mes={mesExibido.mes}
          ano={mesExibido.ano}
          hoje={hoje}
          diasComTreino={dados.diasComTreino}
          diaSelecionado={diaSelecionado}
          carregando={mesCarregando}
          erroMes={erroMes}
          onMesAnterior={irParaMesAnterior}
          onProximoMes={irParaProximoMes}
          onSelecionarDia={alternarDiaSelecionado}
        />

        {treinoDoDiaSelecionado ? (
          <View style={styles.treinoCard}>
            <View style={styles.treinoCardRow}>
              <View style={styles.treinoIconeBadge}>
                <MaterialCommunityIcons name="dumbbell" size={20} color={CORES.primaria} />
              </View>
              <View style={styles.treinoInfo}>
                <Text style={styles.treinoTitulo}>Treino realizado</Text>
                <Text style={styles.treinoSubtitulo}>
                  {tituloTreino(treinoDoDiaSelecionado.nome)}
                </Text>
                <Text style={styles.treinoDetalhe}>
                  {treinoDoDiaSelecionado.quantidadeExercicios}{' '}
                  {treinoDoDiaSelecionado.quantidadeExercicios === 1 ? 'exercício' : 'exercícios'} ·
                  Duração: {treinoDoDiaSelecionado.duracaoMinutos} min
                </Text>
              </View>
            </View>
          </View>
        ) : null}

        <View style={styles.treinoCard}>
          <View style={styles.treinoCardRow}>
            <View style={styles.treinoIconeBadge}>
              <MaterialCommunityIcons name="dumbbell" size={20} color={CORES.primaria} />
            </View>
            <View style={styles.treinoInfo}>
              <Text style={styles.treinoTitulo}>Próximo Treino</Text>
              {proximoTreinoCarregando ? (
                <Text style={styles.treinoSubtitulo}>Carregando...</Text>
              ) : proximoTreino ? (
                <>
                  <Text style={styles.treinoSubtitulo}>{tituloTreino(proximoTreino.nome)}</Text>
                  <Text style={styles.treinoDetalhe}>
                    {proximoTreino.quantidadeExercicios}{' '}
                    {proximoTreino.quantidadeExercicios === 1 ? 'exercício' : 'exercícios'} ·{' '}
                    {formatarDuracaoEstimada(proximoTreino.duracaoTotalSegundos)}
                  </Text>
                </>
              ) : (
                <Text style={styles.treinoSubtitulo}>Nenhum treino disponível no momento.</Text>
              )}
            </View>
          </View>

          {!proximoTreinoCarregando && proximoTreino && semanaCompleta ? (
            <Text style={styles.treinoConcluidoMensagem}>{MENSAGEM_LIMITE_TREINOS_SEMANA}</Text>
          ) : null}

          {!proximoTreinoCarregando && proximoTreino && !semanaCompleta && jaTreinouHoje ? (
            <Text style={styles.treinoConcluidoMensagem}>{MENSAGEM_TREINO_CONCLUIDO_HOJE}</Text>
          ) : null}

          {!proximoTreinoCarregando && proximoTreino && !semanaCompleta && !jaTreinouHoje ? (
            <Pressable
              style={({ pressed }) => [styles.iniciarBotao, pressed && styles.pressionado]}
              onPress={onIniciarTreino}
              accessibilityRole="button"
              accessibilityLabel="Iniciar treino"
            >
              <Text style={styles.iniciarBotaoTexto}>Iniciar Treino</Text>
            </Pressable>
          ) : null}
        </View>

        <Pressable
          style={({ pressed }) => [styles.progressoCard, pressed && styles.progressoCardPressionado]}
          onPress={onAbrirRanking}
          disabled={!onAbrirRanking}
          accessibilityRole={onAbrirRanking ? 'button' : undefined}
          accessibilityLabel={
            progresso
              ? `Seu progresso: ${progresso.faseLabel}, nível ${progresso.nivelAtual}, ${progressoPercentual}% concluído. Toque para abrir ranking e progresso.`
              : 'Seu progresso. Toque para abrir ranking e progresso.'
          }
        >
          <View style={styles.progressoIconeBadge}>
            <Feather name="trending-up" size={20} color={CORES.sucesso} />
          </View>
          <View style={styles.progressoInfo}>
            <View style={styles.progressoCabecalho}>
              <Text style={styles.progressoTitulo}>Seu Progresso</Text>
              {onAbrirRanking ? (
                <MaterialCommunityIcons
                  name="chevron-right"
                  size={22}
                  color={CORES.textoSecundario}
                />
              ) : null}
            </View>
            <Text style={styles.progressoNivel}>
              {progresso ? `${progresso.faseLabel} · Nível ${progresso.nivelAtual}` : 'Nível —'}
            </Text>
            <View
              style={styles.progressoBarraFundo}
              accessibilityRole="progressbar"
              accessibilityValue={{ min: 0, max: 100, now: progressoPercentual }}
            >
              <View
                style={[styles.progressoBarraPreenchida, { width: `${progressoPercentual}%` }]}
              />
            </View>
            <Text style={styles.progressoTexto}>
              {progresso?.programaConcluido
                ? 'Você concluiu todos os níveis'
                : progresso
                  ? `${progressoPercentual}% concluído neste nível (${progresso.sessoesRealizadas}/${progresso.sessoesNecessarias} treinos)`
                  : '0% concluído neste nível'}
            </Text>
          </View>
        </Pressable>

        <AppModal
          visivel={perguntaRefazerVisivel && perguntaRefazer !== null}
          onFechar={() => {
            if (!respondendoPerguntaRefazer) {
              void responderRefazer(false);
            }
          }}
        >
          <Text style={styles.perguntaTitulo}>Bom te ver de novo!</Text>
          <Text style={styles.perguntaTexto}>{perguntaRefazer?.mensagem}</Text>
          <View style={styles.perguntaBotoes}>
            <Pressable
              style={({ pressed }) => [
                styles.perguntaBotaoNao,
                respondendoPerguntaRefazer && styles.desabilitado,
                pressed && styles.pressionado,
              ]}
              onPress={() => void responderRefazer(false)}
              disabled={respondendoPerguntaRefazer}
              accessibilityRole="button"
              accessibilityLabel="Não, agora não"
            >
              <Text style={styles.perguntaBotaoNaoTexto}>Agora não</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                styles.perguntaBotaoSim,
                respondendoPerguntaRefazer && styles.desabilitado,
                pressed && styles.pressionado,
              ]}
              onPress={() => void responderRefazer(true)}
              disabled={respondendoPerguntaRefazer}
              accessibilityRole="button"
              accessibilityLabel="Sim, refazer treino"
            >
              <Text style={styles.perguntaBotaoSimTexto}>
                {respondendoPerguntaRefazer ? 'Salvando...' : 'Sim, refazer'}
              </Text>
            </Pressable>
          </View>
        </AppModal>
      </ScrollView>

      <BannerBoasVindas mensagem={mensagemEntrada} prontoParaExibir={!loading && Boolean(dados)} />
    </View>
  );
}

const styles = StyleSheet.create({
  raiz: {
    flex: 1,
    backgroundColor: CORES.fundoPagina,
  },
  page: {
    flex: 1,
    backgroundColor: CORES.fundoPagina,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 28,
    gap: 16,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: CORES.fundoBranco,
  },
  loadingText: {
    marginTop: 10,
    color: CORES.textoSecundario,
    fontSize: 18,
  },
  errorTitle: {
    fontSize: 21,
    fontWeight: '700',
    color: CORES.textoPrincipal,
    marginBottom: 8,
    textAlign: 'center',
  },
  errorDescription: {
    textAlign: 'center',
    color: CORES.textoSecundario,
    fontSize: 17,
    lineHeight: 23,
  },
  retryButton: {
    marginTop: 20,
    minHeight: ALVO_TOQUE_MINIMO,
    justifyContent: 'center',
    paddingHorizontal: 24,
    borderRadius: 24,
    backgroundColor: CORES.primaria,
  },
  retryButtonText: {
    color: CORES.fundoBranco,
    fontSize: 17,
    fontWeight: '700',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  saudacao: {
    flex: 1,
    fontSize: 28,
    lineHeight: 36,
    fontWeight: '800',
    color: CORES.textoPrincipal,
    marginRight: 12,
  },
  avatarBotao: {
    borderRadius: 26,
    borderWidth: 2,
    borderColor: CORES.primaria,
  },
  treinoCard: {
    borderRadius: RAIOS.medio,
    borderWidth: 1,
    borderColor: CORES.borda,
    backgroundColor: CORES.fundoBranco,
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
  },
  treinoCardRow: {
    flexDirection: 'row',
    gap: 10,
  },
  treinoIconeBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: CORES.primariaClara,
    alignItems: 'center',
    justifyContent: 'center',
  },
  treinoInfo: {
    flex: 1,
  },
  treinoTitulo: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700',
    color: CORES.textoPrincipal,
  },
  treinoSubtitulo: {
    marginTop: 4,
    fontSize: 17,
    lineHeight: 23,
    color: CORES.textoSecundario,
  },
  treinoDetalhe: {
    marginTop: 4,
    fontSize: 17,
    lineHeight: 23,
    color: CORES.textoPrincipal,
  },
  iniciarBotao: {
    minHeight: 52,
    borderRadius: 26,
    backgroundColor: CORES.primaria,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  iniciarBotaoTexto: {
    color: CORES.fundoBranco,
    fontSize: 19,
    fontWeight: '700',
  },
  treinoConcluidoMensagem: {
    borderRadius: RAIOS.medio,
    backgroundColor: CORES.sucessoClaro,
    borderWidth: 1,
    borderColor: CORES.sucessoBorda,
    paddingVertical: 12,
    paddingHorizontal: 14,
    color: CORES.sucessoTexto,
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '600',
    textAlign: 'center',
  },
  progressoCard: {
    flexDirection: 'row',
    gap: 10,
    borderRadius: RAIOS.medio,
    borderWidth: 1,
    borderColor: CORES.borda,
    backgroundColor: CORES.fundoBranco,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  progressoCardPressionado: {
    backgroundColor: CORES.primariaClara,
  },
  progressoIconeBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: CORES.sucessoClaro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressoInfo: {
    flex: 1,
  },
  progressoCabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressoTitulo: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700',
    color: CORES.textoPrincipal,
  },
  progressoNivel: {
    marginTop: 4,
    fontSize: 17,
    lineHeight: 23,
    color: CORES.textoSecundario,
  },
  progressoBarraFundo: {
    marginTop: 8,
    height: 10,
    borderRadius: 5,
    backgroundColor: CORES.trilha,
    overflow: 'hidden',
  },
  progressoBarraPreenchida: {
    height: '100%',
    borderRadius: 5,
    backgroundColor: CORES.sucesso,
  },
  progressoTexto: {
    marginTop: 8,
    fontSize: 16,
    lineHeight: 22,
    color: CORES.textoSecundario,
  },
  perguntaTitulo: {
    fontSize: 21,
    fontWeight: '800',
    color: CORES.textoPrincipal,
    marginBottom: 8,
  },
  perguntaTexto: {
    fontSize: 16,
    lineHeight: 23,
    color: CORES.textoSecundario,
    marginBottom: 20,
  },
  perguntaBotoes: {
    flexDirection: 'row',
    gap: 10,
  },
  perguntaBotaoNao: {
    flex: 1,
    minHeight: ALVO_TOQUE_MINIMO,
    borderRadius: RAIOS.pequeno,
    borderWidth: 1.5,
    borderColor: CORES.bordaForte,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  perguntaBotaoNaoTexto: {
    fontSize: 16,
    fontWeight: '700',
    color: CORES.textoPrincipal,
  },
  perguntaBotaoSim: {
    flex: 1,
    minHeight: ALVO_TOQUE_MINIMO,
    borderRadius: RAIOS.pequeno,
    backgroundColor: CORES.primaria,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  perguntaBotaoSimTexto: {
    fontSize: 16,
    fontWeight: '700',
    color: CORES.fundoBranco,
  },
  pressionado: {
    opacity: 0.85,
  },
  desabilitado: {
    opacity: 0.6,
  },
});
