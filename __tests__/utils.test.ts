import type { SetStatus, TreinoDetalhadoDTO } from '../types/treino';
import { formatarMesAno } from '../utils/datas';
import { cpfValido, formatCpf, maskCpf } from '../utils/formatCpf';
import { dataNascimentoParaIso, formatDataNascimento } from '../utils/formatDataNascimento';
import { escolherMensagemRotativa } from '../utils/mensagens';
import {
  calcularDuracaoTreinoSegundos,
  calcularPercentualConcluido,
  formatarDuracaoEstimada,
  formatarSegundosCronometro,
  totalDeSeries,
} from '../utils/treino';

describe('formatCpf e cpfValido', () => {
  it('formata CPF progressivamente até 11 dígitos', () => {
    expect(formatCpf('123')).toBe('123');
    expect(formatCpf('123456')).toBe('123.456');
    expect(formatCpf('12345678909')).toBe('123.456.789-09');
    expect(formatCpf('123.456.789-0999')).toBe('123.456.789-09');
  });

  it('valida dígitos verificadores de CPF corretamente', () => {
    expect(cpfValido('52998224725')).toBe(true);
    expect(cpfValido('529.982.247-25')).toBe(true);
    expect(cpfValido('00000000000')).toBe(false);
    expect(cpfValido('11111111111')).toBe(false);
    expect(cpfValido('52998224724')).toBe(false);
    expect(cpfValido('12345')).toBe(false);
  });

  it('mascara CPF preservando apenas os 2 dígitos verificadores', () => {
    expect(maskCpf('52998224725')).toBe('•••.•••.•••-25');
  });
});

describe('formatDataNascimento e dataNascimentoParaIso', () => {
  it('formata data DD/MM/AAAA', () => {
    expect(formatDataNascimento('15081955')).toBe('15/08/1955');
  });

  it('converte datas válidas para ISO e rejeita datas impossíveis ou futuras', () => {
    expect(dataNascimentoParaIso('15/08/1955')).toBe('1955-08-15');
    expect(dataNascimentoParaIso('31/02/1980')).toBeNull();
    expect(dataNascimentoParaIso('01/01/2999')).toBeNull();
    expect(dataNascimentoParaIso('15/08')).toBeNull();
  });
});

describe('formatarMesAno', () => {
  it('evita deslocamento de fuso em datas YYYY-MM-DD', () => {
    expect(formatarMesAno('2026-01-01')).toBe('Janeiro 2026');
    expect(formatarMesAno('2025-12-01')).toBe('Dezembro 2025');
  });

  it('retorna fallback seguro para valores inválidos', () => {
    expect(formatarMesAno('')).toBe('—');
    expect(formatarMesAno('invalida')).toBe('—');
    expect(formatarMesAno(null)).toBe('—');
  });
});

describe('utilitários de treino', () => {
  const treinoMock: TreinoDetalhadoDTO = {
    id: 1,
    nome: 'Iniciante – Nível 1 · Treino A',
    instrucao: 'Mantenha a postura e respire calmamente.',
    fase: 'INICIANTE',
    nivel: 1,
    itens: [
      {
        exercicioId: 100,
        ordem: 1,
        series: 2,
        duracaoEstimadaSegundos: 30,
        descansoSegundos: 15,
        descansoTransicaoSegundos: 10,
        exercicio: { id: 100, nome: 'Agachamento', videoUrl: 'https://youtu.be/dQw4w9WgXcQ', instrucao: [] },
      },
      {
        exercicioId: 101,
        ordem: 2,
        series: 2,
        duracaoEstimadaSegundos: 45,
        descansoSegundos: 10,
        descansoTransicaoSegundos: 10,
        exercicio: { id: 101, nome: 'Flexão na parede', videoUrl: 'https://youtu.be/dQw4w9WgXcQ', instrucao: [] },
      },
    ],
  };

  it('calcula total de séries e percentual concluído', () => {
    expect(totalDeSeries(treinoMock)).toBe(4);
    const itens: Record<string, SetStatus> = {
      '10-1': 'concluida',
      '10-2': 'concluida',
      '11-1': 'pendente',
      '11-2': 'pendente',
    };
    expect(calcularPercentualConcluido(itens, treinoMock)).toBe(50);
    expect(calcularPercentualConcluido({}, null)).toBe(0);
  });

  it('calcula duração estimada e formata cronômetros', () => {
    expect(calcularDuracaoTreinoSegundos(treinoMock)).toBe(175);
    expect(formatarDuracaoEstimada(175)).toBe('~3 min');
    expect(formatarDuracaoEstimada(3600)).toBe('~1h');
    expect(formatarDuracaoEstimada(3900)).toBe('~1h5min');
    expect(formatarDuracaoEstimada(0)).toBe('~');
    expect(formatarSegundosCronometro(45)).toBe('45s');
    expect(formatarSegundosCronometro(125)).toBe('2:05');
  });
});

describe('escolherMensagemRotativa', () => {
  it('percorre todas as mensagens antes de repetir no ciclo', () => {
    const grupo = ['Msg A', 'Msg B', 'Msg C'] as const;
    const ciclo = new Set([
      escolherMensagemRotativa('teste-rotacao', grupo),
      escolherMensagemRotativa('teste-rotacao', grupo),
      escolherMensagemRotativa('teste-rotacao', grupo),
    ]);
    expect(ciclo.size).toBe(3);
  });
});

