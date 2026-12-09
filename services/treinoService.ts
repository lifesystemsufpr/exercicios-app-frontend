import Constants from 'expo-constants';

import type { TreinoDetalhadoDTO } from '../types/treino';
import type { EngajamentoDTO } from '../types/engajamento';
import type { PerfilParticipanteDTO } from '../types/perfil';
import type { InicioParticipanteDTO } from '../types/inicio';
import type { ResultadoFeedback } from '../types/premios';
import { definirTokenSessao, notificarSessaoExpirada, obterTokenSessao, ROTAS_PUBLICAS } from './sessao';

const DEFAULT_API_BASE_URL = 'https://meraki.lifesystems.dev/api';

function semBarraFinal(url: string): string {
  return url.replace(/\/+$/, '');
}

export function resolverApiBaseUrl(): string {
  // Dev (Metro/Expo Go): permite .env local. Release/Play ignora localhost do .env.
  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    const envApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
    if (envApiUrl) {
      return semBarraFinal(envApiUrl);
    }
  }

  try {
    const extra = Constants.expoConfig?.extra as { apiUrl?: string } | undefined;
    const extraUrl = extra?.apiUrl?.trim();
    if (extraUrl) {
      return semBarraFinal(extraUrl);
    }
  } catch {
    // expo-constants pode falhar em alguns bins nativos; usa a URL de produção.
  }

  return DEFAULT_API_BASE_URL;
}

const API_BASE_URL = resolverApiBaseUrl();
const API_TIMEOUT_MS = 10000;

function mensagemErroApi(payload: { error?: string }, fallback: string): string {
  const texto = typeof payload.error === 'string' && payload.error.trim() ? payload.error : fallback;
  if (/\.env|SMTP_[A-Z_]+/i.test(texto)) {
    return 'Não foi possível enviar o e-mail. Tente novamente.';
  }
  return texto;
}

function caminhoDaUrl(input: RequestInfo | URL): string {
  const bruto = typeof input === 'string' ? input : input instanceof URL ? input.pathname : String(input);
  try {
    return new URL(bruto, API_BASE_URL).pathname;
  } catch {
    return bruto;
  }
}

function rotaPublica(path: string): boolean {
  return ROTAS_PUBLICAS.some((rota) => path === rota || path.endsWith(rota));
}

/** Objeto simples: `Headers` do WHATWG não existe em todos os runtimes do React Native e derruba o JS. */
function cabecalhosComSessao(init?: RequestInit): Record<string, string> {
  const headers: Record<string, string> = {};
  const origem = init?.headers;
  if (Array.isArray(origem)) {
    for (const par of origem) {
      headers[par[0]] = par[1];
    }
  } else if (origem && typeof origem === 'object') {
    Object.entries(origem as Record<string, string>).forEach(([chave, valor]) => {
      if (typeof valor === 'string') {
        headers[chave] = valor;
      }
    });
  }
  const token = obterTokenSessao();
  const jaTemAuth = Object.keys(headers).some((chave) => chave.toLowerCase() === 'authorization');
  if (token && !jaTemAuth) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function fetchComTimeout(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT_MS);

  try {
    return await fetch(input, { ...init, headers: cabecalhosComSessao(init), signal: controller.signal });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Tempo de conexão esgotado com o servidor. Verifique a URL da API.');
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function tratarResposta(response: Response, mensagemErro: string): Promise<void> {
  if (response.status === 401 && !rotaPublica(caminhoDaUrl(response.url))) {
    notificarSessaoExpirada();
  }
  if (!response.ok) {
    const payload = await response.clone().json().catch(() => null);
    throw new Error(payload?.error || `${mensagemErro} (status ${response.status})`);
  }
}

export interface ParticipanteLogado {
  participanteId: number;
  nome: string;
  cpf: string;
  token: string;
  avatarConfigurado: boolean;
}

export async function login(cpf: string, senha: string): Promise<ParticipanteLogado> {
  const response = await fetchComTimeout(`${API_BASE_URL}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ cpf, senha }),
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.error || 'Não foi possível entrar');
  }

  definirTokenSessao(payload.token);
  return payload;
}

export async function solicitarCodigoSenha(
  cpf: string,
  dataNascimento: string,
): Promise<void> {
  const response = await fetchComTimeout(`${API_BASE_URL}/senha/solicitar-codigo`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ cpf, dataNascimento }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(mensagemErroApi(payload, 'Não foi possível enviar o código'));
  }
}

export async function redefinirSenha(
  cpf: string,
  novaSenha: string,
  confirmacaoSenha: string,
  codigo: string,
): Promise<void> {
  const response = await fetchComTimeout(`${API_BASE_URL}/senha`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ cpf, novaSenha, confirmacaoSenha, codigo }),
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(mensagemErroApi(payload, 'Os dados informados não conferem'));
  }
}

export async function encerrarSessao(): Promise<void> {
  const token = obterTokenSessao();
  if (!token) {
    return;
  }
  try {
    await fetchComTimeout(`${API_BASE_URL}/auth/logout`, { method: 'POST' });
  } finally {
    definirTokenSessao(null);
  }
}

export type GeneroAvatar = 'FEMININO' | 'MASCULINO';

export async function salvarAvatar(
  participanteId: number,
  genero: GeneroAvatar,
  nomeAvatar?: string,
): Promise<void> {
  const response = await fetchComTimeout(`${API_BASE_URL}/participantes/${participanteId}/avatar`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ avatarGenero: genero, nomeAvatar }),
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.error || 'Não foi possível salvar o avatar');
  }
}

export async function buscarTreinoAtivo(treinoId: number): Promise<TreinoDetalhadoDTO> {
  const response = await fetchComTimeout(`${API_BASE_URL}/treinos/${treinoId}/execucao`);
  await tratarResposta(response, 'Não foi possível carregar o treino');
  return response.json();
}

export async function buscarTreinoAtivoDoParticipante(
  participanteId: number,
): Promise<TreinoDetalhadoDTO> {
  const response = await fetchComTimeout(
    `${API_BASE_URL}/treinos/participante/${participanteId}/ativo`,
  );
  await tratarResposta(response, 'Não foi possível carregar o treino do participante');
  return response.json();
}

export async function iniciarSessao(
  treinoId: number,
  participanteId: number,
): Promise<{ sessaoId: number }> {
  const response = await fetchComTimeout(`${API_BASE_URL}/sessoes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ treinoId, participanteId }),
  });

  const payload = await response.json().catch(() => ({}));

  // Lê a mensagem do backend (ex.: "Você já completou o treino de hoje...",
  // devolvida com 409 quando o participante tenta um 2º treino no mesmo dia)
  // em vez do erro genérico, pra mostrar pro participante o motivo real.
  if (!response.ok) {
    throw new Error(payload.error || 'Não foi possível iniciar a sessão');
  }

  return payload;
}

export async function registrarProgresso(
  sessaoId: number,
  exercicioId: number,
  serie: number,
): Promise<void> {
  const response = await fetchComTimeout(`${API_BASE_URL}/sessoes/${sessaoId}/progresso`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ exercicioId, serie }),
  });
  await tratarResposta(response, 'Não foi possível registrar o progresso');
}

export interface FinalizarSessaoPayload {
  status: 'CONCLUIDA' | 'INTERROMPIDA';
  tempoRealizadoSegundos: number;
  percentualConcluido: number;
  esforcoOmni?: number;
}

export async function finalizarSessao(
  sessaoId: number,
  dados: FinalizarSessaoPayload,
): Promise<void> {
  const response = await fetchComTimeout(`${API_BASE_URL}/sessoes/${sessaoId}/finalizar`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dados),
  });
  await tratarResposta(response, 'Não foi possível finalizar a sessão');
}

/** Salva a nota de esforço e devolve o que o treino rendeu (para o pop-up de prêmios). */
export async function enviarFeedback(sessaoId: number, rating: number): Promise<ResultadoFeedback> {
  const response = await fetchComTimeout(`${API_BASE_URL}/avaliacoes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sessaoId: Number(sessaoId),
      rating: Number(rating),
    }),
  });

  await tratarResposta(response, 'Não foi possível enviar a avaliação');

  // A avaliação já foi salva; se o corpo não vier como esperado, só não mostramos o pop-up.
  try {
    const dados = await response.json();
    return {
      resumoSessao: dados?.resumoSessao ?? null,
      totais: dados?.gamificacao
        ? { estrelas: Number(dados.gamificacao.estrelas) || 0, trofeus: Number(dados.gamificacao.trofeus) || 0 }
        : null,
    };
  } catch {
    return { resumoSessao: null, totais: null };
  }
}

export async function buscarEngajamento(_participanteId: number): Promise<EngajamentoDTO> {
  const response = await fetchComTimeout(`${API_BASE_URL}/engajamento`);

  await tratarResposta(response, 'Não foi possível carregar o engajamento');
  return response.json();
}

export async function buscarPerfilParticipante(participanteId: number): Promise<PerfilParticipanteDTO> {
  const response = await fetchComTimeout(`${API_BASE_URL}/participantes/${participanteId}/perfil`);
  await tratarResposta(response, 'Não foi possível carregar o perfil');
  return response.json();
}

export async function buscarInicioParticipante(
  participanteId: number,
  mes: number,
  ano: number,
): Promise<InicioParticipanteDTO> {
  const response = await fetchComTimeout(
    `${API_BASE_URL}/participantes/${participanteId}/inicio?mes=${mes}&ano=${ano}`,
  );
  await tratarResposta(response, 'Não foi possível carregar os dados da tela inicial');
  return response.json();
}

export async function registrarTokenPush(participanteId: number, expoPushToken: string): Promise<void> {
  const response = await fetchComTimeout(`${API_BASE_URL}/participantes/${participanteId}/push-token`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ expoPushToken }),
  });
  await tratarResposta(response, 'Não foi possível registrar as notificações');
}

export async function removerTokenPush(participanteId: number): Promise<void> {
  const response = await fetchComTimeout(`${API_BASE_URL}/participantes/${participanteId}/push-token`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ expoPushToken: null }),
  });
  await tratarResposta(response, 'Não foi possível remover as notificações');
}

export async function responderPerguntaRefazer(
  sessaoId: number,
  desejaRefazer: boolean,
): Promise<void> {
  const response = await fetchComTimeout(`${API_BASE_URL}/sessoes/${sessaoId}/pergunta-refazer`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ desejaRefazer }),
  });
  await tratarResposta(response, 'Não foi possível registrar a resposta');
}
