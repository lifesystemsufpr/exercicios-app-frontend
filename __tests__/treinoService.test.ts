import * as SecureStore from 'expo-secure-store';

import { aoExpirar, definirTokenSessao, obterTokenSessao } from '../services/sessao';
import {
  buscarPerfilParticipante,
  buscarTreinoAtivoDoParticipante,
  invalidarCacheSessao,
  login,
  salvarAvatar,
} from '../services/treinoService';

jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
    getItemAsync: jest.fn(async (key: string) => store.get(key) ?? null),
    setItemAsync: jest.fn(async (key: string, value: string) => {
      store.set(key, value);
    }),
    deleteItemAsync: jest.fn(async (key: string) => {
      store.delete(key);
    }),
  };
});

const fetchMock = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  invalidarCacheSessao();
  definirTokenSessao(null);
  aoExpirar(null);
  global.fetch = fetchMock as unknown as typeof fetch;
});

function respostaJson(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

describe('treinoService e sessao', () => {
  it('login salva token em memória e persiste sessão no SecureStore', async () => {
    fetchMock.mockResolvedValueOnce(
      respostaJson({
        participanteId: 16,
        nome: 'Maria Silva',
        cpf: '52998224725',
        token: 'jwt-teste-123',
        avatarConfigurado: true,
      }),
    );

    const resultado = await login('52998224725', 'Senha123');

    expect(resultado.participanteId).toBe(16);
    expect(obterTokenSessao()).toBe('jwt-teste-123');
    expect(SecureStore.setItemAsync).toHaveBeenCalledTimes(1);
  });

  it('envia Authorization Bearer e usa cache de perfil até salvarAvatar invalidar', async () => {
    definirTokenSessao('token-ativo');
    const perfilPayload = {
      id: 16,
      nome: 'Maria Silva',
      cpf: '52998224725',
      avatarGenero: 'FEMININO',
      nomeAvatar: 'Luna',
      categoria: 'Iniciante',
      dataAdesao: '2026-01-01',
      totalTreinosConcluidos: 4,
      pontos: 60,
      proximoNivel: {
        nivelAtual: 'Iniciante – Nível 1',
        proximoNivel: 'Iniciante – Nível 2',
        treinosFaltantes: 8,
      },
    };

    fetchMock.mockResolvedValueOnce(respostaJson(perfilPayload));
    const primeiro = await buscarPerfilParticipante(16);
    const segundo = await buscarPerfilParticipante(16);

    expect(primeiro.nome).toBe('Maria Silva');
    expect(segundo.nome).toBe('Maria Silva');
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBe('Bearer token-ativo');

    fetchMock.mockResolvedValueOnce(respostaJson({ ok: true }));
    await salvarAvatar(16, 'MASCULINO', 'Leo');

    fetchMock.mockResolvedValueOnce(respostaJson({ ...perfilPayload, nomeAvatar: 'Leo' }));
    const aposSalvar = await buscarPerfilParticipante(16);
    expect(aposSalvar.nomeAvatar).toBe('Leo');
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('dispara listener de expiração ao receber HTTP 401', async () => {
    const onExpirar = jest.fn();
    aoExpirar(onExpirar);
    definirTokenSessao('token-expirado');
    fetchMock.mockResolvedValueOnce(respostaJson({ message: 'Token inválido' }, 401));

    await expect(buscarPerfilParticipante(16, { forcarAtualizacao: true })).rejects.toThrow();
    expect(onExpirar).toHaveBeenCalledTimes(1);
    expect(obterTokenSessao()).toBeNull();
  });

  it('rejeita payload malformado de treino ativo', async () => {
    definirTokenSessao('token-valido');
    fetchMock.mockResolvedValueOnce(respostaJson({ id: 1, nome: 'Sem itens' }));

    await expect(buscarTreinoAtivoDoParticipante(16)).rejects.toThrow(
      'Formato inesperado dos exercícios do treino.',
    );
  });
});
