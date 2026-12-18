import React from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Video, ResizeMode } from 'expo-av';
import { WebView } from 'react-native-webview';

import {
  garantirVideoEmCache,
  invalidarVideoEmCache,
  obterVideoEmCacheSincrono,
} from '../../services/videoCache';
import { CORES } from '../../theme/tokens';
import { extrairYouTubeVideoId, normalizarVideoUrl } from '../../utils/videoUrl';

type ExercicioMidiaProps = {
  readonly videoUrl?: string;
  readonly duracaoTotalSegundos?: number;
  readonly isPaused?: boolean;
  /** Velocidade de reprodução cadastrada no exercício (1 = original). */
  readonly velocidade?: number;
};

function gerarHtmlYouTubeControlado(
  videoId: string,
  taxaReproducao: number,
  iniciarPausado: boolean,
): string {
  const taxaSegura = Number.isFinite(taxaReproducao) && taxaReproducao > 0 ? taxaReproducao : 1;
  return `<!DOCTYPE html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0" />
    <style>
      html, body, #player { margin: 0; padding: 0; width: 100%; height: 100%; background: #3b3b3b; overflow: hidden; }
    </style>
  </head>
  <body>
    <div id="player"></div>
    <script src="https://www.youtube.com/iframe_api"></script>
    <script>
      var player = null;
      var taxaDesejada = ${taxaSegura};
      var pausadoDesejado = ${iniciarPausado ? 'true' : 'false'};
      function aplicarEstado() {
        if (!player || typeof player.setPlaybackRate !== 'function') return;
        try {
          player.setPlaybackRate(taxaDesejada);
          if (pausadoDesejado) { player.pauseVideo(); } else { player.playVideo(); }
        } catch (e) {}
      }
      function onYouTubeIframeAPIReady() {
        player = new YT.Player('player', {
          videoId: '${videoId}',
          playerVars: {
            playsinline: 1,
            controls: 0,
            loop: 1,
            playlist: '${videoId}',
            autoplay: ${iniciarPausado ? 0 : 1},
            mute: 1,
            rel: 0
          },
          events: {
            onReady: function () { aplicarEstado(); },
            onStateChange: function (e) {
              if (e.data === YT.PlayerState.ENDED && !pausadoDesejado) {
                player.playVideo();
              }
            }
          }
        });
      }
      window.__merakiAtualizarPlayer = function (pausado, taxa) {
        pausadoDesejado = Boolean(pausado);
        taxaDesejada = Number(taxa) > 0 ? Number(taxa) : 1;
        aplicarEstado();
      };
    </script>
  </body>
</html>`;
}

function urlPermitidaNaWebView(request: { readonly url: string }): boolean {
  const url = request.url;
  if (url === 'about:blank') {
    return true;
  }
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'www.youtube.com' ||
      host === 'www.youtube-nocookie.com' ||
      host === 'youtube.com' ||
      host === 's.ytimg.com'
    );
  } catch {
    return false;
  }
}

export default function ExercicioMidia({
  videoUrl,
  duracaoTotalSegundos,
  isPaused = false,
  velocidade,
}: ExercicioMidiaProps): React.ReactElement {
  const taxaReproducao = typeof velocidade === 'number' && velocidade > 0 ? velocidade : 1;
  const [erroVideo, setErroVideo] = React.useState(false);
  const [videoPronto, setVideoPronto] = React.useState(false);
  const [chaveRecarga, setChaveRecarga] = React.useState(0);

  const youtubeVideoId = videoUrl ? extrairYouTubeVideoId(videoUrl) : null;
  const isYouTube = youtubeVideoId !== null;
  const shouldLoopVideo =
    typeof duracaoTotalSegundos === 'number' ? duracaoTotalSegundos > 0 && !isPaused : !isPaused;
  const urlRemota = videoUrl
    ? isYouTube
      ? `https://www.youtube.com/embed/${youtubeVideoId}?playsinline=1&controls=0&loop=1&playlist=${youtubeVideoId}&autoplay=1&mute=1&enablejsapi=1`
      : normalizarVideoUrl(videoUrl)
    : undefined;

  const usaCacheNativo = Platform.OS !== 'web' && !isYouTube && Boolean(urlRemota);
  const [uriLocalResolvida, setUriLocalResolvida] = React.useState<string | null>(() =>
    usaCacheNativo ? obterVideoEmCacheSincrono(videoUrl) : null,
  );
  const [aguardandoCache, setAguardandoCache] = React.useState<boolean>(
    () => usaCacheNativo && obterVideoEmCacheSincrono(videoUrl) === null,
  );
  const [forcarRemoto, setForcarRemoto] = React.useState(false);

  const nativeVideoRef = React.useRef<Video | null>(null);
  const webVideoRef = React.useRef<HTMLVideoElement | null>(null);
  const webViewRef = React.useRef<WebView | null>(null);
  const webIframeRef = React.useRef<HTMLIFrameElement | null>(null);

  React.useEffect(() => {
    setErroVideo(false);
    setVideoPronto(false);
    setForcarRemoto(false);

    if (!usaCacheNativo || !videoUrl) {
      setUriLocalResolvida(null);
      setAguardandoCache(false);
      return;
    }

    const imediato = obterVideoEmCacheSincrono(videoUrl);
    if (imediato) {
      setUriLocalResolvida(imediato);
      setAguardandoCache(false);
      return;
    }

    let ativo = true;
    setUriLocalResolvida(null);
    setAguardandoCache(true);

    void garantirVideoEmCache(videoUrl).then((localUri) => {
      if (!ativo) {
        return;
      }
      setUriLocalResolvida(localUri);
      setAguardandoCache(false);
    });

    return () => {
      ativo = false;
    };
  }, [chaveRecarga, usaCacheNativo, videoUrl]);

  const uriEfetiva = forcarRemoto ? urlRemota : (uriLocalResolvida ?? urlRemota);

  const htmlYouTube = React.useMemo(
    () =>
      youtubeVideoId ? gerarHtmlYouTubeControlado(youtubeVideoId, taxaReproducao, isPaused) : null,
    // Mantemos o HTML estável por vídeo; mudanças de pausa/velocidade vão via injectJavaScript.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [youtubeVideoId, chaveRecarga],
  );

  React.useEffect(() => {
    if (!videoUrl || aguardandoCache) {
      return;
    }

    if (isYouTube) {
      if (Platform.OS === 'web') {
        const alvo = webIframeRef.current?.contentWindow;
        if (alvo) {
          alvo.postMessage(
            JSON.stringify({ event: 'command', func: 'setPlaybackRate', args: [taxaReproducao] }),
            '*',
          );
          alvo.postMessage(
            JSON.stringify({
              event: 'command',
              func: isPaused ? 'pauseVideo' : 'playVideo',
              args: [],
            }),
            '*',
          );
        }
      } else {
        webViewRef.current?.injectJavaScript(
          `window.__merakiAtualizarPlayer && window.__merakiAtualizarPlayer(${isPaused ? 'true' : 'false'}, ${taxaReproducao}); true;`,
        );
      }
      return;
    }

    if (isPaused) {
      nativeVideoRef.current?.pauseAsync().catch(() => {});
      webVideoRef.current?.pause();
      return;
    }

    nativeVideoRef.current?.playAsync().catch(() => {});
    webVideoRef.current?.play().catch(() => {});
  }, [aguardandoCache, isPaused, isYouTube, taxaReproducao, uriEfetiva, videoUrl]);

  const aplicarVelocidadeWeb = React.useCallback(() => {
    const elemento = webVideoRef.current;
    if (elemento) {
      elemento.defaultPlaybackRate = taxaReproducao;
      elemento.playbackRate = taxaReproducao;
    }
  }, [taxaReproducao]);

  React.useEffect(() => {
    aplicarVelocidadeWeb();
  }, [aplicarVelocidadeWeb, uriEfetiva]);

  const handleErroVideoNativo = (): void => {
    if (uriLocalResolvida && !forcarRemoto && urlRemota) {
      invalidarVideoEmCache(videoUrl);
      setUriLocalResolvida(null);
      setForcarRemoto(true);
      setVideoPronto(false);
      return;
    }
    setErroVideo(true);
  };

  const recarregarVideo = (): void => {
    invalidarVideoEmCache(videoUrl);
    setErroVideo(false);
    setVideoPronto(false);
    setForcarRemoto(false);
    setChaveRecarga((atual) => atual + 1);
  };

  const mostrarCarregando = Boolean(uriEfetiva) && !erroVideo && (aguardandoCache || !videoPronto);

  return (
    <View style={styles.container}>
      {uriEfetiva && !erroVideo ? (
        aguardandoCache ? null : isYouTube ? (
          Platform.OS === 'web' ? (
            <iframe
              key={chaveRecarga}
              ref={webIframeRef}
              title="Vídeo demonstrativo do exercício"
              src={uriEfetiva}
              style={estiloVideoWeb}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              onLoad={() => setVideoPronto(true)}
            />
          ) : (
            <WebView
              key={chaveRecarga}
              ref={webViewRef}
              source={{
                html: htmlYouTube ?? '',
                baseUrl: 'https://www.youtube.com',
              }}
              style={styles.video}
              javaScriptEnabled
              domStorageEnabled
              allowsFullscreenVideo
              mediaPlaybackRequiresUserAction={false}
              originWhitelist={['https://*', 'about:blank']}
              onShouldStartLoadWithRequest={urlPermitidaNaWebView}
              onLoadEnd={() => setVideoPronto(true)}
              onError={() => setErroVideo(true)}
            />
          )
        ) : Platform.OS === 'web' ? (
          <video
            key={chaveRecarga}
            ref={webVideoRef}
            playsInline
            muted
            preload="auto"
            autoPlay={!isPaused}
            loop={shouldLoopVideo}
            src={uriEfetiva}
            style={estiloVideoWeb}
            onLoadedMetadata={aplicarVelocidadeWeb}
            onCanPlay={() => setVideoPronto(true)}
            onError={() => setErroVideo(true)}
          />
        ) : (
          <Video
            key={`${chaveRecarga}-${uriEfetiva}`}
            ref={nativeVideoRef}
            source={{ uri: uriEfetiva }}
            style={styles.video}
            resizeMode={ResizeMode.CONTAIN}
            shouldPlay={!isPaused}
            isLooping={shouldLoopVideo}
            rate={taxaReproducao}
            shouldCorrectPitch
            onLoad={() => setVideoPronto(true)}
            onReadyForDisplay={() => setVideoPronto(true)}
            onError={handleErroVideoNativo}
          />
        )
      ) : (
        <View style={styles.placeholder}>
          <Text style={styles.placeholderText}>
            {erroVideo
              ? 'Não foi possível carregar o vídeo deste exercício.'
              : 'Vídeo demonstrativo indisponível.'}
          </Text>
          {erroVideo && urlRemota ? (
            <Pressable
              style={({ pressed }) => [styles.botaoRecarregar, pressed && styles.pressionado]}
              onPress={recarregarVideo}
              accessibilityRole="button"
              accessibilityLabel="Recarregar vídeo"
            >
              <Text style={styles.botaoRecarregarTexto}>Recarregar vídeo</Text>
            </Pressable>
          ) : null}
        </View>
      )}

      {mostrarCarregando ? (
        <View style={styles.carregandoOverlay} pointerEvents="none" accessibilityRole="progressbar">
          <ActivityIndicator size="large" color="#ffffff" />
          <Text style={styles.carregandoTexto}>Carregando vídeo...</Text>
        </View>
      ) : null}
    </View>
  );
}

const estiloVideoWeb: React.CSSProperties = {
  width: '100%',
  height: '100%',
  objectFit: 'contain',
  display: 'block',
  border: 'none',
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    minHeight: 0,
    borderRadius: 18,
    backgroundColor: '#3b3b3b',
    overflow: 'hidden',
  },
  video: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    gap: 14,
  },
  placeholderText: {
    color: '#ffffff',
    fontSize: 16,
    lineHeight: 22,
    textAlign: 'center',
    fontWeight: '600',
  },
  carregandoOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(59, 59, 59, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  carregandoTexto: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '600',
  },
  botaoRecarregar: {
    minHeight: 44,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 22,
    backgroundColor: CORES.primaria,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botaoRecarregarTexto: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  pressionado: {
    opacity: 0.82,
  },
});
