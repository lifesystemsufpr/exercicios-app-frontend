import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { CORES, RAIOS } from '../../theme/tokens';
import { NOMES_MESES } from '../../utils/datas';

const DIAS_SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'] as const;

function gerarCelulas(mes: number, ano: number): (number | null)[] {
  const primeiroDiaSemana = new Date(ano, mes - 1, 1).getDay();
  const totalDias = new Date(ano, mes, 0).getDate();
  const celulas: (number | null)[] = Array.from({ length: primeiroDiaSemana }, () => null);
  for (let dia = 1; dia <= totalDias; dia += 1) {
    celulas.push(dia);
  }
  return celulas;
}

type CalendarioMensalProps = {
  readonly mes: number;
  readonly ano: number;
  readonly hoje: Date;
  readonly diasComTreino: readonly number[];
  readonly diaSelecionado: number | null;
  readonly carregando: boolean;
  readonly erroMes: string | null;
  readonly onMesAnterior: () => void;
  readonly onProximoMes: () => void;
  readonly onSelecionarDia: (dia: number) => void;
};

export default function CalendarioMensal({
  mes,
  ano,
  hoje,
  diasComTreino,
  diaSelecionado,
  carregando,
  erroMes,
  onMesAnterior,
  onProximoMes,
  onSelecionarDia,
}: CalendarioMensalProps): React.ReactElement {
  const celulas = React.useMemo(() => gerarCelulas(mes, ano), [mes, ano]);
  const diasComTreinoSet = React.useMemo(() => new Set(diasComTreino), [diasComTreino]);
  const ehMesAtual = mes === hoje.getMonth() + 1 && ano === hoje.getFullYear();

  return (
    <View style={styles.calendarioCard}>
      <View style={styles.calendarioHeader}>
        <Pressable
          onPress={onMesAnterior}
          disabled={carregando}
          style={({ pressed }) => [styles.setaBotao, pressed && styles.setaPressionada]}
          accessibilityRole="button"
          accessibilityLabel="Mês anterior"
        >
          <MaterialCommunityIcons name="chevron-left" size={28} color={CORES.textoPrincipal} />
        </Pressable>

        <Text style={styles.calendarioTitulo}>
          {NOMES_MESES[mes - 1]} de {ano}
        </Text>

        <Pressable
          onPress={onProximoMes}
          disabled={carregando}
          style={({ pressed }) => [styles.setaBotao, pressed && styles.setaPressionada]}
          accessibilityRole="button"
          accessibilityLabel="Próximo mês"
        >
          <MaterialCommunityIcons name="chevron-right" size={28} color={CORES.textoPrincipal} />
        </Pressable>
      </View>

      {erroMes ? (
        <Text style={styles.erroMes} accessibilityRole="alert">
          {erroMes}
        </Text>
      ) : null}

      <View style={styles.diasSemanaRow}>
        {DIAS_SEMANA.map((letra, index) => (
          <Text key={`${letra}-${index}`} style={styles.diaSemanaTexto}>
            {letra}
          </Text>
        ))}
      </View>

      {carregando ? (
        <View style={styles.mesCarregandoContainer}>
          <ActivityIndicator size="small" color={CORES.primaria} />
        </View>
      ) : (
        <View style={styles.diasGrid}>
          {celulas.map((dia, index) => {
            if (dia === null) {
              return <View key={`vazio-${index}`} style={styles.diaCelula} />;
            }

            const ehHoje = ehMesAtual && dia === hoje.getDate();
            const temTreino = diasComTreinoSet.has(dia);
            const estaSelecionado = temTreino && dia === diaSelecionado;

            if (!temTreino) {
              return (
                <View key={dia} style={styles.diaCelula}>
                  <View
                    style={[styles.diaBadge, ehHoje && styles.diaBadgeHojeSemTreino]}
                    accessible
                    accessibilityLabel={ehHoje ? `Dia ${dia}, hoje` : `Dia ${dia}`}
                  >
                    <Text style={[styles.diaTexto, ehHoje && styles.diaTextoHoje]}>{dia}</Text>
                  </View>
                </View>
              );
            }

            return (
              <View key={dia} style={styles.diaCelula}>
                <Pressable
                  onPress={() => onSelecionarDia(dia)}
                  accessibilityRole="button"
                  accessibilityLabel={
                    ehHoje
                      ? `Dia ${dia}, hoje, com treino realizado`
                      : `Dia ${dia}, com treino realizado`
                  }
                  accessibilityHint="Toque para ver detalhes do treino realizado"
                  accessibilityState={{ selected: estaSelecionado }}
                  style={({ pressed }) => [
                    styles.diaBadge,
                    styles.diaBadgeComTreino,
                    ehHoje && styles.diaBadgeHojeComTreino,
                    estaSelecionado && styles.diaBadgeSelecionado,
                    pressed && styles.diaPressionado,
                  ]}
                >
                  <Text
                    style={[
                      styles.diaTexto,
                      styles.diaTextoComTreino,
                      estaSelecionado && styles.diaTextoSelecionado,
                    ]}
                  >
                    {dia}
                  </Text>
                  <View style={styles.indicadorTreino}>
                    <MaterialCommunityIcons
                      name="check"
                      size={10}
                      color={estaSelecionado ? CORES.fundoBranco : CORES.sucessoTexto}
                    />
                  </View>
                </Pressable>
              </View>
            );
          })}
        </View>
      )}

      <View style={styles.legendaRow}>
        <View style={styles.legendaItem}>
          <View style={[styles.legendaPonto, styles.legendaTreino]} />
          <Text style={styles.legendaTexto}>Treino realizado</Text>
        </View>
        <View style={styles.legendaItem}>
          <View style={[styles.legendaPonto, styles.legendaHoje]} />
          <Text style={styles.legendaTexto}>Hoje</Text>
        </View>
      </View>
      <Text style={styles.legendaDica}>Toque em um dia verde para ver os detalhes do treino.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  calendarioCard: {
    borderRadius: RAIOS.medio,
    borderWidth: 1,
    borderColor: CORES.borda,
    backgroundColor: CORES.fundoBranco,
    paddingHorizontal: 10,
    paddingVertical: 12,
  },
  calendarioHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  setaBotao: {
    minWidth: 44,
    minHeight: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setaPressionada: {
    backgroundColor: CORES.primariaClara,
  },
  calendarioTitulo: {
    fontSize: 20,
    fontWeight: '700',
    color: CORES.textoPrincipal,
  },
  erroMes: {
    marginBottom: 8,
    textAlign: 'center',
    fontSize: 14,
    color: CORES.erro,
    fontWeight: '600',
  },
  diasSemanaRow: {
    flexDirection: 'row',
  },
  diaSemanaTexto: {
    flexBasis: '14.2857%',
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '700',
    color: CORES.textoSecundario,
    marginBottom: 6,
  },
  diasGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  mesCarregandoContainer: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  diaCelula: {
    flexBasis: '14.2857%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
  },
  diaBadge: {
    minWidth: 44,
    minHeight: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  diaBadgeComTreino: {
    backgroundColor: CORES.sucessoCalendario,
  },
  diaBadgeHojeSemTreino: {
    borderWidth: 2,
    borderColor: CORES.primaria,
    backgroundColor: CORES.primariaClara,
  },
  diaBadgeHojeComTreino: {
    borderWidth: 2.5,
    borderColor: CORES.primaria,
  },
  diaBadgeSelecionado: {
    backgroundColor: CORES.primaria,
    borderWidth: 2,
    borderColor: CORES.primariaEscura,
  },
  diaPressionado: {
    opacity: 0.8,
  },
  diaTexto: {
    fontSize: 16,
    color: CORES.textoPrincipal,
  },
  diaTextoHoje: {
    color: CORES.primaria,
    fontWeight: '800',
  },
  diaTextoComTreino: {
    color: CORES.sucessoTexto,
    fontWeight: '700',
  },
  diaTextoSelecionado: {
    color: CORES.fundoBranco,
    fontWeight: '800',
  },
  indicadorTreino: {
    marginTop: -2,
  },
  legendaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: CORES.borda,
  },
  legendaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendaPonto: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  legendaTreino: {
    backgroundColor: CORES.sucessoCalendario,
    borderWidth: 1,
    borderColor: CORES.sucesso,
  },
  legendaHoje: {
    backgroundColor: CORES.primariaClara,
    borderWidth: 2,
    borderColor: CORES.primaria,
  },
  legendaTexto: {
    fontSize: 14,
    fontWeight: '600',
    color: CORES.textoSecundario,
  },
  legendaDica: {
    marginTop: 6,
    textAlign: 'center',
    fontSize: 14,
    color: CORES.textoSecundario,
  },
});

