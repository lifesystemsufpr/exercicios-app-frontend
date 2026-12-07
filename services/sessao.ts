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
  aoExpirarSessao?.();
}

export const ROTAS_PUBLICAS = [
  '/login',
  '/senha',
  '/senha/solicitar-codigo',
  '/auth/logout',
];
