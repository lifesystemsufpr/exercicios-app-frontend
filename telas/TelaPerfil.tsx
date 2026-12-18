import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import AppModal from '../componentes/AppModal';
import { buscarPerfilParticipante } from '../services/treinoService';
import { ALVO_TOQUE_MINIMO, CORES, RAIOS } from '../theme/tokens';
import type { PerfilParticipanteDTO } from '../types/perfil';
import { formatarMesAno } from '../utils/datas';
import { maskCpf } from '../utils/formatCpf';
import AvatarImagem from './AvatarImagem';

type TelaPerfilProps = {
  readonly participanteId: number;
  readonly onAlterarAvatar: () => void;
  readonly onAlterarSenha?: () => void;
  readonly onLogout: () => void;
  readonly visivel?: boolean;
};

export default function TelaPerfil({
  participanteId,
  onAlterarAvatar,
  onAlterarSenha,
  onLogout,
  visivel = true,
}: TelaPerfilProps): React.ReactElement {
  const [dados, setDados] = React.useState<PerfilParticipanteDTO | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [erro, setErro] = React.useState<string | null>(null);
  const [refreshing, setRefreshing] = React.useState(false);
  const [confirmarSairVisivel, setConfirmarSairVisivel] = React.useState(false);

  const carregar = React.useCallback(
    async (opcoes?: { forcarAtualizacao?: boolean }) => {
      try {
        setErro(null);
        const resposta = await buscarPerfilParticipante(participanteId, {
          forcarAtualizacao: opcoes?.forcarAtualizacao,
        });
        setDados(resposta);
      } catch (error) {
        setErro(error instanceof Error ? error.message : 'Erro ao carregar perfil');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [participanteId],
  );

  React.useEffect(() => {
    void carregar();
  }, [carregar]);

  const primeiraExecucao = React.useRef(true);
  React.useEffect(() => {
    if (primeiraExecucao.current) {
      primeiraExecucao.current = false;
      return;
    }
    if (visivel) {
      void carregar();
    }
  }, [carregar, visivel]);

  const onRefresh = (): void => {
    setRefreshing(true);
    void carregar({ forcarAtualizacao: true });
  };

  const tentarNovamente = (): void => {
    setLoading(true);
    setErro(null);
    void carregar({ forcarAtualizacao: true });
  };

  const confirmarLogout = (): void => {
    setConfirmarSairVisivel(false);
    onLogout();
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={CORES.primaria} />
        <Text style={styles.loadingText}>Carregando perfil...</Text>
      </View>
    );
  }

  if (erro || !dados) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorTitle}>Não foi possível abrir o perfil</Text>
        <Text style={styles.errorDescription}>
          {erro ?? 'Verifique sua conexão e tente novamente.'}
        </Text>
        <Pressable
          style={({ pressed }) => [styles.retryButton, pressed && styles.pressionado]}
          onPress={tentarNovamente}
          accessibilityRole="button"
        >
          <Text style={styles.retryButtonText}>Tentar novamente</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <>
      <ScrollView
        style={styles.page}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.headerCard}>
          <Pressable
            style={({ pressed }) => [styles.avatarWrap, pressed && styles.pressionado]}
            onPress={onAlterarAvatar}
            accessibilityRole="button"
            accessibilityLabel="Alterar avatar"
          >
            <AvatarImagem genero={dados.avatarGenero} modo="rosto" tamanho={88} />
            <View style={styles.avatarEditBadge}>
              <MaterialCommunityIcons name="pencil" size={16} color={CORES.primaria} />
            </View>
          </Pressable>
          <Text style={styles.nome} accessibilityRole="header">
            {dados.nome}
          </Text>
          <Text style={styles.nivelSubtitulo}>{dados.proximoNivel.nivelAtual}</Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <MaterialCommunityIcons
              name="dumbbell"
              size={22}
              color={CORES.primaria}
              style={styles.statIcon}
            />
            <Text style={styles.statValue}>{dados.totalTreinosConcluidos}</Text>
            <Text style={styles.statLabel}>Treinos</Text>
          </View>
          <View style={styles.statBox}>
            <MaterialCommunityIcons
              name="fire"
              size={22}
              color="#c85a00"
              style={styles.statIcon}
            />
            <Text style={styles.statValue}>{dados.proximoNivel.treinosFaltantes}</Text>
            <Text style={styles.statLabel}>Faltam p/ nível</Text>
          </View>
          <View style={styles.statBox}>
            <MaterialCommunityIcons
              name="trophy-outline"
              size={22}
              color="#9a6f00"
              style={styles.statIcon}
            />
            <Text style={styles.statValue}>{dados.pontos}</Text>
            <Text style={styles.statLabel}>Pontos</Text>
          </View>
        </View>

        <View style={styles.proximoNivelCard}>
          <View style={styles.proximoNivelIconeFundo}>
            <MaterialCommunityIcons name="medal-outline" size={24} color={CORES.primaria} />
          </View>
          <View style={styles.proximoNivelTextoWrap}>
            <Text style={styles.proximoNivelLabel}>Próximo Nível</Text>
            <Text style={styles.proximoNivelValor}>
              {dados.proximoNivel.proximoNivel ?? 'Nível máximo atingido'}
            </Text>
          </View>
        </View>

        <View style={styles.dadosCard}>
          <Text style={styles.dadosTitulo}>Dados Pessoais</Text>

          <View style={styles.dadosLinha}>
            <Text style={styles.dadosLabel}>Nome</Text>
            <Text style={styles.dadosValor}>{dados.nome}</Text>
          </View>
          <View style={styles.dadosSeparador} />

          <View style={styles.dadosLinha}>
            <Text style={styles.dadosLabel}>CPF</Text>
            <Text style={styles.dadosValor}>{maskCpf(dados.cpf)}</Text>
          </View>
          <View style={styles.dadosSeparador} />

          {dados.nomeAvatar ? (
            <>
              <View style={styles.dadosLinha}>
                <Text style={styles.dadosLabel}>Nome do avatar</Text>
                <Text style={styles.dadosValor}>{dados.nomeAvatar}</Text>
              </View>
              <View style={styles.dadosSeparador} />
            </>
          ) : null}

          <View style={styles.dadosLinha}>
            <Text style={styles.dadosLabel}>Fase</Text>
            <Text style={styles.dadosValor}>{dados.categoria}</Text>
          </View>
          <View style={styles.dadosSeparador} />

          <View style={styles.dadosLinha}>
            <Text style={styles.dadosLabel}>Membro desde</Text>
            <Text style={styles.dadosValor}>{formatarMesAno(dados.dataAdesao)}</Text>
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [styles.acaoBotao, pressed && styles.acaoBotaoPressionado]}
          onPress={onAlterarAvatar}
          accessibilityRole="button"
          accessibilityLabel="Alterar avatar"
        >
          <MaterialCommunityIcons
            name="account-edit-outline"
            size={22}
            color={CORES.textoSecundario}
          />
          <Text style={styles.acaoTexto}>Alterar Avatar</Text>
          <MaterialCommunityIcons name="chevron-right" size={22} color={CORES.textoSecundario} />
        </Pressable>

        {onAlterarSenha ? (
          <Pressable
            style={({ pressed }) => [styles.acaoBotao, pressed && styles.acaoBotaoPressionado]}
            onPress={onAlterarSenha}
            accessibilityRole="button"
            accessibilityLabel="Alterar senha"
          >
            <MaterialCommunityIcons
              name="lock-reset"
              size={22}
              color={CORES.textoSecundario}
            />
            <Text style={styles.acaoTexto}>Alterar Senha</Text>
            <MaterialCommunityIcons name="chevron-right" size={22} color={CORES.textoSecundario} />
          </Pressable>
        ) : null}

        <Pressable
          style={({ pressed }) => [styles.logoutBotao, pressed && styles.pressionado]}
          onPress={() => setConfirmarSairVisivel(true)}
          accessibilityRole="button"
          accessibilityLabel="Sair da conta"
        >
          <MaterialCommunityIcons name="logout" size={20} color={CORES.erro} />
          <Text style={styles.logoutTexto}>Sair da conta</Text>
        </Pressable>
      </ScrollView>

      <AppModal
        visivel={confirmarSairVisivel}
        onFechar={() => setConfirmarSairVisivel(false)}
        fecharAoTocarFundo
      >
        <Text style={styles.modalTitulo}>Sair da conta?</Text>
        <Text style={styles.modalTexto}>
          Você precisará informar seu CPF e sua senha novamente para entrar no aplicativo.
        </Text>
        <View style={styles.modalBotoes}>
          <Pressable
            style={({ pressed }) => [styles.modalBotaoCancelar, pressed && styles.pressionado]}
            onPress={() => setConfirmarSairVisivel(false)}
            accessibilityRole="button"
          >
            <Text style={styles.modalBotaoCancelarTexto}>Cancelar</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.modalBotaoConfirmar, pressed && styles.pressionado]}
            onPress={confirmarLogout}
            accessibilityRole="button"
          >
            <Text style={styles.modalBotaoConfirmarTexto}>Sair</Text>
          </Pressable>
        </View>
      </AppModal>
    </>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: CORES.fundoPagina,
  },
  content: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 28,
    gap: 12,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: CORES.fundoBranco,
  },
  loadingText: {
    marginTop: 10,
    color: CORES.textoSecundario,
    fontSize: 16,
  },
  errorTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: CORES.textoPrincipal,
    marginBottom: 8,
    textAlign: 'center',
  },
  errorDescription: {
    textAlign: 'center',
    color: CORES.textoSecundario,
    fontSize: 16,
    lineHeight: 22,
  },
  retryButton: {
    marginTop: 20,
    minHeight: ALVO_TOQUE_MINIMO,
    justifyContent: 'center',
    paddingHorizontal: 24,
    borderRadius: 24,
    backgroundColor: CORES.primaria,
  },
  retryButtonText: {
    color: CORES.fundoBranco,
    fontSize: 16,
    fontWeight: '700',
  },
  headerCard: {
    alignItems: 'center',
    paddingVertical: 18,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: CORES.primariaClara,
  },
  avatarWrap: {
    borderRadius: 47,
    borderWidth: 3,
    borderColor: CORES.primaria,
    marginBottom: 10,
  },
  avatarEditBadge: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: CORES.fundoBranco,
    borderWidth: 1.5,
    borderColor: CORES.primariaBorda,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nome: {
    fontSize: 20,
    lineHeight: 25,
    fontWeight: '800',
    color: CORES.textoPrincipal,
    textAlign: 'center',
  },
  nivelSubtitulo: {
    marginTop: 4,
    fontSize: 15,
    fontWeight: '600',
    color: CORES.textoSecundario,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 6,
    borderRadius: RAIOS.medio,
    borderWidth: 1,
    borderColor: CORES.borda,
    backgroundColor: CORES.fundoBranco,
  },
  statIcon: {
    marginBottom: 4,
  },
  statValue: {
    fontSize: 19,
    lineHeight: 24,
    fontWeight: '800',
    color: CORES.textoPrincipal,
  },
  statLabel: {
    marginTop: 2,
    fontSize: 14,
    lineHeight: 18,
    textAlign: 'center',
    color: CORES.textoSecundario,
  },
  proximoNivelCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: RAIOS.medio,
    borderWidth: 1,
    borderColor: CORES.borda,
    backgroundColor: CORES.fundoBranco,
  },
  proximoNivelIconeFundo: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: CORES.primariaClara,
    alignItems: 'center',
    justifyContent: 'center',
  },
  proximoNivelTextoWrap: {
    flex: 1,
  },
  proximoNivelLabel: {
    fontSize: 14,
    color: CORES.textoSecundario,
  },
  proximoNivelValor: {
    marginTop: 2,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
    color: CORES.textoPrincipal,
  },
  dadosCard: {
    borderRadius: RAIOS.medio,
    borderWidth: 1,
    borderColor: CORES.borda,
    backgroundColor: CORES.fundoBranco,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  dadosTitulo: {
    fontSize: 17,
    fontWeight: '700',
    color: CORES.textoPrincipal,
    marginBottom: 8,
  },
  dadosLinha: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  dadosLabel: {
    fontSize: 15,
    color: CORES.textoSecundario,
  },
  dadosValor: {
    flex: 1,
    flexShrink: 1,
    textAlign: 'right',
    fontSize: 15,
    fontWeight: '600',
    color: CORES.textoPrincipal,
  },
  dadosSeparador: {
    height: 1,
    backgroundColor: CORES.trilha,
  },
  acaoBotao: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: ALVO_TOQUE_MINIMO + 4,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: RAIOS.medio,
    borderWidth: 1,
    borderColor: CORES.borda,
    backgroundColor: CORES.fundoBranco,
  },
  acaoBotaoPressionado: {
    backgroundColor: CORES.primariaClara,
  },
  acaoTexto: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: CORES.textoPrincipal,
  },
  logoutBotao: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: ALVO_TOQUE_MINIMO + 4,
    paddingVertical: 12,
    borderRadius: RAIOS.medio,
    borderWidth: 1,
    borderColor: CORES.erroBorda,
    backgroundColor: CORES.erroFundo,
  },
  logoutTexto: {
    fontSize: 16,
    fontWeight: '700',
    color: CORES.erro,
  },
  modalTitulo: {
    fontSize: 21,
    fontWeight: '800',
    color: CORES.textoPrincipal,
    marginBottom: 8,
  },
  modalTexto: {
    fontSize: 16,
    lineHeight: 23,
    color: CORES.textoSecundario,
    marginBottom: 20,
  },
  modalBotoes: {
    flexDirection: 'row',
    gap: 10,
  },
  modalBotaoCancelar: {
    flex: 1,
    minHeight: ALVO_TOQUE_MINIMO,
    borderRadius: RAIOS.pequeno,
    borderWidth: 1.5,
    borderColor: CORES.bordaForte,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBotaoCancelarTexto: {
    fontSize: 16,
    fontWeight: '700',
    color: CORES.textoPrincipal,
  },
  modalBotaoConfirmar: {
    flex: 1,
    minHeight: ALVO_TOQUE_MINIMO,
    borderRadius: RAIOS.pequeno,
    backgroundColor: CORES.erro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBotaoConfirmarTexto: {
    fontSize: 16,
    fontWeight: '700',
    color: CORES.fundoBranco,
  },
  pressionado: {
    opacity: 0.85,
  },
});
