import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import AppModal from '../../componentes/AppModal';
import { ALVO_TOQUE_MINIMO, RAIOS } from '../../theme/tokens';
import { escolherMensagemRotativa } from '../../utils/mensagens';
import { cores } from './cores';

type ModalFinalizarTreinoProps = {
  readonly visivel: boolean;
  readonly tipo?: 'confirmacao' | 'interrompido' | 'concluido';
  readonly percentualConcluido?: number;
  readonly onContinuar: () => void;
  readonly onEncerrar?: () => void;
};

const mensagensAte49 = [
  'Você fez menos da metade do treino de hoje. Se encerrar agora, esta sessão não contará pontos nem progresso. Se estiver cansado(a) ou com desconforto, tudo bem parar e descansar. Deseja encerrar agora?',
  'Você concluiu poucos exercícios hoje. Encerrando agora, esta sessão não somará pontos. Respeite o seu corpo: se precisar parar, você pode tentar de novo depois. Deseja finalizar agora?',
];

const mensagensDe50A95 = [
  'Falta pouco para completar todos os exercícios de hoje. Tem certeza de que quer finalizar o treino agora?',
  'Fique só mais alguns minutos, falta pouco! Você tem certeza de que quer finalizar o treino agora?',
  'Finalizando o treino agora, você não fará todos os exercícios de hoje. Quer finalizar mesmo assim?',
  'Que tal ficar mais alguns minutos para finalizar a sessão de hoje? Falta pouco!',
];

const mensagensInterrompido = [
  'Você se exercitou mais um dia! Parabéns! Te vejo no próximo treino!',
  'Que bom que você se movimentou um pouco hoje! Te espero no próximo treino!',
  'Bom te ver por aqui! Vamos continuar com os exercícios essa semana? Te espero no próximo treino!',
];

const mensagensConcluido = [
  'Mais um dia fazendo exercícios, mais um dia vivendo melhor! Parabéns!',
  'Excelente treino! Parabéns pela dedicação com a sua saúde e a sua vida!',
  'Parabéns por mais um treino concluído! Você está cada dia melhor!',
  'Uhuuuul! Você completou mais um treino! Parabéns!',
];

function mensagemConfirmacao(percentualConcluido: number): string {
  if (percentualConcluido < 50) {
    return escolherMensagemRotativa('treino-finalizar-ate49', mensagensAte49);
  }
  return escolherMensagemRotativa('treino-finalizar-50a95', mensagensDe50A95);
}

export default function ModalFinalizarTreino({
  visivel,
  tipo = 'confirmacao',
  percentualConcluido = 0,
  onContinuar,
  onEncerrar,
}: ModalFinalizarTreinoProps) {
  const [mensagem, setMensagem] = React.useState('');

  React.useEffect(() => {
    if (!visivel) {
      return;
    }

    if (tipo === 'concluido') {
      setMensagem(escolherMensagemRotativa('treino-concluido', mensagensConcluido));
      return;
    }

    if (tipo === 'interrompido') {
      setMensagem(escolherMensagemRotativa('treino-interrompido', mensagensInterrompido));
      return;
    }

    setMensagem(mensagemConfirmacao(percentualConcluido));
  }, [percentualConcluido, tipo, visivel]);

  const ehMensagemFinal = tipo === 'interrompido' || tipo === 'concluido';
  const titulo =
    tipo === 'concluido'
      ? 'Treino concluído'
      : tipo === 'interrompido'
        ? 'Treino finalizado'
        : 'Finalizar treino';

  return (
    <AppModal
      visivel={visivel}
      onFechar={ehMensagemFinal ? onContinuar : onContinuar}
      fecharAoTocarFundo={!ehMensagemFinal}
    >
      <Text style={styles.titulo} accessibilityRole="header">
        {titulo}
      </Text>
      <Text style={styles.corpo}>{mensagem}</Text>

      {ehMensagemFinal ? (
        <Pressable
          style={({ pressed }) => [styles.botaoMensagemFinal, pressed && styles.pressionado]}
          onPress={onContinuar}
          accessibilityRole="button"
          accessibilityLabel="Continuar"
        >
          <Text style={styles.textoMensagemFinal}>Continuar</Text>
        </Pressable>
      ) : (
        <View style={styles.botoes}>
          <Pressable
            style={({ pressed }) => [styles.botaoContinuar, pressed && styles.pressionado]}
            onPress={onContinuar}
            accessibilityRole="button"
            accessibilityLabel="Retomar treino"
          >
            <Text style={styles.textoContinuar}>Retomar treino</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.botaoEncerrar, pressed && styles.pressionado]}
            onPress={onEncerrar}
            accessibilityRole="button"
            accessibilityLabel="Confirmar encerramento do treino"
          >
            <Text style={styles.textoEncerrar}>Finalizar treino</Text>
          </Pressable>
        </View>
      )}
    </AppModal>
  );
}

const styles = StyleSheet.create({
  titulo: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '800',
    color: cores.texto,
    marginBottom: 10,
  },
  corpo: {
    fontSize: 16,
    lineHeight: 23,
    color: cores.textoSecundario,
    marginBottom: 22,
  },
  botoes: {
    flexDirection: 'row',
    gap: 10,
  },
  botaoContinuar: {
    flex: 1,
    minHeight: ALVO_TOQUE_MINIMO,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: RAIOS.pequeno,
    borderWidth: 1.5,
    borderColor: cores.borda,
    backgroundColor: cores.cartao,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoContinuar: {
    fontSize: 15,
    fontWeight: '700',
    color: cores.texto,
    textAlign: 'center',
  },
  botaoEncerrar: {
    flex: 1,
    minHeight: ALVO_TOQUE_MINIMO,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: RAIOS.pequeno,
    backgroundColor: cores.vermelho,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoEncerrar: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
    textAlign: 'center',
  },
  botaoMensagemFinal: {
    minHeight: ALVO_TOQUE_MINIMO,
    paddingVertical: 12,
    borderRadius: RAIOS.pequeno,
    backgroundColor: cores.azul,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoMensagemFinal: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
  },
  pressionado: {
    opacity: 0.82,
  },
});
