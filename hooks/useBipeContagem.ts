import { useCallback, useEffect, useRef } from 'react';
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';

const SEGUNDOS_AVISO = 3;

// Toca um bipe a cada segundo nos últimos SEGUNDOS_AVISO segundos do timer.
// Só dispara quando `remaining` muda, então pausar/retomar não repete o bipe.
// Retorna `tocarBipe` para avisos sonoros avulsos.
export function useBipeContagem(remaining: number, ativo: boolean): { tocarBipe: () => void } {
  // useAudioPlayer carrega o som e libera o player sozinho quando o componente desmonta.
  const som = useAudioPlayer(require('../assets/sons/bipe.wav'));
  const ativoRef = useRef(ativo);
  ativoRef.current = ativo;

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'duckOthers' }).catch(() => {});
  }, []);

  const tocarBipe = useCallback(() => {
    try {
      // O player não volta ao início sozinho ao terminar: reposiciona antes de tocar.
      som.seekTo(0).catch(() => {});
      som.play();
    } catch {
      // Falha ao tocar o bipe não deve interromper o treino.
    }
  }, [som]);

  useEffect(() => {
    if (!ativoRef.current || remaining < 1 || remaining > SEGUNDOS_AVISO) {
      return;
    }
    tocarBipe();
  }, [remaining, tocarBipe]);

  return { tocarBipe };
}
