import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ALVO_TOQUE_MINIMO, CORES, RAIOS } from '../theme/tokens';
import type { GeneroAvatar } from '../types/perfil';
import { formatarDuracaoEstimada } from '../utils/treino';
import AvatarImagem from './AvatarImagem';

type TelaInstrucaoProps = {
  readonly avatarGenero: GeneroAvatar | null;
  readonly primaryLabel: string;
  readonly materiais: string[];
  readonly nomeTreino: string;
  readonly quantidadeExercicios: number;
  readonly duracaoTotalSegundos: number;
  readonly disabled?: boolean;
  readonly onBackPress?: () => void;
  readonly onPrimaryPress?: () => void;
};

export default function TelaInstrucao({
  avatarGenero,
  primaryLabel,
  materiais,
  nomeTreino,
  quantidadeExercicios,
  duracaoTotalSegundos,
  disabled = false,
  onBackPress,
  onPrimaryPress,
}: TelaInstrucaoProps) {
  const materiaisUnicos = React.useMemo(
    () => Array.from(new Set(materiais.map((m) => m.trim()).filter(Boolean))),
    [materiais],
  );

  const tituloHeader = React.useMemo(
    () => nomeTreino.trim() || 'Treino do dia',
    [nomeTreino],
  );

  const subtituloHeader = `${quantidadeExercicios} ${
    quantidadeExercicios === 1 ? 'exercício' : 'exercícios'
  } · ${formatarDuracaoEstimada(duracaoTotalSegundos)}`;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          {onBackPress ? (
            <Pressable
              onPress={onBackPress}
              style={({ pressed }) => [styles.backButton, pressed && styles.pressionado]}
              accessibilityRole="button"
              accessibilityLabel="Voltar para o início"
            >
              <MaterialCommunityIcons name="arrow-left" size={26} color="#ffffff" />
            </Pressable>
          ) : null}
          <Text style={styles.headerTag}>Preparação do treino</Text>
        </View>
        <Text style={styles.screenTitle} numberOfLines={2} accessibilityRole="header">
          {tituloHeader}
        </Text>
        <Text style={styles.screenSubtitle}>{subtituloHeader}</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.body}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.avatarWrap}>
          <AvatarImagem genero={avatarGenero} modo="rosto" tamanho={96} style={styles.avatarBorda} />
        </View>

        <View style={styles.messageCard}>
          <Text style={styles.introText}>
            Hora do treino! Separe os materiais abaixo e, quando estiver pronto(a), toque em{' '}
            <Text style={styles.introTextBold}>{primaryLabel}</Text>.
          </Text>

          <View style={styles.separador} />

          <Text style={styles.materiaisTitulo}>Materiais necessários</Text>
          {materiaisUnicos.length === 0 ? (
            <Text style={styles.vazioTexto}>Nenhum material específico para este treino.</Text>
          ) : (
            <View style={styles.materiaisLista}>
              {materiaisUnicos.map((material, index) => (
                <View key={`${material}-${index}`} style={styles.materialItem}>
                  <MaterialCommunityIcons
                    name="check-circle-outline"
                    size={24}
                    color={CORES.primaria}
                    style={styles.materialIcone}
                  />
                  <Text style={styles.materialTexto}>{material}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.primaryButton,
            disabled && styles.primaryButtonDisabled,
            pressed && !disabled && styles.pressionado,
          ]}
          onPress={onPrimaryPress}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={primaryLabel}
          accessibilityState={{ disabled }}
        >
          <MaterialCommunityIcons
            name="play"
            size={22}
            color={disabled ? CORES.desabilitadoTexto : '#ffffff'}
          />
          <Text style={[styles.primaryButtonText, disabled && styles.primaryButtonTextDisabled]}>
            {primaryLabel}
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    backgroundColor: CORES.fundoPagina,
  },
  header: {
    backgroundColor: CORES.primaria,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 22,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  backButton: {
    width: ALVO_TOQUE_MINIMO,
    height: ALVO_TOQUE_MINIMO,
    marginLeft: -10,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTag: {
    color: 'rgba(255,255,255,0.92)',
    fontSize: 15,
    fontWeight: '600',
  },
  screenTitle: {
    color: '#ffffff',
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
  },
  screenSubtitle: {
    color: '#ffffff',
    marginTop: 6,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  scroll: {
    flex: 1,
  },
  body: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 24,
    gap: 18,
  },
  avatarWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarBorda: {
    borderWidth: 3,
    borderColor: CORES.primaria,
  },
  messageCard: {
    width: '100%',
    borderRadius: RAIOS.grande,
    borderWidth: 1,
    borderColor: CORES.borda,
    backgroundColor: CORES.fundoBranco,
    padding: 18,
  },
  introText: {
    color: CORES.textoSecundario,
    fontSize: 19,
    lineHeight: 27,
    textAlign: 'center',
  },
  introTextBold: {
    fontWeight: '800',
    color: CORES.textoPrincipal,
  },
  separador: {
    height: 1,
    backgroundColor: CORES.borda,
    marginVertical: 14,
  },
  materiaisTitulo: {
    fontSize: 21,
    lineHeight: 27,
    fontWeight: '800',
    color: CORES.textoPrincipal,
    marginBottom: 12,
  },
  vazioTexto: {
    fontSize: 19,
    lineHeight: 27,
    color: CORES.textoSecundario,
  },
  materiaisLista: {
    gap: 12,
  },
  materialItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  materialIcone: {
    marginTop: 2,
  },
  materialTexto: {
    flex: 1,
    fontSize: 19,
    lineHeight: 27,
    color: CORES.textoPrincipal,
    fontWeight: '500',
  },
  primaryButton: {
    width: '100%',
    minHeight: 56,
    borderRadius: RAIOS.pilula,
    paddingHorizontal: 24,
    paddingVertical: 14,
    backgroundColor: CORES.sucesso,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  primaryButtonDisabled: {
    backgroundColor: CORES.desabilitadoFundo,
  },
  primaryButtonText: {
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '800',
    color: '#ffffff',
  },
  primaryButtonTextDisabled: {
    color: CORES.desabilitadoTexto,
  },
  pressionado: {
    opacity: 0.82,
  },
});
