import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { ehVideoDiretoCacheavel, normalizarVideoUrl } from '../utils/videoUrl';

const NOME_PASTA_CACHE = 'meraki-videos';
const CONCORRENCIA_PRELOAD = 2;
const LIMITE_ARQUIVOS_CACHE = 40;
const EXTENSOES_VALIDAS = new Set(['.mp4', '.webm', '.mov', '.m4v']);

const cacheEmMemoria = new Map<string, string>();
const downloadsEmAndamento = new Map<string, Promise<string | null>>();

function hashFnv1a(texto: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < texto.length; i += 1) {
    hash ^= texto.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function extrairExtensaoSegura(urlNormalizada: string): string {
  try {
    const pathname = new URL(urlNormalizada).pathname.toLowerCase();
    const ultimoPonto = pathname.lastIndexOf('.');
    if (ultimoPonto >= 0) {
      const ext = pathname.slice(ultimoPonto);
      if (EXTENSOES_VALIDAS.has(ext)) {
        return ext;
      }
    }
  } catch {
    // Fallback para .mp4
  }
  return '.mp4';
}

export function gerarNomeArquivoCache(url: string): string {
  const normalizada = normalizarVideoUrl(url);
  const ext = extrairExtensaoSegura(normalizada);
  return `v_${hashFnv1a(normalizada)}_${normalizada.length}${ext}`;
}

function obterPastaCache(): Directory | null {
  if (Platform.OS === 'web') {
    return null;
  }
  try {
    const pasta = new Directory(Paths.cache, NOME_PASTA_CACHE);
    if (!pasta.exists) {
      pasta.create({ intermediates: true, idempotent: true });
    }
    return pasta;
  } catch {
    return null;
  }
}

function obterArquivoValidoEmDisco(urlNormalizada: string): File | null {
  const pasta = obterPastaCache();
  if (!pasta) {
    return null;
  }
  try {
    const arquivo = new File(pasta, gerarNomeArquivoCache(urlNormalizada));
    if (arquivo.exists && (arquivo.size ?? 0) > 0) {
      return arquivo;
    }
    return null;
  } catch {
    return null;
  }
}

function podarCacheSeNecessario(pasta: Directory, nomeProtegido: string): void {
  try {
    const arquivos = pasta
      .list()
      .filter((item): item is File => item instanceof File && !item.name.endsWith('.part'));
    if (arquivos.length <= LIMITE_ARQUIVOS_CACHE) {
      return;
    }
    const excesso = arquivos.length - LIMITE_ARQUIVOS_CACHE;
    let removidos = 0;
    for (const arquivo of arquivos) {
      if (removidos >= excesso) {
        break;
      }
      if (arquivo.name === nomeProtegido) {
        continue;
      }
      try {
        arquivo.delete();
        removidos += 1;
      } catch {
        // Ignora erro pontual ao limpar arquivo antigo.
      }
    }
  } catch {
    // Falha na poda não afeta reprodução.
  }
}

/**
 * Retorna imediatamente a URI local (`file://`) se o vídeo já estiver no cache
 * em memória ou em disco. Retorna `null` se ainda não foi baixado ou na web.
 */
export function obterVideoEmCacheSincrono(url: string | null | undefined): string | null {
  if (Platform.OS === 'web' || !ehVideoDiretoCacheavel(url)) {
    return null;
  }

  const normalizada = normalizarVideoUrl(url ?? '');
  const emMemoria = cacheEmMemoria.get(normalizada);
  if (emMemoria) {
    try {
      const arquivo = new File(emMemoria);
      if (arquivo.exists && (arquivo.size ?? 0) > 0) {
        return emMemoria;
      }
      cacheEmMemoria.delete(normalizada);
    } catch {
      cacheEmMemoria.delete(normalizada);
    }
  }

  const arquivoDisco = obterArquivoValidoEmDisco(normalizada);
  if (arquivoDisco) {
    cacheEmMemoria.set(normalizada, arquivoDisco.uri);
    return arquivoDisco.uri;
  }

  return null;
}

/**
 * Baixa o vídeo para o cache local (se ainda não existir) e retorna sua URI `file://`.
 * Reutiliza downloads já em andamento para a mesma URL e usa escrita atômica via `.part`
 * para evitar arquivos parciais corrompidos em caso de queda de conexão no Android.
 */
export async function garantirVideoEmCache(url: string | null | undefined): Promise<string | null> {
  if (Platform.OS === 'web' || !ehVideoDiretoCacheavel(url)) {
    return null;
  }

  const normalizada = normalizarVideoUrl(url ?? '');
  const existente = obterVideoEmCacheSincrono(normalizada);
  if (existente) {
    return existente;
  }

  const emAndamento = downloadsEmAndamento.get(normalizada);
  if (emAndamento) {
    return emAndamento;
  }

  const tarefa = (async (): Promise<string | null> => {
    const pasta = obterPastaCache();
    if (!pasta) {
      return null;
    }

    const nomeFinal = gerarNomeArquivoCache(normalizada);
    const arquivoFinal = new File(pasta, nomeFinal);
    const arquivoTemp = new File(pasta, `${nomeFinal}.${Date.now()}.part`);

    try {
      const baixado = await File.downloadFileAsync(normalizada, arquivoTemp, {
        idempotent: true,
      });

      if (!baixado.exists || (baixado.size ?? 0) <= 0) {
        if (baixado.exists) {
          baixado.delete();
        }
        return null;
      }

      if (arquivoFinal.exists) {
        arquivoFinal.delete();
      }
      baixado.move(arquivoFinal);

      cacheEmMemoria.set(normalizada, arquivoFinal.uri);
      podarCacheSeNecessario(pasta, nomeFinal);
      return arquivoFinal.uri;
    } catch {
      try {
        if (arquivoTemp.exists) {
          arquivoTemp.delete();
        }
      } catch {
        // Ignora erro ao remover temporário.
      }
      return null;
    } finally {
      downloadsEmAndamento.delete(normalizada);
    }
  })();

  downloadsEmAndamento.set(normalizada, tarefa);
  return tarefa;
}

/**
 * Pré-carrega uma lista de URLs de vídeos do treino em ordem de prioridade,
 * limitando a concorrência para que os primeiros exercícios fiquem prontos rápido.
 */
export async function preCarregarVideosTreino(
  urls: readonly (string | null | undefined)[],
): Promise<void> {
  if (Platform.OS === 'web') {
    return;
  }

  const fila: string[] = [];
  const vistas = new Set<string>();

  for (const url of urls) {
    if (!ehVideoDiretoCacheavel(url)) {
      continue;
    }
    const normalizada = normalizarVideoUrl(url ?? '');
    if (!normalizada || vistas.has(normalizada)) {
      continue;
    }
    vistas.add(normalizada);
    if (!obterVideoEmCacheSincrono(normalizada)) {
      fila.push(normalizada);
    }
  }

  if (fila.length === 0) {
    return;
  }

  let proximoIndice = 0;
  const executarWorker = async (): Promise<void> => {
    while (proximoIndice < fila.length) {
      const indice = proximoIndice;
      proximoIndice += 1;
      await garantirVideoEmCache(fila[indice]);
    }
  };

  const totalWorkers = Math.min(CONCORRENCIA_PRELOAD, fila.length);
  await Promise.all(Array.from({ length: totalWorkers }, () => executarWorker()));
}

/**
 * Remove um vídeo específico do cache (usado caso o player reporte erro ao abrir o arquivo local).
 */
export function invalidarVideoEmCache(url: string | null | undefined): void {
  if (Platform.OS === 'web' || !url) {
    return;
  }
  const normalizada = normalizarVideoUrl(url);
  cacheEmMemoria.delete(normalizada);
  try {
    const pasta = obterPastaCache();
    if (!pasta) {
      return;
    }
    const arquivo = new File(pasta, gerarNomeArquivoCache(normalizada));
    if (arquivo.exists) {
      arquivo.delete();
    }
  } catch {
    // Falha ao apagar não impede fallback remoto.
  }
}

/** Limpa apenas o índice em memória (útil para testes). */
export function limparEstadoCacheMemoria(): void {
  cacheEmMemoria.clear();
  downloadsEmAndamento.clear();
}

