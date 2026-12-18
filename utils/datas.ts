export const NOMES_MESES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
] as const;

const PADRAO_DATA_SOMENTE_DIA = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Formata uma data ISO como "Mês Ano" (ex.: "Dezembro 2026") sem deslocamento
 * de fuso horário para datas "YYYY-MM-DD" e com fallback seguro para datas inválidas.
 */
export function formatarMesAno(dataIso: string | null | undefined): string {
  if (!dataIso || typeof dataIso !== 'string') {
    return '—';
  }

  const texto = dataIso.trim();
  const somenteDia = PADRAO_DATA_SOMENTE_DIA.exec(texto);
  if (somenteDia) {
    const ano = Number(somenteDia[1]);
    const mesIndice = Number(somenteDia[2]) - 1;
    const nomeMes = NOMES_MESES[mesIndice];
    return nomeMes && Number.isFinite(ano) ? `${nomeMes} ${ano}` : '—';
  }

  const data = new Date(texto);
  if (Number.isNaN(data.getTime())) {
    return '—';
  }

  const nomeMes = NOMES_MESES[data.getMonth()];
  return nomeMes ? `${nomeMes} ${data.getFullYear()}` : '—';
}

