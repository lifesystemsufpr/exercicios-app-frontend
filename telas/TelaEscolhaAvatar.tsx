import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import {
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ImageSourcePropType,
} from 'react-native';

import { ALVO_TOQUE_MINIMO, CORES } from '../theme/tokens';
import { COR_FUNDO_AVATAR, imagemAvatar, ZOOM_AVATAR, type GeneroAvatar } from '../utils/avatar';
import { comportamentoTeclado, useEncolherTipografia } from '../utils/layoutTela';

export type { GeneroAvatar };

const ALTURA_IMAGEM_AVATAR = 250;
const ALTURA_IMAGEM_AVATAR_COMPACTA = 180;

type TelaEscolhaAvatarProps = {
  readonly onContinue?: (genero: GeneroAvatar, nomeAvatar: string) => void | Promise<void>;
  readonly onBackPress?: () => void;
  readonly isSubmitting?: boolean;
  readonly errorMessage?: string | null;
  readonly initialGenero?: GeneroAvatar | null;
  readonly initialNomeAvatar?: string;
};

export default function TelaEscolhaAvatar({
  onContinue,
  onBackPress,
  isSubmitting,
  errorMessage,
  initialGenero = null,
  initialNomeAvatar = '',
}: TelaEscolhaAvatarProps): React.ReactElement {
  const compacta = useEncolherTipografia();
  const rolagemRef = React.useRef<ScrollView>(null);
  const [tecladoAberto, setTecladoAberto] = React.useState(false);
  const [generoSelecionado, setGeneroSelecionado] = React.useState<GeneroAvatar | null>(
    initialGenero,
  );
  const [nomeAvatar, setNomeAvatar] = React.useState<string>(initialNomeAvatar);

  React.useEffect(() => {
    if (Platform.OS === 'web') {
      return;
    }
    const mostrar = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => setTecladoAberto(true),
    );
    const ocultar = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => setTecladoAberto(false),
    );
    return () => {
      mostrar.remove();
      ocultar.remove();
    };
  }, []);

  const nomeInformado = nomeAvatar.trim().length > 0;
  const podeContinuar =
    Boolean(generoSelecionado) && nomeInformado && Boolean(onContinue) && !isSubmitting;
  const alturaImagem =
    tecladoAberto || compacta ? ALTURA_IMAGEM_AVATAR_COMPACTA : ALTURA_IMAGEM_AVATAR;

  const dicaPendente = !generoSelecionado
    ? 'Toque em um dos personagens acima para continuar.'
    : !nomeInformado
      ? 'Digite um nome para o seu avatar para liberar o botão Continuar.'
      : null;

  const handleContinuar = (): void => {
    if (!podeContinuar || !onContinue || !generoSelecionado) {
      return;
    }
    void onContinue(generoSelecionado, nomeAvatar.trim());
  };

  return (
    <KeyboardAvoidingView
      style={styles.card}
      behavior={comportamentoTeclado()}
      enabled={Platform.OS !== 'web'}
    >
      <ScrollView
        ref={rolagemRef}
        contentContainerStyle={styles.rolagem}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        bounces={false}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          {onBackPress ? (
            <Pressable
              onPress={onBackPress}
              hitSlop={8}
              style={({ pressed }) => [styles.backButton, pressed && styles.pressionado]}
              accessibilityRole="button"
              accessibilityLabel="Voltar"
            >
              <MaterialCommunityIcons name="arrow-left" size={26} color={CORES.textoPrincipal} />
              <Text style={styles.backText}>Voltar</Text>
            </Pressable>
          ) : null}

          <Text
            style={[styles.title, compacta && styles.titleCompacto]}
            accessibilityRole="header"
          >
            Escolha seu avatar
          </Text>
          <Text style={styles.subtitle}>Selecione o seu personagem e escolha um nome para ele</Text>

          <View style={styles.optionsRow}>
            <OpcaoGenero
              imagem={imagemAvatar.FEMININO}
              label="Feminino"
              selecionado={generoSelecionado === 'FEMININO'}
              alturaImagem={alturaImagem}
              onPress={() => setGeneroSelecionado('FEMININO')}
            />
            <OpcaoGenero
              imagem={imagemAvatar.MASCULINO}
              label="Masculino"
              selecionado={generoSelecionado === 'MASCULINO'}
              alturaImagem={alturaImagem}
              onPress={() => setGeneroSelecionado('MASCULINO')}
            />
          </View>

          {generoSelecionado ? (
            <View style={styles.nomeField}>
              <Text style={styles.label}>Nome do avatar</Text>
              <TextInput
                style={styles.input}
                placeholder="Escolha o nome do seu avatar"
                placeholderTextColor={CORES.placeholder}
                value={nomeAvatar}
                onChangeText={setNomeAvatar}
                autoCapitalize="words"
                maxLength={40}
                returnKeyType="done"
                onSubmitEditing={handleContinuar}
                onFocus={() => rolagemRef.current?.scrollToEnd({ animated: true })}
                accessibilityLabel="Nome do avatar"
              />
            </View>
          ) : null}

          {errorMessage ? (
            <Text style={styles.errorText} accessibilityRole="alert">
              {errorMessage}
            </Text>
          ) : null}

          <View style={styles.spacer} />

          {dicaPendente ? <Text style={styles.dicaPendente}>{dicaPendente}</Text> : null}

          <Pressable
            style={({ pressed }) => [
              styles.continueButton,
              !podeContinuar && styles.continueButtonDisabled,
              pressed && styles.pressionado,
            ]}
            onPress={handleContinuar}
            disabled={!podeContinuar}
            accessibilityRole="button"
            accessibilityLabel="Continuar"
            accessibilityState={{ disabled: !podeContinuar, busy: Boolean(isSubmitting) }}
          >
            <Text
              style={[
                styles.continueButtonText,
                !podeContinuar && styles.continueButtonTextDisabled,
              ]}
            >
              {isSubmitting ? 'Salvando...' : 'Continuar'}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

type OpcaoGeneroProps = {
  readonly imagem: ImageSourcePropType;
  readonly label: string;
  readonly selecionado: boolean;
  readonly alturaImagem: number;
  readonly onPress: () => void;
};

function OpcaoGenero({
  imagem,
  label,
  selecionado,
  alturaImagem,
  onPress,
}: OpcaoGeneroProps): React.ReactElement {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.opcaoCard,
        selecionado && styles.opcaoCardSelecionada,
        pressed && styles.pressionado,
      ]}
      accessibilityRole="button"
      accessibilityLabel={`Avatar ${label}`}
      accessibilityState={{ selected: selecionado }}
    >
      <View style={[styles.molduraImagem, { height: alturaImagem }]}>
        <Image
          source={imagem}
          style={[styles.opcaoImagem, { transform: [{ scale: ZOOM_AVATAR }] }]}
          resizeMode="cover"
        />
        {selecionado ? (
          <View style={styles.marcaSelecionado}>
            <MaterialCommunityIcons name="check-circle" size={30} color={CORES.primaria} />
          </View>
        ) : null}
      </View>
      <Text style={[styles.opcaoLabel, selecionado && styles.opcaoLabelSelecionada]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    width: '100%',
    backgroundColor: CORES.fundoBranco,
  },
  rolagem: {
    flexGrow: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
  },
  backButton: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: ALVO_TOQUE_MINIMO,
    paddingRight: 12,
    marginBottom: 4,
  },
  backText: {
    fontSize: 17,
    fontWeight: '700',
    color: CORES.textoPrincipal,
  },
  title: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    color: CORES.textoPrincipal,
    marginBottom: 8,
  },
  titleCompacto: {
    fontSize: 24,
    lineHeight: 30,
  },
  subtitle: {
    fontSize: 17,
    lineHeight: 23,
    color: CORES.textoSecundario,
    marginBottom: 20,
  },
  optionsRow: {
    flexDirection: 'row',
    gap: 14,
  },
  nomeField: {
    marginTop: 16,
  },
  label: {
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '700',
    color: CORES.textoPrincipal,
    marginBottom: 8,
  },
  input: {
    height: 54,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: CORES.bordaForte,
    backgroundColor: CORES.fundoBranco,
    paddingHorizontal: 16,
    fontSize: 17,
    color: CORES.textoPrincipal,
  },
  opcaoCard: {
    flex: 1,
    minWidth: 0,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: CORES.borda,
    backgroundColor: CORES.fundoBranco,
    alignItems: 'center',
    padding: 6,
  },
  opcaoCardSelecionada: {
    borderWidth: 3,
    borderColor: CORES.primaria,
    backgroundColor: CORES.primariaClara,
  },
  molduraImagem: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: COR_FUNDO_AVATAR,
    alignItems: 'center',
    justifyContent: 'center',
  },
  opcaoImagem: {
    width: '100%',
    height: '100%',
  },
  marcaSelecionado: {
    position: 'absolute',
    top: 6,
    right: 6,
    borderRadius: 16,
    backgroundColor: CORES.fundoBranco,
  },
  opcaoLabel: {
    marginTop: 10,
    marginBottom: 4,
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '700',
    color: CORES.textoPrincipal,
  },
  opcaoLabelSelecionada: {
    color: CORES.primaria,
  },
  errorText: {
    marginTop: 18,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '600',
    color: CORES.erro,
    textAlign: 'center',
  },
  spacer: {
    flexGrow: 1,
    minHeight: 20,
  },
  dicaPendente: {
    marginBottom: 10,
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 20,
    color: CORES.textoSecundario,
  },
  continueButton: {
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: CORES.primaria,
  },
  continueButtonDisabled: {
    backgroundColor: CORES.desabilitadoFundo,
  },
  continueButtonText: {
    color: CORES.fundoBranco,
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '700',
  },
  continueButtonTextDisabled: {
    color: CORES.desabilitadoTexto,
  },
  pressionado: {
    opacity: 0.85,
  },
});
