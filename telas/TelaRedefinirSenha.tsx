import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextStyle,
} from 'react-native';

import { ALVO_TOQUE_MINIMO, CORES } from '../theme/tokens';
import { cpfValido, formatCpf } from '../utils/formatCpf';
import { dataNascimentoParaIso, formatDataNascimento } from '../utils/formatDataNascimento';
import { comportamentoTeclado, useEncolherTipografia } from '../utils/layoutTela';

type TelaRedefinirSenhaProps = {
  readonly onSolicitarCodigo?: (cpf: string, dataNascimento: string) => Promise<void>;
  readonly onConfirmarCodigo?: (
    cpf: string,
    novaSenha: string,
    confirmacaoSenha: string,
    codigo: string,
  ) => Promise<void>;
  readonly onBackPress?: () => void;
  readonly isSubmitting?: boolean;
  readonly errorMessage?: string | null;
  readonly onClearError?: () => void;
};

type CampoFoco = 'cpf' | 'nascimento' | 'novaSenha' | 'confirmarSenha' | null;

const REGRA_SENHA_MENSAGEM = 'A senha deve ter pelo menos 8 caracteres, com letras e números.';

function senhaAtendeRegra(senha: string): boolean {
  return senha.length >= 8 && /[a-zA-Z]/.test(senha) && /[0-9]/.test(senha);
}

if (
  Platform.OS === 'web' &&
  typeof document !== 'undefined' &&
  !document.getElementById('estilos-campo-senha')
) {
  const estilo = document.createElement('style');
  estilo.id = 'estilos-campo-senha';
  estilo.textContent = 'input::-ms-reveal, input::-ms-clear { display: none; }';
  document.head.appendChild(estilo);
}

const semContornoWeb =
  Platform.OS === 'web' ? ({ outlineStyle: 'none' } as unknown as TextStyle) : null;

export default function TelaRedefinirSenha({
  onSolicitarCodigo,
  onConfirmarCodigo,
  onBackPress,
  isSubmitting,
  errorMessage,
  onClearError,
}: TelaRedefinirSenhaProps): React.ReactElement {
  const compacta = useEncolherTipografia();
  const [cpf, setCpf] = React.useState('');
  const [dataNascimento, setDataNascimento] = React.useState('');
  const [novaSenha, setNovaSenha] = React.useState('');
  const [confirmarSenha, setConfirmarSenha] = React.useState('');
  const [novaSenhaVisivel, setNovaSenhaVisivel] = React.useState(false);
  const [confirmarSenhaVisivel, setConfirmarSenhaVisivel] = React.useState(false);
  const [erroValidacao, setErroValidacao] = React.useState<string | null>(null);
  const [campoEmFoco, setCampoEmFoco] = React.useState<CampoFoco>(null);
  const [mostrarCodigo, setMostrarCodigo] = React.useState(false);
  const [codigo, setCodigo] = React.useState('');

  const nascimentoRef = React.useRef<TextInput>(null);
  const novaSenhaRef = React.useRef<TextInput>(null);
  const confirmarSenhaRef = React.useRef<TextInput>(null);

  const podeEnviar = Boolean(onSolicitarCodigo) && !isSubmitting;
  const mensagemErro = erroValidacao ?? errorMessage ?? null;
  const temErro = Boolean(mensagemErro);

  const limparErros = (): void => {
    if (erroValidacao) {
      setErroValidacao(null);
    }
    onClearError?.();
  };

  const handleSubmit = (): void => {
    if (!podeEnviar || !onSolicitarCodigo) {
      return;
    }

    const cpfSomenteDigitos = cpf.replace(/\D/g, '');
    if (!cpfValido(cpfSomenteDigitos)) {
      setErroValidacao('Informe um CPF válido.');
      return;
    }

    if (!dataNascimento.trim()) {
      setErroValidacao('Informe a data de nascimento.');
      return;
    }

    const dataNascimentoIso = dataNascimentoParaIso(dataNascimento);
    if (!dataNascimentoIso) {
      setErroValidacao('Informe uma data de nascimento válida (DD/MM/AAAA).');
      return;
    }

    if (!senhaAtendeRegra(novaSenha)) {
      setErroValidacao(REGRA_SENHA_MENSAGEM);
      return;
    }

    if (novaSenha !== confirmarSenha) {
      setErroValidacao('As senhas não coincidem.');
      return;
    }

    setErroValidacao(null);
    void onSolicitarCodigo(cpfSomenteDigitos, dataNascimentoIso)
      .then(() => {
        setCodigo('');
        setMostrarCodigo(true);
      })
      .catch(() => undefined);
  };

  const handleConfirmarCodigo = (): void => {
    if (!onConfirmarCodigo || codigo.length !== 6) {
      return;
    }
    const cpfSomenteDigitos = cpf.replace(/\D/g, '');
    void onConfirmarCodigo(cpfSomenteDigitos, novaSenha, confirmarSenha, codigo).catch(
      () => undefined,
    );
  };

  const fecharModalCodigo = (): void => {
    setMostrarCodigo(false);
    limparErros();
  };

  const estiloCampo = (campo: Exclude<CampoFoco, null>) => [
    styles.campo,
    compacta && styles.campoCompacto,
    temErro && styles.campoErro,
    campoEmFoco === campo && styles.campoFoco,
  ];

  return (
    <KeyboardAvoidingView
      style={styles.teclado}
      behavior={comportamentoTeclado()}
      enabled={Platform.OS !== 'web'}
    >
      <ScrollView
        style={styles.rolagemArea}
        contentContainerStyle={styles.rolagemConteudo}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        bounces={false}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          <View style={[styles.cabecalho, compacta && styles.cabecalhoCompacto]}>
            {onBackPress ? (
              <Pressable
                onPress={onBackPress}
                hitSlop={12}
                style={({ pressed }) => [styles.botaoVoltar, pressed && styles.pressionado]}
                accessibilityRole="button"
                accessibilityLabel="Voltar"
              >
                <MaterialCommunityIcons name="arrow-left" size={26} color={CORES.fundoBranco} />
              </Pressable>
            ) : null}
            <Text
              style={[styles.nomeApp, compacta && styles.nomeAppCompacto]}
              accessibilityRole="header"
            >
              Meraki
            </Text>
            <Text style={styles.slogan}>Seu treino em casa, no seu ritmo</Text>
          </View>

          <View style={[styles.formulario, compacta && styles.formularioCompacto]}>
            {temErro && !mostrarCodigo ? (
              <View
                style={styles.alertaErro}
                accessibilityRole="alert"
                accessibilityLiveRegion="polite"
              >
                <MaterialCommunityIcons name="alert-circle-outline" size={22} color={CORES.erro} />
                <Text style={styles.alertaErroTexto}>{mensagemErro}</Text>
              </View>
            ) : (
              <View style={styles.saudacao}>
                <Text style={[styles.titulo, compacta && styles.tituloCompacto]}>
                  Redefinir senha
                </Text>
                <Text style={styles.subtitulo}>
                  Confirme seus dados. Enviaremos um código para o e-mail cadastrado.
                </Text>
              </View>
            )}

            <View style={styles.grupoCampo}>
              <Text style={styles.rotulo}>CPF</Text>
              <View style={estiloCampo('cpf')}>
                <MaterialCommunityIcons
                  name="account-outline"
                  size={24}
                  color={CORES.textoSecundario}
                />
                <TextInput
                  style={[styles.entrada, semContornoWeb]}
                  placeholder="000.000.000-00"
                  placeholderTextColor={CORES.placeholder}
                  value={cpf}
                  onChangeText={(texto) => {
                    setCpf(formatCpf(texto));
                    limparErros();
                  }}
                  keyboardType="numeric"
                  autoComplete="username"
                  maxLength={14}
                  returnKeyType="next"
                  onSubmitEditing={() => nascimentoRef.current?.focus()}
                  onFocus={() => setCampoEmFoco('cpf')}
                  onBlur={() => setCampoEmFoco(null)}
                  accessibilityLabel="CPF"
                />
              </View>
            </View>

            <View style={styles.grupoCampo}>
              <Text style={styles.rotulo}>Data de nascimento</Text>
              <View style={estiloCampo('nascimento')}>
                <MaterialCommunityIcons
                  name="calendar-outline"
                  size={24}
                  color={CORES.textoSecundario}
                />
                <TextInput
                  ref={nascimentoRef}
                  style={[styles.entrada, semContornoWeb]}
                  placeholder="DD/MM/AAAA"
                  placeholderTextColor={CORES.placeholder}
                  value={dataNascimento}
                  onChangeText={(texto) => {
                    setDataNascimento(formatDataNascimento(texto));
                    limparErros();
                  }}
                  keyboardType="numeric"
                  maxLength={10}
                  returnKeyType="next"
                  onSubmitEditing={() => novaSenhaRef.current?.focus()}
                  onFocus={() => setCampoEmFoco('nascimento')}
                  onBlur={() => setCampoEmFoco(null)}
                  accessibilityLabel="Data de nascimento"
                />
              </View>
            </View>

            <View style={styles.grupoCampo}>
              <Text style={styles.rotulo}>Nova senha</Text>
              <View style={[estiloCampo('novaSenha'), styles.campoSenha]}>
                <MaterialCommunityIcons
                  name="lock-outline"
                  size={24}
                  color={CORES.textoSecundario}
                />
                <TextInput
                  ref={novaSenhaRef}
                  style={[styles.entrada, semContornoWeb]}
                  placeholder="Sua nova senha"
                  placeholderTextColor={CORES.placeholder}
                  value={novaSenha}
                  onChangeText={(texto) => {
                    setNovaSenha(texto);
                    limparErros();
                  }}
                  secureTextEntry={!novaSenhaVisivel}
                  autoCapitalize="none"
                  autoComplete="new-password"
                  textContentType="newPassword"
                  returnKeyType="next"
                  onSubmitEditing={() => confirmarSenhaRef.current?.focus()}
                  onFocus={() => setCampoEmFoco('novaSenha')}
                  onBlur={() => setCampoEmFoco(null)}
                  accessibilityLabel="Nova senha"
                />
                <Pressable
                  onPress={() => setNovaSenhaVisivel((atual) => !atual)}
                  style={({ pressed }) => [styles.botaoMostrar, pressed && styles.pressionado]}
                  accessibilityRole="button"
                  accessibilityLabel={novaSenhaVisivel ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  <MaterialCommunityIcons
                    name={novaSenhaVisivel ? 'eye-off-outline' : 'eye-outline'}
                    size={18}
                    color={CORES.primaria}
                  />
                  <Text style={styles.botaoMostrarTexto}>
                    {novaSenhaVisivel ? 'Ocultar' : 'Mostrar'}
                  </Text>
                </Pressable>
              </View>
              <Text style={styles.dica}>{REGRA_SENHA_MENSAGEM}</Text>
            </View>

            <View style={styles.grupoCampo}>
              <Text style={styles.rotulo}>Confirmar senha</Text>
              <View style={[estiloCampo('confirmarSenha'), styles.campoSenha]}>
                <MaterialCommunityIcons
                  name="lock-check-outline"
                  size={24}
                  color={CORES.textoSecundario}
                />
                <TextInput
                  ref={confirmarSenhaRef}
                  style={[styles.entrada, semContornoWeb]}
                  placeholder="Repita a nova senha"
                  placeholderTextColor={CORES.placeholder}
                  value={confirmarSenha}
                  onChangeText={(texto) => {
                    setConfirmarSenha(texto);
                    limparErros();
                  }}
                  secureTextEntry={!confirmarSenhaVisivel}
                  autoCapitalize="none"
                  autoComplete="new-password"
                  textContentType="newPassword"
                  returnKeyType="go"
                  onSubmitEditing={handleSubmit}
                  onFocus={() => setCampoEmFoco('confirmarSenha')}
                  onBlur={() => setCampoEmFoco(null)}
                  accessibilityLabel="Confirmar senha"
                />
                <Pressable
                  onPress={() => setConfirmarSenhaVisivel((atual) => !atual)}
                  style={({ pressed }) => [styles.botaoMostrar, pressed && styles.pressionado]}
                  accessibilityRole="button"
                  accessibilityLabel={confirmarSenhaVisivel ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  <MaterialCommunityIcons
                    name={confirmarSenhaVisivel ? 'eye-off-outline' : 'eye-outline'}
                    size={18}
                    color={CORES.primaria}
                  />
                  <Text style={styles.botaoMostrarTexto}>
                    {confirmarSenhaVisivel ? 'Ocultar' : 'Mostrar'}
                  </Text>
                </Pressable>
              </View>
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.botaoConfirmar,
                compacta && styles.botaoConfirmarCompacto,
                !podeEnviar && styles.botaoConfirmarDesabilitado,
                pressed && styles.pressionado,
              ]}
              onPress={handleSubmit}
              disabled={!podeEnviar}
              accessibilityRole="button"
              accessibilityState={{ disabled: !podeEnviar, busy: Boolean(isSubmitting) }}
            >
              <Text style={styles.botaoConfirmarTexto}>
                {isSubmitting ? 'Enviando...' : 'Enviar código'}
              </Text>
              {!isSubmitting ? (
                <MaterialCommunityIcons name="email-outline" size={22} color={CORES.fundoBranco} />
              ) : null}
            </Pressable>
          </View>
        </View>
      </ScrollView>

      <Modal
        visible={mostrarCodigo}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={fecharModalCodigo}
      >
        <KeyboardAvoidingView
          style={styles.modalFundo}
          behavior={comportamentoTeclado()}
          enabled={Platform.OS !== 'web'}
        >
          <View style={styles.modalCartao} accessibilityViewIsModal>
            <Text style={styles.modalTitulo}>Código de verificação</Text>
            <Text style={styles.modalTexto}>
              Digite o código de 6 dígitos enviado para o seu e-mail.
            </Text>
            <TextInput
              style={styles.modalEntrada}
              value={codigo}
              onChangeText={(texto) => {
                setCodigo(texto.replace(/\D/g, '').slice(0, 6));
                limparErros();
              }}
              keyboardType="number-pad"
              maxLength={6}
              placeholder="000000"
              placeholderTextColor={CORES.placeholder}
              accessibilityLabel="Código de verificação"
            />
            {temErro ? (
              <Text style={styles.modalErro} accessibilityRole="alert">
                {mensagemErro}
              </Text>
            ) : null}
            <Pressable
              style={({ pressed }) => [
                styles.botaoConfirmar,
                (isSubmitting || codigo.length !== 6) && styles.botaoConfirmarDesabilitado,
                pressed && styles.pressionado,
              ]}
              onPress={handleConfirmarCodigo}
              disabled={Boolean(isSubmitting) || codigo.length !== 6}
              accessibilityRole="button"
            >
              <Text style={styles.botaoConfirmarTexto}>
                {isSubmitting ? 'Salvando...' : 'Confirmar senha'}
              </Text>
            </Pressable>
            <Pressable
              onPress={fecharModalCodigo}
              style={({ pressed }) => [styles.modalCancelar, pressed && styles.pressionado]}
              accessibilityRole="button"
            >
              <Text style={styles.modalCancelarTexto}>Cancelar</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  teclado: {
    flex: 1,
    width: '100%',
    backgroundColor: CORES.fundoPagina,
  },
  rolagemArea: {
    flex: 1,
  },
  rolagemConteudo: {
    flexGrow: 1,
    paddingBottom: 24,
  },
  card: {
    width: '100%',
    backgroundColor: CORES.fundoPagina,
  },
  cabecalho: {
    backgroundColor: CORES.primaria,
    paddingTop: 28,
    paddingBottom: 36,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
    alignItems: 'center',
    gap: 6,
  },
  cabecalhoCompacto: {
    paddingTop: 20,
    paddingBottom: 28,
    gap: 4,
  },
  botaoVoltar: {
    position: 'absolute',
    top: 18,
    left: 12,
    zIndex: 1,
    minWidth: ALVO_TOQUE_MINIMO,
    minHeight: ALVO_TOQUE_MINIMO,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nomeApp: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '800',
    color: CORES.fundoBranco,
  },
  nomeAppCompacto: {
    fontSize: 26,
    lineHeight: 32,
  },
  slogan: {
    fontSize: 15,
    lineHeight: 20,
    color: CORES.fundoBranco,
    textAlign: 'center',
  },
  formulario: {
    marginTop: -24,
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: CORES.fundoBranco,
    borderRadius: 24,
    paddingTop: 18,
    paddingHorizontal: 18,
    paddingBottom: 18,
    gap: 14,
    shadowColor: '#121826',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 10 },
    elevation: 3,
  },
  formularioCompacto: {
    marginTop: -18,
    paddingTop: 14,
    paddingBottom: 14,
    gap: 10,
  },
  saudacao: {
    gap: 2,
    marginBottom: 2,
  },
  titulo: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
    color: CORES.textoPrincipal,
  },
  tituloCompacto: {
    fontSize: 20,
    lineHeight: 26,
  },
  subtitulo: {
    fontSize: 15,
    lineHeight: 21,
    color: CORES.textoSecundario,
  },
  alertaErro: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: CORES.erroBorda,
    backgroundColor: CORES.erroFundo,
  },
  alertaErroTexto: {
    flex: 1,
    fontSize: 15,
    lineHeight: 21,
    color: CORES.erroTextoEscuro,
    fontWeight: '600',
  },
  grupoCampo: {
    gap: 6,
  },
  rotulo: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '700',
    color: CORES.textoPrincipal,
  },
  campo: {
    height: 54,
    borderWidth: 2,
    borderColor: CORES.bordaForte,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 14,
    paddingRight: 14,
    backgroundColor: CORES.fundoBranco,
  },
  campoCompacto: {
    height: 50,
  },
  campoSenha: {
    paddingRight: 6,
  },
  campoErro: {
    borderColor: CORES.erro,
  },
  campoFoco: {
    borderColor: CORES.primaria,
  },
  entrada: {
    flex: 1,
    minWidth: 0,
    height: '100%',
    fontSize: 17,
    color: CORES.textoPrincipal,
  },
  botaoMostrar: {
    height: 40,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: CORES.primariaClara,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  botaoMostrarTexto: {
    fontSize: 14,
    fontWeight: '700',
    color: CORES.primaria,
  },
  dica: {
    fontSize: 14,
    lineHeight: 20,
    color: CORES.textoSecundario,
  },
  botaoConfirmar: {
    height: 54,
    marginTop: 4,
    borderRadius: 27,
    backgroundColor: CORES.primaria,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  botaoConfirmarCompacto: {
    height: 50,
  },
  botaoConfirmarDesabilitado: {
    opacity: 0.6,
  },
  botaoConfirmarTexto: {
    fontSize: 18,
    fontWeight: '800',
    color: CORES.fundoBranco,
  },
  pressionado: {
    opacity: 0.85,
  },
  modalFundo: {
    flex: 1,
    backgroundColor: CORES.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  modalCartao: {
    width: '100%',
    maxWidth: 350,
    backgroundColor: CORES.fundoBranco,
    borderRadius: 20,
    padding: 20,
    gap: 12,
  },
  modalTitulo: {
    fontSize: 20,
    fontWeight: '800',
    color: CORES.textoPrincipal,
  },
  modalTexto: {
    fontSize: 15,
    lineHeight: 21,
    color: CORES.textoSecundario,
  },
  modalErro: {
    fontSize: 15,
    fontWeight: '700',
    color: CORES.erro,
    textAlign: 'center',
  },
  modalEntrada: {
    width: '100%',
    height: 54,
    borderWidth: 1.5,
    borderColor: CORES.bordaForte,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: 22,
    letterSpacing: 4,
    textAlign: 'center',
    color: CORES.textoPrincipal,
  },
  modalCancelar: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelarTexto: {
    fontSize: 16,
    color: CORES.textoSecundario,
    fontWeight: '700',
  },
});
