import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

import { CORES } from '../theme/tokens';
import { registrarTokenPush, removerTokenPush } from './treinoService';

/**
 * Registro do token Expo Push Notifications no backend (push "fora do app",
 * para o lembrete padrão, o lembrete repetido e o lembrete semanal).
 *
 * O módulo nativo só é carregado sob demanda. Import estático no arranque fecha
 * o app no Expo Go / quando o nativo não está ligado.
 *
 * Em builds standalone Android (Play Store), requer `android.googleServicesFile`
 * (google-services.json do Firebase) configurado no app.json / EAS Credentials.
 */

type ModuloNotificacoes = typeof import('expo-notifications');

function avisarDev(mensagem: string, detalhe?: unknown): void {
  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    console.warn(mensagem, detalhe ?? '');
  }
}

async function carregarNotificacoes(): Promise<ModuloNotificacoes | null> {
  try {
    return await import('expo-notifications');
  } catch {
    return null;
  }
}

async function configurarCanalAndroid(Notifications: ModuloNotificacoes): Promise<void> {
  if (Platform.OS !== 'android') {
    return;
  }
  await Notifications.setNotificationChannelAsync('lembretes-treino', {
    name: 'Lembretes de treino',
    importance: Notifications.AndroidImportance.DEFAULT,
    vibrationPattern: [0, 200, 200, 200],
    lightColor: CORES.primaria,
  });
}

function obterProjectId(): string | null {
  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId ?? null;
  return typeof projectId === 'string' && projectId.length > 0 ? projectId : null;
}

/**
 * Escuta toques do usuário em notificações push para abrir a aba adequada no app.
 * Retorna uma função de limpeza para desmontagem.
 */
export function ouvirRespostaNotificacao(aoTocarNotificacao: () => void): () => void {
  let cancelado = false;
  let removerAssinatura: (() => void) | null = null;

  void (async () => {
    const Notifications = await carregarNotificacoes();
    if (!Notifications || cancelado) {
      return;
    }
    try {
      const assinatura = Notifications.addNotificationResponseReceivedListener(() => {
        aoTocarNotificacao();
      });
      removerAssinatura = () => assinatura.remove();
    } catch {
      // Ambiente sem suporte nativo a listener de notificação.
    }
  })();

  return () => {
    cancelado = true;
    removerAssinatura?.();
  };
}

/**
 * Solicita permissão, obtém o token Expo Push do dispositivo e registra no
 * backend para o participante logado.
 */
export async function registrarNotificacoesPush(participanteId: number): Promise<void> {
  try {
    if (!Device.isDevice) {
      return;
    }

    const projectId = obterProjectId();
    if (!projectId) {
      avisarDev(
        '[pushNotifications] Projeto sem "extra.eas.projectId" configurado (rode "eas init").',
      );
      return;
    }

    const Notifications = await carregarNotificacoes();
    if (!Notifications) {
      return;
    }

    try {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowAlert: true,
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
        }),
      });
    } catch {
      return;
    }

    await configurarCanalAndroid(Notifications);

    const permissaoAtual = await Notifications.getPermissionsAsync();
    let status = permissaoAtual.status;

    if (status !== 'granted') {
      const solicitacao = await Notifications.requestPermissionsAsync();
      status = solicitacao.status;
    }

    if (status !== 'granted') {
      return;
    }

    const { data: expoPushToken } = await Notifications.getExpoPushTokenAsync({ projectId });

    if (expoPushToken) {
      await registrarTokenPush(participanteId, expoPushToken);
    }
  } catch (error) {
    avisarDev(
      '[pushNotifications] Não foi possível registrar o token de notificações:',
      error instanceof Error ? error.message : error,
    );
  }
}

/** Remove o token do backend (chamado no logout, para não notificar a conta errada no mesmo aparelho). */
export async function removerNotificacoesPush(participanteId: number): Promise<void> {
  try {
    await removerTokenPush(participanteId);
  } catch (error) {
    avisarDev(
      '[pushNotifications] Não foi possível remover o token de notificações:',
      error instanceof Error ? error.message : error,
    );
  }
}
