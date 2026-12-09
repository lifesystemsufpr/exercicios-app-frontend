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

import { COR_FUNDO_AVATAR, imagemAvatar, ZOOM_AVATAR, type GeneroAvatar } from '../utils/avatar';
import { comportamentoTeclado, useEncolherTipografia } from '../utils/layoutTela';

export type { GeneroAvatar };

const ALTURA_IMAGEM_AVATAR = 250;
const ALTURA_IMAGEM_AVATAR_COMPACTA = 180;

type TelaEscolhaAvatarProps = {
  onContinue?: (genero: GeneroAvatar, nomeAvatar: string) => void | Promise<void>;
  onBackPress?: () => void;
  isSubmitting?: boolean;
  errorMessage?: string | null;
  initialGenero?: GeneroAvatar | null;
  initialNomeAvatar?: string;
};

export default function TelaEscolhaAvatar({
  onContinue,
  onBackPress,
  isSubmitting,
  errorMessage,
  initialGenero = null,
  initialNomeAvatar = '',
}: TelaEscolhaAvatarProps) {
  const compacta = useEncolherTipografia();
  const rolagemRef = React.useRef<React.ComponentRef<typeof ScrollView>>(null);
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

  const handleContinuar = () => {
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
            <Pressable onPress={onBackPress} hitSlop={12} style={styles.backButton}>
              <Text style={styles.backArrow}>←</Text>
            </Pressable>
          ) : null}

          <Text style={[styles.title, compacta && styles.titleCompacto]}>Escolha seu avatar</Text>
          <Text style={styles.subtitle}>Selecione o seu personagem e o nomeie</Text>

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
                placeholderTextColor="#9aa1af"
                value={nomeAvatar}
                onChangeText={setNomeAvatar}
                autoCapitalize="words"
                maxLength={40}
                onFocus={() => rolagemRef.current?.scrollToEnd({ animated: true })}
              />
            </View>
          ) : null}

          {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}

          <View style={styles.spacer} />

          <Pressable
            style={[styles.continueButton, !podeContinuar && styles.continueButtonDisabled]}
            onPress={handleContinuar}
            disabled={!podeContinuar}
            accessibilityRole="button"
            accessibilityLabel="Continuar"
          >
            <Text style={[styles.continueButtonText, !podeContinuar && styles.continueButtonTextDisabled]}>
              {isSubmitting ? 'Salvando...' : 'Continuar'}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

type OpcaoGeneroProps = {
  imagem: ImageSourcePropType;
  label: string;
  selecionado: boolean;
  alturaImagem: number;
  onPress: () => void;
};

function OpcaoGenero({ imagem, label, selecionado, alturaImagem, onPress }: OpcaoGeneroProps) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.opcaoCard, selecionado && styles.opcaoCardSelecionada]}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: selecionado }}
    >
      {/* Moldura com o mesmo fundo escuro do PNG: a imagem preenche a área toda, sem "caixa" dentro do cartão */}
      <View style={[styles.molduraImagem, { height: alturaImagem }]}>
        <Image
          source={imagem}
          style={[styles.opcaoImagem, { transform: [{ scale: ZOOM_AVATAR }] }]}
          resizeMode="cover"
        />
        {selecionado ? (
          <View style={styles.marcaSelecionado}>
            <MaterialCommunityIcons name="check-circle" size={30} color="#4f62d9" />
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
    backgroundColor: '#ffffff',
  },
  rolagem: {
    flexGrow: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 24,
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
    paddingRight: 12,
    marginBottom: 8,
  },
  backArrow: {
    fontSize: 28,
    lineHeight: 32,
    fontWeight: '700',
    color: '#20222b',
  },
  title: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    color: '#20222b',
    marginBottom: 8,
  },
  titleCompacto: {
    fontSize: 24,
    lineHeight: 30,
  },
  subtitle: {
    fontSize: 17,
    lineHeight: 22,
    color: '#8b93a3',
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
    fontSize: 15,
    lineHeight: 18,
    fontWeight: '600',
    color: '#20222b',
    marginBottom: 8,
  },
  input: {
    height: 54,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e4e8f0',
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    fontSize: 17,
    color: '#20222b',
  },
  opcaoCard: {
    flex: 1,
    minWidth: 0,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#e4e8f0',
    backgroundColor: '#ffffff',
    alignItems: 'center',
    padding: 6,
  },
  opcaoCardSelecionada: {
    borderWidth: 3,
    borderColor: '#4f62d9',
    backgroundColor: '#eef1ff',
  },
  molduraImagem: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: COR_FUNDO_AVATAR, // mesmo tom do fundo das imagens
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
    backgroundColor: '#ffffff',
  },
  opcaoLabel: {
    marginTop: 10,
    marginBottom: 4,
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '700',
    color: '#20222b',
  },
  opcaoLabelSelecionada: {
    color: '#4f62d9',
  },
  errorText: {
    marginTop: 18,
    fontSize: 14,
    lineHeight: 20,
    color: '#e5484d',
    textAlign: 'center',
  },
  spacer: {
    flexGrow: 1,
    minHeight: 24,
  },
  continueButton: {
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3352e8',
  },
  continueButtonDisabled: {
    backgroundColor: '#e4e6f3',
  },
  continueButtonText: {
    color: '#ffffff',
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '700',
  },
  continueButtonTextDisabled: {
    color: '#8b93a3',
  },
});
