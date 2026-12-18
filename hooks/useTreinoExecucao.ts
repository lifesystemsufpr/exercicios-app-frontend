import { useCallback, useEffect, useRef, useState } from 'react';

import { useBipeContagem } from './useBipeContagem';
import { useCountdown } from './useCountdown';
import { finalizarSessao, iniciarSessao, registrarProgresso } from '../services/treinoService';
import {
  chaveSerie,
  type RegistroExecucao,
  type SetStatus,
  type StatusTreino,
  type TreinoDetalhadoDTO,
  type TreinoExercicioDTO,
} from '../types/treino';
import { calcularPercentualConcluido } from '../utils/treino';

export const DESCANSO_INICIAL_SEGUNDOS = 3;
const MAX_TENTATIVAS_PROGRESSO = 2;

type FinalizacaoPendente = {
  readonly statusFinal: 'CONCLUIDA' | 'INTERROMPIDA';
  readonly registroFinal: RegistroExecucao;
  readonly percentualConcluido: number;
};

export type UseTreinoExecucaoResult = {
  readonly status: StatusTreino;
  readonly faseVisivel: 'EXECUCAO' | 'DESCANSO';
  readonly exercicioIndex: number;
  readonly serieAtual: number;
  readonly exercicioAtual: TreinoExercicioDTO | null;
  readonly proximoExercicio: TreinoExercicioDTO | null;
  readonly remaining: number;
  readonly registro: RegistroExecucao;
  readonly sessaoId: number | null;
  readonly isConfirmModalOpen: boolean;
  readonly percentualConcluido: number;
  readonly descansoInicial: boolean;
  readonly iniciandoSessao: boolean;
  readonly finalizando: boolean;
  readonly erroFinalizar: string | null;
  readonly erroIniciar: string | null;
  readonly pausar: () => void;
  readonly retomar: () => void;
  readonly pedirFinalizar: () => void;
  readonly confirmarFinalizar: () => void;
  readonly continuarTreino: () => void;
  readonly tentarFinalizarNovamente: () => void;
};

async function registrarProgressoComRetry(
  sessaoId: number,
  exercicioId: number,
  serie: number,
): Promise<void> {
  for (let tentativa = 1; tentativa <= MAX_TENTATIVAS_PROGRESSO; tentativa += 1) {
    try {
      await registrarProgresso(sessaoId, exercicioId, serie);
      return;
    } catch {
      if (tentativa < MAX_TENTATIVAS_PROGRESSO) {
        await new Promise((resolve) => setTimeout(resolve, 600 * tentativa));
      }
    }
  }
}

export function useTreinoExecucao(
  treino: TreinoDetalhadoDTO,
  participanteId: number,
): UseTreinoExecucaoResult {
  const temItens = treino.itens.length > 0;

  const [status, setStatus] = useState<StatusTreino>('DESCANSO');
  const [descansoInicial, setDescansoInicial] = useState(true);
  const [exercicioIndex, setExercicioIndex] = useState(0);
  const [serieAtual, setSerieAtual] = useState(1);
  const [registro, setRegistro] = useState<RegistroExecucao>({
    itens: {},
    tempoRealizadoSegundos: 0,
  });
  const [sessaoId, setSessaoId] = useState<number | null>(null);
  const [iniciandoSessao, setIniciandoSessao] = useState(temItens);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [finalizando, setFinalizando] = useState(false);
  const [erroFinalizar, setErroFinalizar] = useState<string | null>(null);
  const [erroIniciar, setErroIniciar] = useState<string | null>(
    temItens ? null : 'Este treino ainda não possui exercícios cadastrados.',
  );

  const exercicioAtual = treino.itens[exercicioIndex] ?? null;
  const proximoExercicio = treino.itens[exercicioIndex + 1] ?? null;

  const statusRef = useRef(status);
  statusRef.current = status;
  const statusAnteriorRef = useRef<StatusTreino>('DESCANSO');
  const estavaPausadoAntesDoModalRef = useRef(false);
  const descansoInicialRef = useRef(descansoInicial);
  descansoInicialRef.current = descansoInicial;
  const sessaoIdRef = useRef<number | null>(null);
  const inicioRef = useRef<number | null>(null);
  const tempoPausadoMsRef = useRef(0);
  const inicioPausaRef = useRef<number | null>(null);
  const exercicioIndexRef = useRef(exercicioIndex);
  exercicioIndexRef.current = exercicioIndex;
  const serieAtualRef = useRef(serieAtual);
  serieAtualRef.current = serieAtual;
  const registroRef = useRef(registro);
  registroRef.current = registro;
  const finalizacaoPendenteRef = useRef<FinalizacaoPendente | null>(null);

  const iniciarContagemPausa = useCallback(() => {
    if (inicioRef.current !== null && inicioPausaRef.current === null) {
      inicioPausaRef.current = Date.now();
    }
  }, []);

  const encerrarContagemPausa = useCallback(() => {
    if (inicioPausaRef.current !== null) {
      tempoPausadoMsRef.current += Math.max(0, Date.now() - inicioPausaRef.current);
      inicioPausaRef.current = null;
    }
  }, []);

  const tempoDecorridoSegundos = useCallback((): number => {
    if (inicioRef.current === null) {
      return 0;
    }
    const pausaEmAndamento =
      inicioPausaRef.current !== null ? Math.max(0, Date.now() - inicioPausaRef.current) : 0;
    const ativoMs = Math.max(
      0,
      Date.now() - inicioRef.current - tempoPausadoMsRef.current - pausaEmAndamento,
    );
    return Math.round(ativoMs / 1000);
  }, []);

  const enviarFinalizacao = useCallback(async (pendente: FinalizacaoPendente): Promise<void> => {
    finalizacaoPendenteRef.current = pendente;
    const idSessaoAtual = sessaoIdRef.current;

    setRegistro(pendente.registroFinal);
    setFinalizando(true);
    setErroFinalizar(null);

    if (idSessaoAtual === null) {
      setFinalizando(false);
      setStatus(pendente.statusFinal);
      return;
    }

    try {
      await finalizarSessao(idSessaoAtual, {
        status: pendente.statusFinal,
        tempoRealizadoSegundos: pendente.registroFinal.tempoRealizadoSegundos,
        percentualConcluido: pendente.percentualConcluido,
      });
      setFinalizando(false);
      setStatus(pendente.statusFinal);
    } catch (error) {
      setFinalizando(false);
      setErroFinalizar(
        error instanceof Error
          ? error.message
          : 'Não foi possível salvar o encerramento do treino. Verifique sua internet.',
      );
    }
  }, []);

  const onCountdownCompleteRef = useRef<() => void>(() => {});
  const countdown = useCountdown(DESCANSO_INICIAL_SEGUNDOS, {
    onComplete: () => onCountdownCompleteRef.current(),
  });
  const countdownRef = useRef(countdown);
  countdownRef.current = countdown;

  const { tocarBipe } = useBipeContagem(
    countdown.remaining,
    (status === 'EXECUTANDO' || status === 'DESCANSO') &&
      !isConfirmModalOpen &&
      !descansoInicial &&
      !iniciandoSessao &&
      !finalizando,
  );
  const tocarBipeRef = useRef(tocarBipe);
  tocarBipeRef.current = tocarBipe;

  const completarDescanso = useCallback(() => {
    const primeiroItem = treino.itens[0];
    if (!primeiroItem) {
      return;
    }

    if (descansoInicialRef.current) {
      inicioRef.current = Date.now();
      tempoPausadoMsRef.current = 0;
      inicioPausaRef.current = null;
      tocarBipeRef.current();
      setDescansoInicial(false);
      setStatus('EXECUTANDO');
      countdownRef.current.reset(primeiroItem.duracaoEstimadaSegundos);
      countdownRef.current.start();
      return;
    }

    const itemAtual = treino.itens[exercicioIndexRef.current];
    if (!itemAtual) {
      return;
    }
    const ultimaSerie = serieAtualRef.current >= itemAtual.series;
    const proximoIndex = ultimaSerie ? exercicioIndexRef.current + 1 : exercicioIndexRef.current;
    const proximaSerie = ultimaSerie ? 1 : serieAtualRef.current + 1;
    const proximoItem = treino.itens[proximoIndex];
    if (!proximoItem) {
      return;
    }

    setExercicioIndex(proximoIndex);
    setSerieAtual(proximaSerie);
    setStatus('EXECUTANDO');
    countdownRef.current.reset(proximoItem.duracaoEstimadaSegundos);
    countdownRef.current.start();
  }, [treino.itens]);

  const completarSerieAtual = useCallback(() => {
    const itemAtual = treino.itens[exercicioIndexRef.current];
    if (!itemAtual) {
      return;
    }

    const chave = chaveSerie(itemAtual.exercicioId, serieAtualRef.current);
    const proximosItens: Record<string, SetStatus> = {
      ...registroRef.current.itens,
      [chave]: 'concluida',
    };

    const idSessao = sessaoIdRef.current;
    if (idSessao !== null) {
      void registrarProgressoComRetry(idSessao, itemAtual.exercicioId, serieAtualRef.current);
    }

    const ultimaSerieDoExercicio = serieAtualRef.current >= itemAtual.series;
    const ultimoExercicio = exercicioIndexRef.current >= treino.itens.length - 1;

    if (ultimaSerieDoExercicio && ultimoExercicio) {
      countdownRef.current.pause();
      const registroFinal: RegistroExecucao = {
        itens: proximosItens,
        tempoRealizadoSegundos: tempoDecorridoSegundos(),
      };
      void enviarFinalizacao({
        statusFinal: 'CONCLUIDA',
        registroFinal,
        percentualConcluido: calcularPercentualConcluido(proximosItens, treino),
      });
      return;
    }

    const descansoSegundos = ultimaSerieDoExercicio
      ? itemAtual.descansoTransicaoSegundos
      : itemAtual.descansoSegundos;

    setRegistro((prev) => ({ ...prev, itens: proximosItens }));
    setStatus('DESCANSO');
    countdownRef.current.reset(descansoSegundos);
    countdownRef.current.start();
  }, [enviarFinalizacao, tempoDecorridoSegundos, treino]);

  onCountdownCompleteRef.current = () => {
    if (statusRef.current === 'EXECUTANDO') {
      completarSerieAtual();
    } else if (statusRef.current === 'DESCANSO') {
      completarDescanso();
    }
  };

  useEffect(() => {
    if (!temItens) {
      return;
    }

    let ativo = true;
    const controller = new AbortController();
    setIniciandoSessao(true);

    iniciarSessao(treino.id, participanteId, controller.signal)
      .then(({ sessaoId: novoSessaoId }) => {
        if (!ativo) {
          return;
        }
        sessaoIdRef.current = novoSessaoId;
        setSessaoId(novoSessaoId);
        setIniciandoSessao(false);
        countdownRef.current.start();
      })
      .catch((error: unknown) => {
        if (!ativo) {
          return;
        }
        setIniciandoSessao(false);
        setErroIniciar(
          error instanceof Error ? error.message : 'Não foi possível iniciar o treino.',
        );
      });

    return () => {
      ativo = false;
      controller.abort();
      countdownRef.current.pause();
    };
  }, [participanteId, temItens, treino.id]);

  const pausar = useCallback(() => {
    if (
      statusRef.current === 'PAUSADO' ||
      statusRef.current === 'CONCLUIDA' ||
      statusRef.current === 'INTERROMPIDA'
    ) {
      return;
    }
    statusAnteriorRef.current = statusRef.current;
    iniciarContagemPausa();
    countdownRef.current.pause();
    setStatus('PAUSADO');
  }, [iniciarContagemPausa]);

  const retomar = useCallback(() => {
    if (statusRef.current !== 'PAUSADO') {
      return;
    }
    encerrarContagemPausa();
    countdownRef.current.resume();
    setStatus(statusAnteriorRef.current);
  }, [encerrarContagemPausa]);

  const pedirFinalizar = useCallback(() => {
    if (statusRef.current === 'CONCLUIDA' || statusRef.current === 'INTERROMPIDA') {
      return;
    }
    estavaPausadoAntesDoModalRef.current = statusRef.current === 'PAUSADO';
    if (!estavaPausadoAntesDoModalRef.current) {
      statusAnteriorRef.current = statusRef.current;
      iniciarContagemPausa();
      countdownRef.current.pause();
    }
    setIsConfirmModalOpen(true);
  }, [iniciarContagemPausa]);

  const continuarTreino = useCallback(() => {
    setIsConfirmModalOpen(false);
    if (estavaPausadoAntesDoModalRef.current) {
      return;
    }
    encerrarContagemPausa();
    countdownRef.current.resume();
    setStatus(statusAnteriorRef.current);
  }, [encerrarContagemPausa]);

  const confirmarFinalizar = useCallback(() => {
    setIsConfirmModalOpen(false);
    countdownRef.current.pause();
    const registroFinal: RegistroExecucao = {
      ...registroRef.current,
      tempoRealizadoSegundos: tempoDecorridoSegundos(),
    };
    void enviarFinalizacao({
      statusFinal: 'INTERROMPIDA',
      registroFinal,
      percentualConcluido: calcularPercentualConcluido(registroFinal.itens, treino),
    });
  }, [enviarFinalizacao, tempoDecorridoSegundos, treino]);

  const tentarFinalizarNovamente = useCallback(() => {
    const pendente = finalizacaoPendenteRef.current;
    if (pendente) {
      void enviarFinalizacao(pendente);
    }
  }, [enviarFinalizacao]);

  const faseVisivel: 'EXECUCAO' | 'DESCANSO' =
    status === 'DESCANSO' || (status === 'PAUSADO' && statusAnteriorRef.current === 'DESCANSO')
      ? 'DESCANSO'
      : 'EXECUCAO';

  return {
    status,
    faseVisivel,
    exercicioIndex,
    serieAtual,
    exercicioAtual,
    proximoExercicio,
    remaining: countdown.remaining,
    registro,
    sessaoId,
    isConfirmModalOpen,
    percentualConcluido: calcularPercentualConcluido(registro.itens, treino),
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
  };
}
