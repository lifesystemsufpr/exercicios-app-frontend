import Constants from 'expo-constants';

import type { TreinoDetalhadoDTO } from '../types/treino';
import type { EngajamentoDTO } from '../types/engajamento';
import type { GeneroAvatar, PerfilParticipanteDTO } from '../types/perfil';
import type { InicioParticipanteDTO } from '../types/inicio';
import type { ResultadoFeedback } from '../types/premios';
import {
  definirTokenSessao,
  limparSessaoPersistida,
  notificarSessaoExpirada,
  obterTokenSessao,
  ROTAS_PUBLICAS,
  salvarSessaoPersistida,
} from './sessao';

export type { GeneroAvatar };

const DEFAULT_API_BASE_URL = 'https://meraki.lifesystems.dev/api';
const API_TIMEOUT_MS = 10000;
const CACHE_TTL_MS = 30000;

type CacheEntrada<T> = {
  readonly valor: T;
  readonly expiraEm: number;
};

let cachePerfil: { participanteId: number; entrada: CacheEntrada<PerfilParticipanteDTO> } | null =
  null;
let cacheEngajamento: CacheEntrada<EngajamentoDTO> | null = null;

export function invalidarCacheSessao(): void {
  cachePerfil = null;
  cacheEngajamento = null;
}

export function invalidarCacheEngajamento(): void {
  cacheEngajamento = null;
}

export function invalidarCachePerfil(): void {
  cachePerfil = null;
}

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

function mensagemErroApi(payload: { error?: unknown } | null, fallback: string): string {
  const texto =
    payload && typeof payload.error === 'string' && payload.error.trim()
      ? payload.error.trim()
      : fallback;
  if (/\.env|SMTP_[A-Z_]+/i.test(texto)) {
    return 'Não foi possível enviar o e-mail. Tente novamente.';
  }
  return texto;
}

function caminhoDaUrl(input: RequestInfo | URL): string {
  const bruto =
    typeof input === 'string' ? input : input instanceof URL ? input.pathname : String(input);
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
  const signalExterno = init?.signal;

  const cancelarPorExterno = () => controller.abort();
  if (signalExterno) {
    if (signalExterno.aborted) {
      controller.abort();
    } else {
      signalExterno.addEventListener('abort', cancelarPorExterno, { once: true });
    }
  }

  let expirouTimeout = false;
  const timeoutId = setTimeout(() => {
    expirouTimeout = true;
    controller.abort();
  }, API_TIMEOUT_MS);

  try {
    return await fetch(input, {
      ...init,
      headers: cabecalhosComSessao(init),
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError' && expirouTimeout) {
      throw new Error('Tempo de conexão esgotado com o servidor. Verifique sua internet e tente novamente.');
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
    signalExterno?.removeEventListener('abort', cancelarPorExterno);
  }
}

async function tratarResposta(response: Response, mensagemErro: string): Promise<void> {
  if (response.status === 401 && !rotaPublica(caminhoDaUrl(response.url))) {
    invalidarCacheSessao();
    notificarSessaoExpirada();
  }
  if (!response.ok) {
    const payload = (await response.clone().json().catch(() => null)) as { error?: unknown } | null;
    throw new Error(mensagemErroApi(payload, mensagemErro));
  }
}

function garantirObjeto(valor: unknown, mensagem: string): Record<string, unknown> {
  if (!valor || typeof valor !== 'object') {
    throw new Error(mensagem);
  }
  return valor as Record<string, unknown>;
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

  const payload = (await response.json().catch(() => null)) as Record<string, unknown> | null;

  if (!response.ok) {
    throw new Error(mensagemErroApi(payload, 'Não foi possível entrar'));
  }

  const dados = garantirObjeto(payload, 'Resposta inválida do servidor ao fazer login.');
  if (
    typeof dados.participanteId !== 'number' ||
    typeof dados.token !== 'string' ||
    !dados.token
  ) {
    throw new Error('Resposta incompleta do servidor ao fazer login.');
  }

  const sessao: ParticipanteLogado = {
    participanteId: dados.participanteId,
    nome: typeof dados.nome === 'string' ? dados.nome : 'Participante',
    cpf: typeof dados.cpf === 'string' ? dados.cpf : cpf,
    token: dados.token,
    avatarConfigurado: Boolean(dados.avatarConfigurado),
  };

  invalidarCacheSessao();
  definirTokenSessao(sessao.token);
  await salvarSessaoPersistida(sessao);
  return sessao;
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
  const payload = (await response.json().catch(() => null)) as { error?: unknown } | null;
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

  const payload = (await response.json().catch(() => null)) as { error?: unknown } | null;

  if (!response.ok) {
    throw new Error(mensagemErroApi(payload, 'Os dados informados não conferem'));
  }
}

export async function encerrarSessao(): Promise<void> {
  const token = obterTokenSessao();
  invalidarCacheSessao();
  if (!token) {
    await limparSessaoPersistida();
    return;
  }
  try {
    await fetchComTimeout(`${API_BASE_URL}/auth/logout`, { method: 'POST' });
  } catch {
    // Falha de rede no logout remoto não deve impedir encerrar sessão local.
  } finally {
    definirTokenSessao(null);
    await limparSessaoPersistida();
  }
}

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

  await tratarResposta(response, 'Não foi possível salvar o avatar');
  invalidarCachePerfil();
  invalidarCacheEngajamento();
}

export async function buscarTreinoAtivoDoParticipante(
  participanteId: number,
  signal?: AbortSignal,
): Promise<TreinoDetalhadoDTO> {
  const response = await fetchComTimeout(
    `${API_BASE_URL}/treinos/participante/${participanteId}/ativo`,
    { signal },
  );
  await tratarResposta(response, 'Não foi possível carregar o treino do participante');
  const dados = garantirObjeto(await response.json(), 'Resposta inválida do treino ativo.');
  if (!Array.isArray(dados.itens)) {
    throw new Error('Formato inesperado dos exercícios do treino.');
  }
  return dados as unknown as TreinoDetalhadoDTO;
}

export async function iniciarSessao(
  treinoId: number,
  participanteId: number,
  signal?: AbortSignal,
): Promise<{ sessaoId: number }> {
  const response = await fetchComTimeout(`${API_BASE_URL}/sessoes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ treinoId, participanteId }),
    signal,
  });

  const payload = (await response.json().catch(() => null)) as Record<string, unknown> | null;

  if (!response.ok) {
    throw new Error(mensagemErroApi(payload, 'Não foi possível iniciar a sessão'));
  }

  const dados = garantirObjeto(payload, 'Resposta inválida ao iniciar a sessão.');
  if (typeof dados.sessaoId !== 'number') {
    throw new Error('Identificador da sessão não retornado pelo servidor.');
  }
  return { sessaoId: dados.sessaoId };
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
  invalidarCacheEngajamento();
  invalidarCachePerfil();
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
  invalidarCacheEngajamento();
  invalidarCachePerfil();

  // A avaliação já foi salva; se o corpo não vier como esperado, só não mostramos o pop-up.
  try {
    const dados = (await response.json()) as {
      resumoSessao?: ResultadoFeedback['resumoSessao'];
      gamificacao?: { estrelas?: unknown; trofeus?: unknown };
    };
    return {
      resumoSessao: dados?.resumoSessao ?? null,
      totais: dados?.gamificacao
        ? {
            estrelas: Number(dados.gamificacao.estrelas) || 0,
            trofeus: Number(dados.gamificacao.trofeus) || 0,
          }
        : null,
    };
  } catch {
    return { resumoSessao: null, totais: null };
  }
}

export async function buscarEngajamento(
  _participanteId: number,
  opcoes?: { forcarAtualizacao?: boolean; signal?: AbortSignal },
): Promise<EngajamentoDTO> {
  const agora = Date.now();
  if (!opcoes?.forcarAtualizacao && cacheEngajamento && cacheEngajamento.expiraEm > agora) {
    return cacheEngajamento.valor;
  }

  const response = await fetchComTimeout(`${API_BASE_URL}/engajamento`, {
    signal: opcoes?.signal,
  });

  await tratarResposta(response, 'Não foi possível carregar o engajamento');
  const dados = garantirObjeto(
    await response.json(),
    'Resposta inválida do ranking e engajamento.',
  ) as unknown as EngajamentoDTO;
  cacheEngajamento = { valor: dados, expiraEm: Date.now() + CACHE_TTL_MS };
  return dados;
}

export async function buscarPerfilParticipante(
  participanteId: number,
  opcoes?: { forcarAtualizacao?: boolean; signal?: AbortSignal },
): Promise<PerfilParticipanteDTO> {
  const agora = Date.now();
  if (
    !opcoes?.forcarAtualizacao &&
    cachePerfil &&
    cachePerfil.participanteId === participanteId &&
    cachePerfil.entrada.expiraEm > agora
  ) {
    return cachePerfil.entrada.valor;
  }

  const response = await fetchComTimeout(`${API_BASE_URL}/participantes/${participanteId}/perfil`, {
    signal: opcoes?.signal,
  });
  await tratarResposta(response, 'Não foi possível carregar o perfil');
  const dados = garantirObjeto(
    await response.json(),
    'Resposta inválida do perfil do participante.',
  ) as unknown as PerfilParticipanteDTO;
  cachePerfil = {
    participanteId,
    entrada: { valor: dados, expiraEm: Date.now() + CACHE_TTL_MS },
  };
  return dados;
}

export async function buscarInicioParticipante(
  participanteId: number,
  mes: number,
  ano: number,
  signal?: AbortSignal,
): Promise<InicioParticipanteDTO> {
  const response = await fetchComTimeout(
    `${API_BASE_URL}/participantes/${participanteId}/inicio?mes=${mes}&ano=${ano}`,
    { signal },
  );
  await tratarResposta(response, 'Não foi possível carregar os dados da tela inicial');
  return garantirObjeto(
    await response.json(),
    'Resposta inválida dos dados iniciais.',
  ) as unknown as InicioParticipanteDTO;
}

export async function registrarTokenPush(
  participanteId: number,
  expoPushToken: string,
): Promise<void> {
  const response = await fetchComTimeout(
    `${API_BASE_URL}/participantes/${participanteId}/push-token`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ expoPushToken }),
    },
  );
  await tratarResposta(response, 'Não foi possível registrar as notificações');
}

export async function removerTokenPush(participanteId: number): Promise<void> {
  const response = await fetchComTimeout(
    `${API_BASE_URL}/participantes/${participanteId}/push-token`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ expoPushToken: null }),
    },
  );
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
