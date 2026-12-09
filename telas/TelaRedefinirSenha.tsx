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

import { formatCpf } from '../utils/formatCpf';
import { dataNascimentoParaIso, formatDataNascimento } from '../utils/formatDataNascimento';
import { comportamentoTeclado, useEncolherTipografia } from '../utils/layoutTela';

type TelaRedefinirSenhaProps = {
  onSolicitarCodigo?: (
    cpf: string,
    dataNascimento: string,
  ) => Promise<void>;
  onConfirmarCodigo?: (
    cpf: string,
    novaSenha: string,
    confirmacaoSenha: string,
    codigo: string,
  ) => Promise<void>;
  onBackPress?: () => void;
  isSubmitting?: boolean;
  errorMessage?: string | null;
};

type CampoFoco = 'cpf' | 'nascimento' | 'novaSenha' | 'confirmarSenha' | null;

const REGRA_SENHA_MENSAGEM = 'A senha deve ter pelo menos 8 caracteres, com letras e números';

function senhaAtendeRegra(senha: string): boolean {
  return senha.length >= 8 && /[a-zA-Z]/.test(senha) && /[0-9]/.test(senha);
}

if (Platform.OS === 'web' && typeof document !== 'undefined' && !document.getElementById('estilos-campo-senha')) {
  const estilo = document.createElement('style');
  estilo.id = 'estilos-campo-senha';
  estilo.textContent = 'input::-ms-reveal, input::-ms-clear { display: none; }';
  document.head.appendChild(estilo);
}

const semContornoWeb = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as unknown as TextStyle) : null;

const cores = {
  destaque: '#3352e8',
  destaqueTexto: '#2f4ee0',
  fundo: '#f4f6fb',
  texto: '#1d2433',
  textoApoio: '#4b5366',
  textoSuave: '#5a6273',
  placeholder: '#7a8296',
  borda: '#cfd5e3',
  bordaFoco: '#3352e8',
  erro: '#c0392b',
  erroFundo: '#fdecec',
  erroBorda: '#e5a3a3',
  erroTexto: '#8a1c13',
  botaoMostrarFundo: '#eef1fb',
};

export default function TelaRedefinirSenha({
  onSolicitarCodigo,
  onConfirmarCodigo,
  onBackPress,
  isSubmitting,
  errorMessage,
}: TelaRedefinirSenhaProps) {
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

  const nascimentoRef = React.useRef<React.ComponentRef<typeof TextInput>>(null);
  const novaSenhaRef = React.useRef<React.ComponentRef<typeof TextInput>>(null);
  const confirmarSenhaRef = React.useRef<React.ComponentRef<typeof TextInput>>(null);

  const podeEnviar = Boolean(onSolicitarCodigo) && !isSubmitting;
  const mensagemErro = erroValidacao ?? errorMessage;
  const temErro = Boolean(mensagemErro);

  const handleSubmit = () => {
    if (!podeEnviar || !onSolicitarCodigo) {
      return;
    }

    const cpfSomenteDigitos = cpf.replace(/\D/g, '');

    if (cpfSomenteDigitos.length !== 11) {
      setErroValidacao('Informe um CPF válido');
      return;
    }

    if (!dataNascimento.trim()) {
      setErroValidacao('Informe a data de nascimento');
      return;
    }

    const dataNascimentoIso = dataNascimentoParaIso(dataNascimento);
    if (!dataNascimentoIso) {
      setErroValidacao('Informe uma data de nascimento válida');
      return;
    }

    if (!senhaAtendeRegra(novaSenha)) {
      setErroValidacao(REGRA_SENHA_MENSAGEM);
      return;
    }

    if (novaSenha !== confirmarSenha) {
      setErroValidacao('As senhas não coincidem');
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

  const handleConfirmarCodigo = () => {
    if (!onConfirmarCodigo || codigo.length !== 6) {
      return;
    }
    const cpfSomenteDigitos = cpf.replace(/\D/g, '');
    void onConfirmarCodigo(cpfSomenteDigitos, novaSenha, confirmarSenha, codigo).catch(() => undefined);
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
            style={styles.botaoVoltar}
            accessibilityRole="button"
            accessibilityLabel="Voltar"
          >
            <MaterialCommunityIcons name="arrow-left" size={26} color="#ffffff" />
          </Pressable>
        ) : null}
        <Text style={[styles.nomeApp, compacta && styles.nomeAppCompacto]} accessibilityRole="header">
          Meraki
        </Text>
        <Text style={styles.slogan}>Seu treino em casa, no seu ritmo</Text>
      </View>

      <View style={[styles.formulario, compacta && styles.formularioCompacto]}>
        {temErro && !mostrarCodigo ? (
          <View style={styles.alertaErro} accessibilityRole="alert" accessibilityLiveRegion="polite">
            <MaterialCommunityIcons name="alert-circle-outline" size={22} color={cores.erro} />
            <Text style={styles.alertaErroTexto}>{mensagemErro}</Text>
          </View>
        ) : (
          <View style={styles.saudacao}>
            <Text style={[styles.titulo, compacta && styles.tituloCompacto]}>Redefinir senha</Text>
            <Text style={styles.subtitulo}>Confirme seus dados. Enviaremos um código para o e-mail cadastrado.</Text>
          </View>
        )}

        <View style={styles.grupoCampo}>
          <Text style={styles.rotulo}>CPF</Text>
          <View style={estiloCampo('cpf')}>
            <MaterialCommunityIcons name="account-outline" size={24} color={cores.textoSuave} />
            <TextInput
              style={[styles.entrada, semContornoWeb]}
              placeholder="000.000.000-00"
              placeholderTextColor={cores.placeholder}
              value={cpf}
              onChangeText={(texto) => setCpf(formatCpf(texto))}
              keyboardType="numeric"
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
            <MaterialCommunityIcons name="calendar-outline" size={24} color={cores.textoSuave} />
            <TextInput
              ref={nascimentoRef}
              style={[styles.entrada, semContornoWeb]}
              placeholder="DD/MM/AAAA"
              placeholderTextColor={cores.placeholder}
              value={dataNascimento}
              onChangeText={(texto) => setDataNascimento(formatDataNascimento(texto))}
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
            <MaterialCommunityIcons name="lock-outline" size={24} color={cores.textoSuave} />
            <TextInput
              ref={novaSenhaRef}
              style={[styles.entrada, semContornoWeb]}
              placeholder="Sua senha"
              placeholderTextColor={cores.placeholder}
              value={novaSenha}
              onChangeText={setNovaSenha}
              secureTextEntry={!novaSenhaVisivel}
              autoCapitalize="none"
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
                color={cores.destaqueTexto}
              />
              <Text style={styles.botaoMostrarTexto}>{novaSenhaVisivel ? 'Ocultar' : 'Mostrar'}</Text>
            </Pressable>
          </View>
          <Text style={styles.dica}>{REGRA_SENHA_MENSAGEM}</Text>
        </View>

        <View style={styles.grupoCampo}>
          <Text style={styles.rotulo}>Confirmar senha</Text>
          <View style={[estiloCampo('confirmarSenha'), styles.campoSenha]}>
            <MaterialCommunityIcons name="lock-check-outline" size={24} color={cores.textoSuave} />
            <TextInput
              ref={confirmarSenhaRef}
              style={[styles.entrada, semContornoWeb]}
              placeholder="Sua senha"
              placeholderTextColor={cores.placeholder}
              value={confirmarSenha}
              onChangeText={setConfirmarSenha}
              secureTextEntry={!confirmarSenhaVisivel}
              autoCapitalize="none"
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
                color={cores.destaqueTexto}
              />
              <Text style={styles.botaoMostrarTexto}>{confirmarSenhaVisivel ? 'Ocultar' : 'Mostrar'}</Text>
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
          <Text style={styles.botaoConfirmarTexto}>{isSubmitting ? 'Enviando...' : 'Enviar código'}</Text>
          {!isSubmitting ? <MaterialCommunityIcons name="email-outline" size={22} color="#ffffff" /> : null}
        </Pressable>
      </View>
      </View>
      </ScrollView>

      <Modal visible={mostrarCodigo} transparent animationType="fade" onRequestClose={() => setMostrarCodigo(false)}>
        <KeyboardAvoidingView
          style={styles.modalFundo}
          behavior={comportamentoTeclado()}
          enabled={Platform.OS !== 'web'}
        >
          <View style={styles.modalCartao}>
            <Text style={styles.modalTitulo}>Código de verificação</Text>
            <Text style={styles.modalTexto}>
              Digite o código de 6 dígitos enviado para o seu e-mail.
            </Text>
            <TextInput
              style={styles.modalEntrada}
              value={codigo}
              onChangeText={(texto) => setCodigo(texto.replace(/\D/g, '').slice(0, 6))}
              keyboardType="number-pad"
              maxLength={6}
              placeholder="000000"
              placeholderTextColor={cores.placeholder}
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
            >
              <Text style={styles.botaoConfirmarTexto}>{isSubmitting ? 'Salvando...' : 'Confirmar senha'}</Text>
            </Pressable>
            <Pressable onPress={() => setMostrarCodigo(false)} style={styles.modalCancelar}>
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
    backgroundColor: cores.fundo,
  },
  cabecalho: {
    backgroundColor: cores.destaque,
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
    top: 22,
    left: 16,
    zIndex: 1,
    padding: 4,
  },
  nomeApp: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '800',
    color: '#ffffff',
  },
  nomeAppCompacto: {
    fontSize: 26,
    lineHeight: 32,
  },
  slogan: {
    fontSize: 15,
    lineHeight: 20,
    color: '#ffffff',
    textAlign: 'center',
  },
  formulario: {
    marginTop: -24,
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: '#ffffff',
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
    color: cores.texto,
  },
  tituloCompacto: {
    fontSize: 20,
    lineHeight: 26,
  },
  subtitulo: {
    fontSize: 15,
    lineHeight: 20,
    color: cores.textoApoio,
  },
  alertaErro: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 10,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: cores.erroBorda,
    backgroundColor: cores.erroFundo,
  },
  alertaErroTexto: {
    flex: 1,
    fontSize: 15,
    lineHeight: 20,
    color: cores.erroTexto,
  },
  grupoCampo: {
    gap: 6,
  },
  rotulo: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
    color: cores.texto,
  },
  campo: {
    height: 52,
    borderWidth: 2,
    borderColor: cores.borda,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 14,
    paddingRight: 14,
    backgroundColor: '#ffffff',
  },
  campoCompacto: {
    height: 48,
  },
  campoSenha: {
    paddingRight: 6,
  },
  campoErro: {
    borderColor: cores.erro,
  },
  campoFoco: {
    borderColor: cores.bordaFoco,
  },
  entrada: {
    flex: 1,
    minWidth: 0,
    height: '100%',
    fontSize: 17,
    color: cores.texto,
  },
  botaoMostrar: {
    height: 38,
    paddingHorizontal: 8,
    borderRadius: 10,
    backgroundColor: cores.botaoMostrarFundo,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  botaoMostrarTexto: {
    fontSize: 14,
    fontWeight: '700',
    color: cores.destaqueTexto,
  },
  dica: {
    fontSize: 12,
    lineHeight: 16,
    color: cores.textoSuave,
  },
  botaoConfirmar: {
    height: 54,
    marginTop: 4,
    borderRadius: 27,
    backgroundColor: cores.destaque,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  botaoConfirmarCompacto: {
    height: 50,
  },
  botaoConfirmarDesabilitado: {
    opacity: 0.7,
  },
  botaoConfirmarTexto: {
    fontSize: 18,
    fontWeight: '800',
    color: '#ffffff',
  },
  pressionado: {
    opacity: 0.85,
  },
  modalFundo: {
    flex: 1,
    backgroundColor: 'rgba(20, 24, 40, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  modalCartao: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 16,
    gap: 12,
  },
  modalTitulo: {
    fontSize: 20,
    fontWeight: '800',
    color: cores.texto,
  },
  modalTexto: {
    fontSize: 14,
    lineHeight: 20,
    color: cores.textoApoio,
  },
  modalErro: {
    fontSize: 14,
    fontWeight: '700',
    color: cores.erro,
    textAlign: 'center',
  },
  modalEntrada: {
    width: '100%',
    height: 52,
    borderWidth: 1,
    borderColor: cores.borda,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: 22,
    letterSpacing: 4,
    textAlign: 'center',
    color: cores.texto,
  },
  modalCancelar: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  modalCancelarTexto: {
    color: cores.textoApoio,
    fontWeight: '700',
  },
});

