import {
  garantirVideoEmCache,
  invalidarVideoEmCache,
  limparEstadoCacheMemoria,
  obterVideoEmCacheSincrono,
  preCarregarVideosTreino,
} from '../services/videoCache';
import {
  ehVideoDiretoCacheavel,
  extrairYouTubeVideoId,
  normalizarVideoUrl,
} from '../utils/videoUrl';

type ArquivoSimulado = { size: number };

const mockArquivos = new Map<string, ArquivoSimulado>();
const mockPastas = new Set<string>(['file:///cache']);
const mockDownload = jest.fn();

jest.mock('expo-file-system', () => {
  class MockDirectory {
    readonly uri: string;
    constructor(...partes: (string | { uri: string })[]) {
      this.uri = partes
        .map((p) => (typeof p === 'string' ? p : p.uri))
        .join('/')
        .replace(/([^:]\/)\/+/g, '$1');
    }
    get exists(): boolean {
      return mockPastas.has(this.uri);
    }
    create(): void {
      mockPastas.add(this.uri);
    }
    list(): MockFile[] {
      const prefixo = `${this.uri}/`;
      return Array.from(mockArquivos.keys())
        .filter((uri) => uri.startsWith(prefixo))
        .map((uri) => new MockFile(uri));
    }
  }

  class MockFile {
    uri: string;
    constructor(...partes: (string | { uri: string })[]) {
      this.uri = partes
        .map((p) => (typeof p === 'string' ? p : p.uri))
        .join('/')
        .replace(/([^:]\/)\/+/g, '$1');
    }
    get name(): string {
      return this.uri.split('/').pop() ?? '';
    }
    get exists(): boolean {
      return mockArquivos.has(this.uri);
    }
    get size(): number | null {
      return mockArquivos.get(this.uri)?.size ?? null;
    }
    delete(): void {
      mockArquivos.delete(this.uri);
    }
    move(destino: MockFile): void {
      const dados = mockArquivos.get(this.uri);
      if (dados) {
        mockArquivos.set(destino.uri, dados);
        mockArquivos.delete(this.uri);
      }
      this.uri = destino.uri;
    }
    static async downloadFileAsync(url: string, destino: MockFile): Promise<MockFile> {
      return mockDownload(url, destino);
    }
  }

  return {
    Directory: MockDirectory,
    File: MockFile,
    Paths: {
      cache: new MockDirectory('file:///cache'),
    },
  };
});

beforeEach(() => {
  mockArquivos.clear();
  mockPastas.clear();
  mockPastas.add('file:///cache');
  limparEstadoCacheMemoria();
  mockDownload.mockReset();
  mockDownload.mockImplementation(async (_url: string, destino: { uri: string }) => {
    mockArquivos.set(destino.uri, { size: 420_000 });
    return destino;
  });
});

describe('videoUrl utils', () => {
  it('normaliza URLs e identifica vídeos do YouTube vs MP4 direto', () => {
    expect(normalizarVideoUrl('//cdn.exemplo.com/a.mp4')).toBe('https://cdn.exemplo.com/a.mp4');
    expect(extrairYouTubeVideoId('https://youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(extrairYouTubeVideoId('https://www.youtube.com/shorts/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(extrairYouTubeVideoId('https://evil-youtube.com/watch?v=dQw4w9WgXcQ')).toBeNull();
    expect(ehVideoDiretoCacheavel('https://youtu.be/dQw4w9WgXcQ')).toBe(false);
    expect(ehVideoDiretoCacheavel('https://api.exemplo.com/uploads/videos/agachamento.mp4')).toBe(
      true,
    );
  });
});

describe('videoCache', () => {
  it('baixa uma vez, serve sincronamente do cache e deduplica downloads concorrentes', async () => {
    const url = 'https://api.exemplo.com/uploads/videos/agachamento.mp4';
    expect(obterVideoEmCacheSincrono(url)).toBeNull();

    const [uri1, uri2] = await Promise.all([
      garantirVideoEmCache(url),
      garantirVideoEmCache(url),
    ]);

    expect(mockDownload).toHaveBeenCalledTimes(1);
    expect(uri1).toBeTruthy();
    expect(uri1).toBe(uri2);
    expect(uri1).toMatch(/\.mp4$/);
    expect(obterVideoEmCacheSincrono(url)).toBe(uri1);

    const uri3 = await garantirVideoEmCache(url);
    expect(uri3).toBe(uri1);
    expect(mockDownload).toHaveBeenCalledTimes(1);
  });

  it('pré-carrega apenas URLs diretas únicas e ignora YouTube/vazios', async () => {
    await preCarregarVideosTreino([
      'https://api.exemplo.com/uploads/videos/ex1.mp4',
      'https://api.exemplo.com/uploads/videos/ex1.mp4',
      'https://youtu.be/dQw4w9WgXcQ',
      null,
      undefined,
      'https://api.exemplo.com/uploads/videos/ex2.mp4',
    ]);

    expect(mockDownload).toHaveBeenCalledTimes(2);
    expect(obterVideoEmCacheSincrono('https://api.exemplo.com/uploads/videos/ex1.mp4')).toBeTruthy();
    expect(obterVideoEmCacheSincrono('https://api.exemplo.com/uploads/videos/ex2.mp4')).toBeTruthy();
  });

  it('limpa arquivo parcial em falha de download e não envenena cache', async () => {
    mockDownload.mockImplementationOnce(async (_url: string, destino: { uri: string }) => {
      mockArquivos.set(destino.uri, { size: 128 });
      throw new Error('Falha de rede');
    });

    const url = 'https://api.exemplo.com/uploads/videos/falha.mp4';
    const resultado = await garantirVideoEmCache(url);

    expect(resultado).toBeNull();
    expect(obterVideoEmCacheSincrono(url)).toBeNull();
    expect(mockArquivos.size).toBe(0);
  });

  it('invalidarVideoEmCache apaga entrada local e força novo download', async () => {
    const url = 'https://api.exemplo.com/uploads/videos/marcha.mp4';
    const uri = await garantirVideoEmCache(url);
    expect(uri).toBeTruthy();

    invalidarVideoEmCache(url);
    expect(obterVideoEmCacheSincrono(url)).toBeNull();

    await garantirVideoEmCache(url);
    expect(mockDownload).toHaveBeenCalledTimes(2);
  });
});

