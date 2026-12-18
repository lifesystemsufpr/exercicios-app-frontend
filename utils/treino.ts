import type { SetStatus, TreinoDetalhadoDTO } from '../types/treino';

export const PERCENTUAL_MINIMO_SESSAO_VALIDA = 50;

export function totalDeSeries(treino: TreinoDetalhadoDTO | null): number {
  if (!treino) {
    return 0;
  }
  return treino.itens.reduce((soma, item) => soma + item.series, 0);
}

export function calcularPercentualConcluido(
  itens: Record<string, SetStatus>,
  treino: TreinoDetalhadoDTO | null,
): number {
  const total = totalDeSeries(treino);
  if (total === 0) {
    return 0;
  }
  const concluidas = Object.values(itens).filter((status) => status === 'concluida').length;
  return Math.round((concluidas / total) * 1000) / 10;
}

export function calcularDuracaoTreinoSegundos(treino: TreinoDetalhadoDTO | null): number {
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

export function formatarDuracaoEstimada(segundos: number): string {
  if (!Number.isFinite(segundos) || segundos <= 0) {
    return '~';
  }
  const minutos = Math.round(segundos / 60);
  if (minutos < 60) {
    return `~${minutos} min`;
  }
  const horas = Math.floor(minutos / 60);
  const restoMin = minutos % 60;
  return restoMin === 0 ? `~${horas}h` : `~${horas}h${restoMin}min`;
}

export function formatarSegundosCronometro(segundos: number): string {
  const seguro = Math.max(0, Math.floor(segundos));
  if (seguro < 60) {
    return `${seguro}s`;
  }
  const min = Math.floor(seguro / 60);
  const seg = seguro % 60;
  return `${min}:${String(seg).padStart(2, '0')}`;
}

