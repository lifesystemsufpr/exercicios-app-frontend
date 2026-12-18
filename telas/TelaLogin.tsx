import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextStyle,
} from 'react-native';

import { CORES } from '../theme/tokens';
import { cpfValido, formatCpf } from '../utils/formatCpf';
import { comportamentoTeclado, useEncolherTipografia } from '../utils/layoutTela';

type TelaLoginProps = {
  readonly onSubmit?: (cpf: string, senha: string) => void | Promise<void>;
  readonly onForgotPasswordPress?: () => void;
  readonly isSubmitting?: boolean;
  readonly errorMessage?: string | null;
  readonly successMessage?: string | null;
  readonly onClearFeedback?: () => void;
};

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

export default function TelaLogin({
  onSubmit,
  onForgotPasswordPress,
  isSubmitting,
  errorMessage,
  successMessage,
  onClearFeedback,
}: TelaLoginProps): React.ReactElement {
  const compacta = useEncolherTipografia();
  const [cpf, setCpf] = React.useState('');
  const [senha, setSenha] = React.useState('');
  const [senhaVisivel, setSenhaVisivel] = React.useState(false);
  const [erroLocal, setErroLocal] = React.useState<string | null>(null);
  const [campoEmFoco, setCampoEmFoco] = React.useState<'cpf' | 'senha' | null>(null);
  const senhaRef = React.useRef<TextInput>(null);

  const podeEnviar = Boolean(onSubmit) && !isSubmitting;
  const mensagemErro = erroLocal ?? errorMessage ?? null;
  const temErro = Boolean(mensagemErro);
  const temSucesso = !temErro && Boolean(successMessage);

  const handleAlterarCpf = (texto: string): void => {
    setCpf(formatCpf(texto));
    if (erroLocal) {
      setErroLocal(null);
    }
    onClearFeedback?.();
  };

  const handleAlterarSenha = (texto: string): void => {
    setSenha(texto);
    if (erroLocal) {
      setErroLocal(null);
    }
    onClearFeedback?.();
  };

  const handleSubmit = (): void => {
    if (!podeEnviar || !onSubmit) {
      return;
    }

    const cpfSomenteDigitos = cpf.replace(/\D/g, '');
    if (!cpfValido(cpfSomenteDigitos)) {
      setErroLocal('Informe um CPF válido com 11 dígitos.');
      return;
    }

    if (!senha.trim()) {
      setErroLocal('Informe sua senha para continuar.');
      return;
    }

    setErroLocal(null);
    void onSubmit(cpfSomenteDigitos, senha);
  };

  const estiloCampo = (campo: 'cpf' | 'senha') => [
    styles.campo,
    temErro && styles.campoErro,
    campoEmFoco === campo && styles.campoFoco,
  ];

  return (
    <KeyboardAvoidingView
      style={styles.card}
      behavior={comportamentoTeclado()}
      enabled={Platform.OS !== 'web'}
    >
      <ScrollView
        contentContainerStyle={styles.rolagem}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        bounces={false}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.cabecalho, compacta && styles.cabecalhoCompacto]}>
          <Image
            source={require('../assets/meraki_icone.png')}
            style={[styles.logo, compacta && styles.logoCompacta]}
            accessibilityLabel="Logo Meraki"
            resizeMode="cover"
          />
          <Text
            style={[styles.nomeApp, compacta && styles.nomeAppCompacto]}
            accessibilityRole="header"
          >
            Meraki
          </Text>
          <Text style={styles.slogan}>Seu treino em casa, no seu ritmo</Text>
        </View>

        <View style={[styles.formulario, compacta && styles.formularioCompacto]}>
          {temErro ? (
            <View
              style={styles.alertaErro}
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
            >
              <MaterialCommunityIcons name="alert-circle-outline" size={24} color={CORES.erro} />
              <Text style={styles.alertaErroTexto}>{mensagemErro}</Text>
            </View>
          ) : temSucesso ? (
            <View
              style={styles.alertaSucesso}
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
            >
              <MaterialCommunityIcons name="check-circle-outline" size={24} color={CORES.sucesso} />
              <Text style={styles.alertaSucessoTexto}>{successMessage}</Text>
            </View>
          ) : (
            <View style={styles.saudacao}>
              <Text style={[styles.titulo, compacta && styles.tituloCompacto]}>Bem-vindo(a)!</Text>
              <Text style={styles.subtitulo}>Entre com seu CPF e sua senha.</Text>
            </View>
          )}

          <View style={styles.grupoCampo}>
            <Text style={styles.rotulo} nativeID="rotulo-cpf">
              CPF
            </Text>
            <View style={estiloCampo('cpf')}>
              <MaterialCommunityIcons
                name="account-outline"
                size={26}
                color={CORES.textoSecundario}
              />
              <TextInput
                style={[styles.entrada, semContornoWeb]}
                placeholder="000.000.000-00"
                placeholderTextColor={CORES.placeholder}
                value={cpf}
                onChangeText={handleAlterarCpf}
                keyboardType="numeric"
                autoComplete="username"
                textContentType="username"
                maxLength={14}
                returnKeyType="next"
                onSubmitEditing={() => senhaRef.current?.focus()}
                onFocus={() => setCampoEmFoco('cpf')}
                onBlur={() => setCampoEmFoco(null)}
                accessibilityLabelledBy="rotulo-cpf"
                accessibilityLabel="CPF"
              />
            </View>
          </View>

          <View style={styles.grupoCampo}>
            <Text style={styles.rotulo} nativeID="rotulo-senha">
              Senha
            </Text>
            <View style={[estiloCampo('senha'), styles.campoSenha]}>
              <MaterialCommunityIcons
                name="lock-outline"
                size={26}
                color={CORES.textoSecundario}
              />
              <TextInput
                ref={senhaRef}
                style={[styles.entrada, semContornoWeb]}
                placeholder="Sua senha"
                placeholderTextColor={CORES.placeholder}
                value={senha}
                onChangeText={handleAlterarSenha}
                secureTextEntry={!senhaVisivel}
                autoCapitalize="none"
                autoComplete="current-password"
                textContentType="password"
                returnKeyType="go"
                onSubmitEditing={handleSubmit}
                onFocus={() => setCampoEmFoco('senha')}
                onBlur={() => setCampoEmFoco(null)}
                accessibilityLabelledBy="rotulo-senha"
                accessibilityLabel="Senha"
              />
              <Pressable
                onPress={() => setSenhaVisivel((atual) => !atual)}
                style={({ pressed }) => [styles.botaoMostrar, pressed && styles.pressionado]}
                accessibilityRole="button"
                accessibilityLabel={senhaVisivel ? 'Ocultar senha' : 'Mostrar senha'}
              >
                <MaterialCommunityIcons
                  name={senhaVisivel ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={CORES.primaria}
                />
                <Text style={styles.botaoMostrarTexto}>
                  {senhaVisivel ? 'Ocultar' : 'Mostrar'}
                </Text>
              </Pressable>
            </View>
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.botaoEntrar,
              !podeEnviar && styles.botaoEntrarDesabilitado,
              pressed && styles.pressionado,
            ]}
            onPress={handleSubmit}
            disabled={!podeEnviar}
            accessibilityRole="button"
            accessibilityState={{ disabled: !podeEnviar, busy: Boolean(isSubmitting) }}
          >
            <Text style={styles.botaoEntrarTexto}>
              {isSubmitting ? 'Entrando...' : 'Entrar'}
            </Text>
            {!isSubmitting ? (
              <MaterialCommunityIcons name="arrow-right" size={24} color={CORES.fundoBranco} />
            ) : null}
          </Pressable>

          <Pressable
            onPress={onForgotPasswordPress}
            style={({ pressed }) => [styles.linkEsqueci, pressed && styles.pressionado]}
            accessibilityRole="link"
            hitSlop={8}
          >
            <Text style={styles.linkEsqueciTexto}>Esqueci minha senha</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    width: '100%',
    backgroundColor: CORES.fundoPagina,
  },
  rolagem: {
    flexGrow: 1,
    paddingBottom: 16,
  },
  cabecalho: {
    backgroundColor: CORES.primaria,
    paddingTop: 36,
    paddingBottom: 52,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
    alignItems: 'center',
    gap: 12,
  },
  cabecalhoCompacto: {
    paddingTop: 24,
    paddingBottom: 40,
    gap: 8,
  },
  logo: {
    width: 88,
    height: 88,
    borderRadius: 22,
    backgroundColor: CORES.fundoBranco,
  },
  logoCompacta: {
    width: 72,
    height: 72,
    borderRadius: 18,
  },
  nomeApp: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '800',
    color: CORES.fundoBranco,
  },
  nomeAppCompacto: {
    fontSize: 28,
    lineHeight: 34,
  },
  slogan: {
    fontSize: 17,
    lineHeight: 24,
    color: CORES.fundoBranco,
    textAlign: 'center',
  },
  formulario: {
    marginTop: -28,
    marginHorizontal: 16,
    backgroundColor: CORES.fundoBranco,
    borderRadius: 24,
    paddingTop: 24,
    paddingHorizontal: 20,
    paddingBottom: 12,
    gap: 18,
    shadowColor: '#121826',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 10 },
    elevation: 3,
  },
  formularioCompacto: {
    marginTop: -20,
    paddingTop: 18,
    gap: 14,
  },
  saudacao: {
    gap: 4,
  },
  titulo: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '800',
    color: CORES.textoPrincipal,
  },
  tituloCompacto: {
    fontSize: 22,
    lineHeight: 28,
  },
  subtitulo: {
    fontSize: 17,
    lineHeight: 24,
    color: CORES.textoSecundario,
  },
  alertaErro: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: CORES.erroBorda,
    backgroundColor: CORES.erroFundo,
  },
  alertaErroTexto: {
    flex: 1,
    fontSize: 16,
    lineHeight: 22,
    color: CORES.erroTextoEscuro,
    fontWeight: '600',
  },
  alertaSucesso: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: CORES.sucessoBorda,
    backgroundColor: CORES.sucessoClaro,
  },
  alertaSucessoTexto: {
    flex: 1,
    fontSize: 16,
    lineHeight: 22,
    color: CORES.sucessoTexto,
    fontWeight: '600',
  },
  grupoCampo: {
    gap: 8,
  },
  rotulo: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
    color: CORES.textoPrincipal,
  },
  campo: {
    height: 60,
    borderWidth: 2,
    borderColor: CORES.bordaForte,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingLeft: 16,
    paddingRight: 16,
    backgroundColor: CORES.fundoBranco,
  },
  campoSenha: {
    paddingRight: 8,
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
    fontSize: 20,
    color: CORES.textoPrincipal,
  },
  botaoMostrar: {
    height: 44,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: CORES.primariaClara,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  botaoMostrarTexto: {
    fontSize: 16,
    fontWeight: '700',
    color: CORES.primaria,
  },
  botaoEntrar: {
    height: 62,
    marginTop: 4,
    borderRadius: 31,
    backgroundColor: CORES.primaria,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  botaoEntrarDesabilitado: {
    opacity: 0.7,
  },
  botaoEntrarTexto: {
    fontSize: 20,
    fontWeight: '800',
    color: CORES.fundoBranco,
  },
  pressionado: {
    opacity: 0.85,
  },
  linkEsqueci: {
    alignSelf: 'center',
    minHeight: 44,
    justifyContent: 'center',
  },
  linkEsqueciTexto: {
    fontSize: 17,
    fontWeight: '700',
    color: CORES.primaria,
    textDecorationLine: 'underline',
  },
});
