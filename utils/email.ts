/**
 * Validação e normalização de e-mail (sintaxe + domínio).
 * Espelha as regras do back-end.
 */

export const MENSAGEM_EMAIL_OBRIGATORIO = 'E-mail é obrigatório';
export const MENSAGEM_EMAIL_FORMATO =
  'Informe um e-mail válido no formato nome@dominio.com';
export const MENSAGEM_EMAIL_DOMINIO =
  'O domínio do e-mail é inválido. Use um endereço com domínio completo (ex.: nome@empresa.com.br)';
export const MENSAGEM_EMAIL_RESERVADO =
  'Informe um e-mail real. Domínios de exemplo ou teste (exemplo, example, teste) não são aceitos';

const ROTULOS_DOMINIO_RESERVADOS = new Set(['example', 'exemplo', 'teste', 'test', 'invalid', 'localhost']);

export type ResultadoValidacaoEmail =
  | { ok: true; email: string }
  | { ok: false; erro: string };

export function normalizarEmail(email: string): string {
  return email.trim().toLowerCase();
}

function dominioValido(dominio: string): boolean {
  if (
    !dominio ||
    dominio.length > 253 ||
    dominio.startsWith('.') ||
    dominio.endsWith('.') ||
    dominio.startsWith('-') ||
    dominio.endsWith('-') ||
    dominio.includes('..') ||
    !dominio.includes('.')
  ) {
    return false;
  }

  const labels = dominio.split('.');
  const tld = labels[labels.length - 1];
  if (tld.length < 2 || !/^[a-z]+$/i.test(tld)) {
    return false;
  }
  const rotuloPrincipal = labels.length >= 2 ? labels[labels.length - 2] : labels[0];
  if (ROTULOS_DOMINIO_RESERVADOS.has(rotuloPrincipal.toLowerCase())) {
    return false;
  }

  return labels.every(
    (label) =>
      label.length > 0 &&
      label.length <= 63 &&
      /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(label),
  );
}

export function validarEmail(valor: unknown): ResultadoValidacaoEmail {
  if (typeof valor !== 'string' || !valor.trim()) {
    return { ok: false, erro: MENSAGEM_EMAIL_OBRIGATORIO };
  }

  const email = normalizarEmail(valor);
  const separador = email.indexOf('@');
  if (separador <= 0 || separador !== email.lastIndexOf('@')) {
    return { ok: false, erro: MENSAGEM_EMAIL_FORMATO };
  }

  const local = email.slice(0, separador);
  const dominio = email.slice(separador + 1);

  if (
    !local ||
    local.length > 64 ||
    local.startsWith('.') ||
    local.endsWith('.') ||
    local.includes('..') ||
    !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(local)
  ) {
    return { ok: false, erro: MENSAGEM_EMAIL_FORMATO };
  }

  if (!dominioValido(dominio)) {
    const rotuloPrincipal = dominio.split('.').at(-2) ?? dominio.split('.')[0];
    if (rotuloPrincipal && ROTULOS_DOMINIO_RESERVADOS.has(rotuloPrincipal.toLowerCase())) {
      return { ok: false, erro: MENSAGEM_EMAIL_RESERVADO };
    }
    return { ok: false, erro: MENSAGEM_EMAIL_DOMINIO };
  }

  return { ok: true, email };
}
