import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

export type SessaoPersistida = {
  readonly participanteId: number;
  readonly nome: string;
  readonly cpf: string;
  readonly token: string;
  readonly avatarConfigurado: boolean;
};

const CHAVE_SESSAO_STORAGE = 'meraki_sessao_participante_v1';

let tokenSessao: string | null = null;
let aoExpirarSessao: (() => void) | null = null;

export function definirTokenSessao(token: string | null): void {
  tokenSessao = token;
}

export function obterTokenSessao(): string | null {
  return tokenSessao;
}

export function aoExpirar(callback: (() => void) | null): void {
  aoExpirarSessao = callback;
}

export function notificarSessaoExpirada(): void {
  tokenSessao = null;
  void limparSessaoPersistida();
  aoExpirarSessao?.();
}

function sessaoValida(valor: unknown): valor is SessaoPersistida {
  if (!valor || typeof valor !== 'object') {
    return false;
  }
  const registro = valor as Record<string, unknown>;
  return (
    typeof registro.participanteId === 'number' &&
    Number.isInteger(registro.participanteId) &&
    registro.participanteId > 0 &&
    typeof registro.nome === 'string' &&
    typeof registro.cpf === 'string' &&
    typeof registro.token === 'string' &&
    registro.token.length > 0 &&
    typeof registro.avatarConfigurado === 'boolean'
  );
}

export async function salvarSessaoPersistida(sessao: SessaoPersistida): Promise<void> {
  try {
    const serializado = JSON.stringify(sessao);
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(CHAVE_SESSAO_STORAGE, serializado);
      }
      return;
    }
    await SecureStore.setItemAsync(CHAVE_SESSAO_STORAGE, serializado);
  } catch {
    // Armazenamento indisponível não deve impedir o uso em memória.
  }
}

export async function carregarSessaoPersistida(): Promise<SessaoPersistida | null> {
  try {
    let bruto: string | null = null;
    if (Platform.OS === 'web') {
      bruto =
        typeof window !== 'undefined' && window.localStorage
          ? window.localStorage.getItem(CHAVE_SESSAO_STORAGE)
          : null;
    } else {
      bruto = await SecureStore.getItemAsync(CHAVE_SESSAO_STORAGE);
    }

    if (!bruto) {
      return null;
    }

    const parsed: unknown = JSON.parse(bruto);
    if (!sessaoValida(parsed)) {
      await limparSessaoPersistida();
      return null;
    }

    tokenSessao = parsed.token;
    return parsed;
  } catch {
    return null;
  }
}

export async function limparSessaoPersistida(): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(CHAVE_SESSAO_STORAGE);
      }
      return;
    }
    await SecureStore.deleteItemAsync(CHAVE_SESSAO_STORAGE);
  } catch {
    // Falha ao limpar storage não bloqueia logout.
  }
}

export const ROTAS_PUBLICAS = [
  '/login',
  '/senha',
  '/senha/solicitar-codigo',
  '/auth/logout',
];
