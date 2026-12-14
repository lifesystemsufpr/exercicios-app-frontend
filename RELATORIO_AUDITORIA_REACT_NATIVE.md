# Relatório de Auditoria Técnica — Aplicação React Native (Meraki / `exercicios_app_frontend`)

## Sobre o Meraki

O **Meraki** (`exercicios_app_frontend`) é um aplicativo móvel desenvolvido no contexto do projeto **TecnoAging** (*"Poder cuidar a partir do conforto da sua casa"*), voltado ao acompanhamento remoto de programas de exercícios físicos domiciliares, com foco especial no público idoso. Conectado ao backend REST (`exercicios-app-backend`), o aplicativo orienta a execução guiada de treinos prescritos por pesquisadores, coleta dados de aderência e percepção de esforço e estimula a regularidade das sessões por meio de mensagens motivacionais, gamificação e lembretes externos.

### Principais funcionalidades do aplicativo

- **Acesso e redefinição de senha (`TelaLogin`, `TelaRedefinirSenha`):** autenticação de participantes via CPF e senha e fluxo de redefinição de senha com regra mínima de complexidade (8 caracteres com letras e números).
- **Personalização de avatar (`TelaEscolhaAvatar`):** escolha de personagem (feminino ou masculino) e nomeação do avatar no primeiro acesso ou posteriormente pela tela de perfil.
- **Tela inicial e calendário de acompanhamento (`TelaInicio`):** banner rotativo de boas-vindas conforme o status do participante (ainda não treinou, treinou hoje ou semana completa), calendário mensal interativo com consulta aos treinos realizados por dia, resumo do próximo treino com aplicação da regra de 1 treino válido por dia, barra de progresso de fase/nível e modal de convite para refazer sessões encerradas entre 1% e 49%.
- **Instruções pré-treino e execução guiada (`TelaInstrucao`, `TelaTreinoExecucao`):** exibição dos materiais necessários antes do início e condução cronometrada de cada exercício e descanso, com vídeo demonstrativo (vídeo direto ou YouTube) e suporte a velocidade de execução, contagem regressiva com anel de progresso e bipes sonoros nos últimos 3 segundos, tela sempre acesa (`useKeepAwake`), pausa/retomada, confirmação de encerramento antecipado e envio do progresso e conclusão à API.
- **Avaliação de percepção de esforço — Escala OMNI (`TelaFeedback`):** coleta da intensidade percebida ao final do treino em escala interativa de 0 (*Muito Fácil*) a 10 (*Muito difícil*) com ilustrações de referência.
- **Gamificação, ranking e evolução de esforço (`TelaEngajamento`):** acompanhamento da meta semanal (3 treinos/semana), ranking por fase de treino (*Iniciante/Bronze*, *Intermediário/Prata* e *Avançado/Ouro*) contabilizando pontos, estrelas, medalhas e troféus, modal explicativo de regras de premiação e gráfico histórico da percepção de esforço.
- **Perfil do participante (`TelaPerfil`):** exibição de resumo de desempenho (treinos concluídos, sessões restantes para o próximo nível e pontos), dados cadastrais (nome, CPF mascarado, nome do avatar, categoria e data de adesão), alteração de avatar e encerramento de sessão.
- **Notificações push de lembrete (`pushNotifications.ts`):** registro e remoção de token Expo Push no backend (com canal Android `lembretes-treino`) para disparo de lembretes padrão, repetidos e semanais fora do aplicativo.

---

## 1. Identificação da aplicação

- **Nome do projeto:** `exercicios_app_frontend` (marca exibida nas telas: **Meraki** / projeto TecnoAging)
- **Identificador Android:** `com.lifesystems.meraki` (`app.json`)
- **Identificador iOS:** Não configurado (`ios.bundleIdentifier` ausente em `app.json`)
- **Versão do aplicativo:** `1.0.0` (`app.json` e `package.json`)
- **Versões das tecnologias principais:**
  - **Expo:** `~54.0.37` (New Architecture habilitada: `"newArchEnabled": true`)
  - **React Native:** `0.81.5`
  - **React / React DOM:** `19.1.0`
  - **TypeScript:** `~5.9.2` (`"strict": true` em `tsconfig.json`)
  - **Principais bibliotecas:** `@expo/vector-icons` (`^15.0.3`), `expo-av` (`~16.0.8`), `expo-constants` (`~18.0.14`), `expo-device` (`~8.0.10`), `expo-keep-awake` (`~15.0.8`), `expo-notifications` (`~0.32.17`), `expo-status-bar` (`~3.0.9`), `react-native-svg` (`15.12.1`), `react-native-web` (`^0.21.0`), `react-native-webview` (`13.15.0`)
- **Arquitetura identificada:**
  - Aplicação **Expo Managed Workflow** (sem pastas nativas `/android` ou `/ios` versionadas; builds remotos via EAS Build configurados em `eas.json`).
  - Organização por camadas simples na raiz (`estrutura/`, `telas/`, `hooks/`, `services/`, `types/`, `utils/`, `assets/`), sem biblioteca de navegação (roteamento manual por estado local em `estrutura/FluxoTelas.tsx`), sem gerenciador de estado global e sem biblioteca de persistência local.
- **Plataformas suportadas (declaradas em `app.json` / `package.json`):** Android, iOS (`supportsTablet: true`) e Web (`react-native-web`).
- **Estrutura geral do projeto:**
  ```text
  exercicios-app-frontend/
  ├── index.ts                      # Registro do componente raiz via Expo
  ├── app.json                      # Configuração Expo (SDK 54, plugins, pacote Android)
  ├── eas.json                      # Perfis EAS Build (development, preview, production)
  ├── tsconfig.json                 # TypeScript strict (expo/tsconfig.base)
  ├── .env                          # Variável EXPO_PUBLIC_API_URL (rastreado no Git)
  ├── estrutura/                    # App.tsx e orquestrador principal FluxoTelas.tsx
  ├── hooks/                        # useTreinoExecucao, useCountdown, useBipeContagem
  ├── services/                     # treinoService.ts (REST/fetch) e pushNotifications.ts
  ├── telas/                        # Telas principais + subpastas ranking/ e treinoExecucao/
  ├── types/                        # DTOs (treino, inicio, perfil, engajamento)
  ├── utils/                        # avatar, formatCpf, formatTempo, mensagens
  └── assets/                       # Ícones, avatares PNG, bonecos de esforço PNG, bipe.wav
  ```
- **Data da auditoria:** 01/12/2026

---

## 2. Resumo executivo

### Qualidade geral observada
A aplicação implementa um MVP funcional cobrindo os principais fluxos de negócio (login, redefinição de senha, escolha de avatar, tela inicial com calendário e progresso, execução cronometrada de treino com áudio/vídeo, avaliação de esforço OMNI, ranking/engajamento e perfil). O código é legível, adota TypeScript em modo `strict`, utiliza `useCountdown` baseado em timestamp real (boa prática contra drift) e demonstra preocupação explícita com o público-alvo idoso (mensagens rotativas acolhedoras, `useKeepAwake` durante o treino, banner não bloqueante e boas labels de acessibilidade no módulo de ranking).

Contudo, a aplicação apresenta **falhas críticas de segurança, layout mobile real, confiabilidade de dados e prontidão para publicação na Play Store** que impedem sua liberação segura em produção no estado atual.

### Principais pontos positivos
- Tipagem TypeScript rigorosa (`strict: true`) compilando sem erros padrão (`tsc --noEmit` com saída `0`).
- Cronômetro `hooks/useCountdown.ts` baseado em deadline (`Date.now()`), evitando acúmulo de erro de intervalo.
- Boa componentização nas subpastas `telas/ranking/` e `telas/treinoExecucao/`, além de rotação justa de mensagens motivacionais em `utils/mensagens.ts`.
- Preocupação visível com acessibilidade no módulo `telas/ranking/` (roles, labels descritivos, `accessibilityViewIsModal` e `BackHandler` em `ModalPremios`).
- Dependências alinhadas com o Expo SDK 54 (`expo install --check` aprovado).

### Principais problemas encontrados
1. **Segurança da API e autenticação (Crítico):** nenhuma requisição envia token de autenticação (JWT/sessão); todas dependem apenas de `participanteId` / `x-participante-id` enviados pelo cliente (risco de IDOR), e o frontend envia `PATCH /senha` sem verificação de identidade (enquanto o backend atual já exige `dataNascimento`, quebrando o fluxo no app — ver `SEC-002` e `UX-007`).
2. **Layout travado em moldura de protótipo + Safe Area quebrada no Android (Crítico):** `estrutura/FluxoTelas.tsx` envolve todo o app em um card fixo (`height: 720, maxWidth: 390, borderRadius: 22`) e utiliza `SafeAreaView` legada do `react-native` enquanto `app.json` ativa `"edgeToEdgeEnabled": true`. Em inspeção ao vivo em dispositivo Android físico (`1080×2400`, `400dpi`), confirmou-se desperdício de ~25% da altura útil em margens vazias, além do risco de cortes verticais em telas compactas e sobreposição às barras do sistema.
3. **Becos sem saída críticos em jornadas essenciais de UX (Crítico):** interromper um treino com menos de 50% de conclusão envia o usuário para `TelaFeedback` sem botão de retorno e com a tab bar oculta, enquanto o backend rejeita `POST /avaliacoes` com HTTP `400` — prendendo o idoso na tela até forçar o fechamento do app (`UX-006`). Da mesma forma, `TelaRedefinirSenha` não possui o campo `Data de nascimento` exigido pelo backend (`PATCH /senha` retorna HTTP `400`), inviabilizando 100% das redefinições de senha (`UX-007`).
4. **Push notifications inviáveis no Android de produção (Crítico):** `app.json` não configura `android.googleServicesFile` (FCM), o que faz o registro de push falhar silenciosamente em builds standalone da Play Store.
5. **Perda silenciosa de dados de treino e bugs de fluxo (Alto):** erros de rede em `registrarProgresso` e `finalizarSessao` são descartados com `.catch(() => {})`; erro de vídeo (`erroVideo`) trava permanentemente os exercícios seguintes; voltar da tela de feedback remonta `TelaTreinoExecucao` e dispara nova sessão; `handleLogout` deixa a próxima sessão na aba `treino`; e o treino ativo nunca é atualizado após mudança de nível.
6. **Barreiras severas de acessibilidade, contraste WCAG 2.2 e usabilidade para idosos (Alto):** falhas de contraste em CTAs primários (`2,31:1` no botão verde `"Iniciar treino"` e `3,09:1`/`1,24:1` em `"Continuar"` do avatar), textos de erro (`3,91:1`/`3,66:1`) e rótulos (`11–12px`, `2,86:1` a `4,31:1`); alvos de `28×28dp` no calendário confirmados na árvore de acessibilidade do Android; TalkBack anunciando nomes de emojis nas abas e ocultando o texto do banner de boas-vindas (`accessibilityLabel="Aviso"`); ausência de cronômetro numérico e de instruções durante o exercício; e fragmentação estética com 7 tons de azul.
7. **Ausência de persistência de sessão, navegação nativa e testes automatizados (Alto):** sem armazenamento local de sessão, sem `BackHandler` global no Android, sem tratamento de teclado nos formulários e com 0% de testes automatizados ou linter configurado.

### Riscos mais relevantes
- Comprometimento de contas e dados pessoais (CPF, histórico de saúde/exercícios) por ausência de autenticação por token.
- Bloqueio completo de tarefas essenciais e abandono por usuários idosos devido aos becos sem saída em `TelaFeedback` (<50%) e `TelaRedefinirSenha`, teclado cobrindo campos, botões/textos de baixo contraste, fechamento acidental do app no botão Voltar e perda silenciosa de treinos concluídos sem rede.
- Vazamento acidental de credenciais/configurações locais (`.env` e `.idea` versionados no Git; arquivo `.jks` presente na raiz em pasta sincronizada na nuvem).

### Avaliação da maturidade técnica e de UX/UI
**Maturidade inicial / pré-produção (protótipo evoluído para MVP), com nota ponderada de UX/UI de 4,4 / 10,0 (*Insatisfatório* — ver Seção 12.10).** O domínio de negócio está bem representado e o módulo `telas/ranking/` demonstra boa direção para o público idoso, mas falta endurecimento de engenharia e de design de produto (segurança, eliminação de becos sem saída, contraste WCAG 2.2, responsividade real, persistência, tratamento de falhas de rede, preparação de loja e suíte mínima de testes).

### Conclusão sobre a condição atual do projeto
O projeto **não está em condições técnicas nem de experiência do usuário adequadas para publicação imediata em produção**. São necessárias correções prioritárias em segurança (em conjunto com o backend), eliminação dos becos sem saída (`TelaFeedback` <50% e `TelaRedefinirSenha`), contraste WCAG 2.2/acessibilidade para terceira idade, layout/Safe Area, confiabilidade do salvamento de sessões, configuração de FCM/metadados de loja e fluxos de navegação antes de uma liberação ampla.

---

## 3. Metodologia utilizada

- **Áreas inspecionadas:** arquitetura geral, configuração Expo/EAS/TypeScript/Git, todos os módulos de navegação, estado, serviços REST, notificações push, hooks de execução/áudio/timer, todas as telas e subcomponentes visuais, tipos/DTOs, utilitários e assets estáticos.
- **Arquivos e módulos analisados:** inspeção integral de 100% dos arquivos-fonte do projeto (`index.ts`, `app.json`, `eas.json`, `package.json`, `tsconfig.json`, `.env`, `.gitignore`, `AGENTS.md`, `CLAUDE.md`, `.claude/settings.json`, `estrutura/*`, `hooks/*`, `services/*`, `telas/*`, `telas/ranking/*`, `telas/treinoExecucao/*`, `types/*`, `utils/*` e metadados dos arquivos em `assets/`).
- **Ferramentas utilizadas:** inspeção estática manual de código, compilador TypeScript (`tsc`), `npm audit`, `expo install --check`, `git status` / `git ls-files` / `git grep` e `image-size` (binário local em `node_modules/.bin`).
- **Comandos executados (somente leitura, sem alterar arquivos ou dependências):**
  - `npx --no-install tsc --noEmit`
  - `npx --no-install tsc --noEmit --noUnusedLocals --noUnusedParameters`
  - `npx --no-install expo install --check`
  - `npm audit`
  - `git status --short` e `git ls-files .env .idea *.jks *.pem`
  - `git grep` para busca de código morto, `any`, logs e supressões de lint
  - Inspeção de dimensões e peso dos PNGs em `assets/` via `image-size`
  
- **Testes realizados:** verificação de tipos TypeScript, análise de código não utilizado, checagem de compatibilidade de dependências Expo e auditoria de vulnerabilidades de pacotes.
- **Limitações encontradas (itens não validados em execução):**
  - Não havia dispositivo físico, emulador Android ou simulador iOS em execução durante a auditoria; portanto, comportamento visual em tempo real, FPS, consumo real de memória em runtime, reprodução de vídeos YouTube/MP4, leitores de tela (TalkBack/VoiceOver) e recebimento de push notifications não foram executados ao vivo.
  - O repositório do backend (`exercicios-app-backend`) não faz parte deste workspace; validações de backend (ex.: regras de autorização ou rate limiting server-side) foram avaliadas apenas pelo contrato consumido pelo frontend em `services/treinoService.ts`.
  - Nenhum build EAS/Gradle/Xcode foi disparado para respeitar a diretriz de não executar builds destrutivos ou alterações externas.
  - Não existem testes automatizados nem configuração de ESLint no repositório.

---

## 4. Indicadores gerais

| Área | Resultado | Observações |
|---|---|---|
| Arquitetura | Requer melhorias | Separação básica por pastas existe, mas `FluxoTelas.tsx` (673 linhas) e `TelaInicio.tsx` (993 linhas) concentram responsabilidades excessivas e duplicam regras/tipos. |
| Qualidade do código | Requer melhorias | `tsc --noEmit` passa em modo `strict`, porém há código morto (`InstrucoesExercicio.tsx`, `formatTempo.ts`, `buscarTreinoAtivo`), 19 símbolos não utilizados, 2 `any`, 10 supressões de `exhaustive-deps` e ausência de ESLint. |
| Funcionalidades | Insatisfatório | Erros de salvamento de treino são engolidos silenciosamente, `erroVideo` não reseta entre exercícios, botão voltar em `TelaInstrucao` não funciona, voltar de `TelaFeedback` cria nova sessão, logout aponta para aba errada e treino não atualiza após progressão de nível. |
| UI/UX | Insatisfatório | Nota ponderada **4,4 / 10,0** (Seção 12). Apesar do tom empático e do bom acabamento em `telas/ranking/`, há dois becos sem saída críticos (`TelaFeedback` <50% e `TelaRedefinirSenha`), 7 tons de azul, 3 padrões de modal, 4 sistemas de ícones, título de treino duplicado, fricção de 3 cliques para treinar, hierarquia invertida em `AcoesTreino` e ausência de instruções/timer numérico na execução. |
| Responsividade | Insatisfatório | Nota **3,5 / 10,0** (Seção 12). Moldura fixa `390×720` confirmada em Android real (`1080×2400`) desperdiçando ~25% da tela e causando corte em smartphones compactos (`360×640`), formulários sem `KeyboardAvoidingView`/`ScrollView`, `TelaTreinoExecucao`/`TelaDescanso`/`TelaFeedback` sem rolagem e `SafeAreaView` legada incompatível com `edgeToEdgeEnabled: true`. |
| Navegação | Insatisfatório | Nota **4,5 / 10,0** (Seção 12 — Navegação e AI). Roteamento manual via estados locais sem histórico, sem deep links, sem `BackHandler` global no Android, desmontagem das abas ao abrir `TelaEscolhaAvatar`, conflito terminológico (`Fase`/`Nível`/`Categoria`) e beco sem saída sem saída em `TelaFeedback`. |
| Gerenciamento de estado | Requer melhorias | Estado local centralizado em `FluxoTelas` gera prop drilling, fetches redundantes (`/perfil` 2x no login, `/engajamento` duplicado entre Início e Ranking) e estados obsoletos (treino e data `hoje`). |
| APIs e integrações | Requer melhorias | Contrato organizado em `treinoService.ts`, mas sem autenticação por token, 3 endpoints sem timeout, tratamento inconsistente de `payload.error`, sem cancelamento de requisições e sem validação de payload. |
| Persistência | Insatisfatório | Nenhuma persistência local implementada; fechar o app exige novo login e impede continuidade de sessão ou retomada de treino. |
| Desempenho | Requer melhorias | Assets PNG superdimensionados (`4,85 MB` em 6 imagens; ~`25 MB` em RAM na `TelaFeedback`) e requisições redundantes. Medições em runtime não avaliadas por limitação do ambiente. |
| Segurança | Insatisfatório | Ausência de token de autenticação (risco de IDOR), redefinição de senha apenas com CPF, `WebView` com `originWhitelist={['*']}` e validação frágil de domínio, `.env`/`.idea` versionados, `.jks` na raiz e 13 vulnerabilidades no `npm audit`. |
| Acessibilidade | Insatisfatório | Nota **4,2 / 10,0** (Seção 12). Módulo de ranking é referência positiva, mas falhas graves de contraste WCAG 2.2 AA (`1,24:1` a `4,31:1` em CTAs, erros e legendas), textos de `11–12px`, alvos de `28×28dp` no calendário confirmados no Android, TalkBack lendo emojis nas abas e mascarando o banner de boas-vindas, e toast de 6s para textos longos comprometem o uso por idosos. |
| Compatibilidade | Insatisfatório | Falta `android.googleServicesFile` (quebra push no Android em produção), falta `ios.bundleIdentifier`, nome técnico no launcher (`exercicios_app_frontend`), `expo-av` depreciado e conflito `edgeToEdgeEnabled` vs `SafeAreaView` legada. |
| Testes | Insatisfatório | Zero testes automatizados (unitários, integração, componentes ou E2E) e nenhuma automação de lint/CI. |

---

## 5. Problemas identificados

### [SEC-001] Ausência de autenticação por token (JWT/sessão) e exposição a IDOR nas requisições da API

- **Categoria:** Segurança / APIs
- **Severidade:** CRÍTICA
- **Grau de confiança:** CONFIRMADO
- **Arquivo(s) envolvido(s):** `services/treinoService.ts`, `estrutura/FluxoTelas.tsx`
- **Localização no código:** `services/treinoService.ts:57-77, 100-104, 196-248`
- **Descrição:** O endpoint `POST /login` retorna apenas `{ participanteId, nome, cpf }`, sem nenhum token de acesso/refresh ou cookie de sessão. Todas as requisições autenticadas subsequentes enviam somente o identificador numérico `participanteId` na URL, no corpo JSON ou no cabeçalho `x-participante-id`, sem cabeçalho `Authorization`.
- **Evidência encontrada:**
  ```ts
  // services/treinoService.ts:57-61, 196-201
  export interface ParticipanteLogado {
    participanteId: number;
    nome: string;
    cpf: string;
  }
  const response = await fetchComTimeout(`${API_BASE_URL}/engajamento?participanteId=${participanteId}`, {
    headers: { 'x-participante-id': String(participanteId) },
  });
  ```
- **Impacto:** Qualquer cliente que conheça ou enumere `participanteId` (inteiro sequencial) pode ler perfil/CPF mascarado/histórico de saúde, alterar avatar, registrar/remover push token, iniciar/encerrar treinos e enviar avaliações em nome de outros participantes (Insecure Direct Object Reference — IDOR).
- **Cenário em que ocorre:** Em toda requisição feita à API após o login.
- **Recomendação de correção:** Implementar autenticação baseada em token (ex.: JWT curto + refresh token) no backend e enviar `Authorization: Bearer <token>` em um cliente HTTP centralizado no frontend, armazenando o token com `expo-secure-store` e derivando o participante autenticado no servidor a partir do token (nunca de `participanteId` enviado pelo cliente).

---

### [SEC-002] Redefinição de senha sem etapa de verificação de identidade

- **Categoria:** Segurança / Fluxo de Negócio
- **Severidade:** CRÍTICA
- **Grau de confiança:** CONFIRMADO
- **Arquivo(s) envolvido(s):** `telas/TelaRedefinirSenha.tsx`, `services/treinoService.ts`
- **Localização no código:** `telas/TelaRedefinirSenha.tsx:35-59`, `services/treinoService.ts:79-91`
- **Descrição:** O fluxo "Esqueceu sua senha?" no frontend coleta apenas `cpf` e `novaSenha` e chama diretamente `PATCH /senha`, sem código de verificação (OTP via e-mail/SMS), pergunta de segurança ou aprovação administrativa. *(Atualização da auditoria de UX/UI em execução: o backend `exercicios-app-backend` já passou a exigir `dataNascimento` em `PATCH /senha`, rejeitando com HTTP `400 "Data de nascimento é obrigatória"` o payload atual do app — o que, embora mitigue parcialmente o risco no servidor, quebra 100% da redefinição de senha no aplicativo; ver `[UX-007]` na Seção 12.11.)*
- **Evidência encontrada:**
  ```ts
  // services/treinoService.ts:79-85
  export async function redefinirSenha(cpf: string, novaSenha: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/senha`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cpf, novaSenha }),
    });
  ```
- **Impacto:** Qualquer pessoa de posse do CPF de um participante pode sobrescrever sua senha e assumir a conta (Account Takeover), dado que o CPF não é um segredo.
- **Cenário em que ocorre:** Sempre que a tela `TelaRedefinirSenha` é utilizada.
- **Recomendação de correção:** Introduzir verificação fora de banda (código temporário por e-mail/SMS/WhatsApp com expiração e limite de tentativas, ou token de redefinição emitido pela equipe do estudo) antes de permitir `PATCH /senha`.

---

### [UX-001] Layout principal preso em moldura fixa de mockup (`390×720`) e `SafeAreaView` legada incompatível com `edgeToEdgeEnabled`

- **Categoria:** Responsividade / UI/UX / Compatibilidade
- **Severidade:** CRÍTICA
- **Grau de confiança:** CONFIRMADO
- **Arquivo(s) envolvido(s):** `estrutura/FluxoTelas.tsx`, `telas/TelaLogin.tsx`, `telas/TelaRedefinirSenha.tsx`, `telas/TelaEscolhaAvatar.tsx`, `telas/TelaTreinoExecucao.tsx`, `app.json`
- **Localização no código:** `estrutura/FluxoTelas.tsx:5, 496-519`, `telas/TelaLogin.tsx:95-111`, `app.json:23`
- **Descrição:** O container principal das abas (`phoneShell`) usa dimensões fixas de protótipo web (`maxWidth: 390`, `height: 720`, `borderRadius: 22`) dentro de `phoneShellWrap` com `padding: 20`. As telas de autenticação e avatar repetem o mesmo padrão (`maxWidth: 390, maxHeight: 720`). Além disso, `FluxoTelas` e `TelaTreinoExecucao` usam `SafeAreaView` importada de `react-native` (ignorada no Android e depreciada no RN 0.81), enquanto `app.json` habilita `"edgeToEdgeEnabled": true` e `react-native-safe-area-context` não está instalada.
- **Evidência encontrada:**
  ```ts
  // estrutura/FluxoTelas.tsx:496-508
  phoneShellWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, paddingVertical: 20 },
  phoneShell: { width: '100%', maxWidth: 390, height: 720, borderRadius: 22, overflow: 'hidden', ... }
  ```
- **Impacto:** Em smartphones compactos ou com altura útil inferior a `760dp`, o aplicativo sofre corte vertical (incluindo tab bar ou cabeçalho). Em telas maiores/tablets, o app aparece como uma caixa pequena flutuando com margens vazias. No Android 15+ (edge-to-edge obrigatório), conteúdo pode sobrepor a barra de status e a barra de gestos inferior.
- **Cenário em que ocorre:** Em praticamente todos os dispositivos móveis reais Android e iOS.
- **Recomendação de correção:** Remover a moldura fixa `phoneShell` em plataformas nativas (`flex: 1, width: '100%'` preenchendo a tela toda; restringir `maxWidth` apenas em `Platform.OS === 'web'` se desejado). Instalar `react-native-safe-area-context`, envolver o app com `<SafeAreaProvider>` e aplicar `<SafeAreaView>` / `useSafeAreaInsets()` corretamente no topo e na bottom bar.

---

### [COMPAT-001] Notificações push no Android sem configuração de FCM (`googleServicesFile`) para produção

- **Categoria:** Compatibilidade / Publicação / Integrações
- **Severidade:** CRÍTICA
- **Grau de confiança:** CONFIRMADO
- **Arquivo(s) envolvido(s):** `app.json`, `services/pushNotifications.ts`
- **Localização no código:** `app.json:18-42`, `services/pushNotifications.ts:86-97`
- **Descrição:** O app depende de `Notifications.getExpoPushTokenAsync({ projectId })` para enviar lembretes fora do app, mas `app.json` não declara `android.googleServicesFile` (arquivo `google-services.json` do Firebase). Sem isso, em builds standalone da Play Store (EAS Build), o Firebase Android não é inicializado e `getExpoPushTokenAsync` lança erro, que é silenciado no `catch` de `pushNotifications.ts`. Ademais, não existe listener para tratar o toque do usuário na notificação (`addNotificationResponseReceivedListener`).
- **Evidência encontrada:**
  - `app.json:18-26` contém apenas `adaptiveIcon`, `edgeToEdgeEnabled`, `predictiveBackGestureEnabled` e `package` — sem `googleServicesFile`.
  - `services/pushNotifications.ts:86-97` chama `getExpoPushTokenAsync` dentro de um `try/catch` que apenas executa `console.warn`.
- **Impacto:** 100% dos usuários Android instalados pela Play Store deixarão de registrar o push token e nunca receberão os lembretes de treino (padrão, repetido e semanal), sem nenhum alerta visível.
- **Cenário em que ocorre:** Em builds nativos Android (`production` / `preview` via EAS Build).
- **Recomendação de correção:** Configurar projeto no Firebase para o pacote `com.lifesystems.meraki`, adicionar o `google-services.json` via `android.googleServicesFile` (ou secret de arquivo no EAS), configurar credenciais FCM V1 no EAS (`eas credentials`), remover a chave legada `notification` de `app.json` mantendo apenas o plugin `expo-notifications` e adicionar listener de resposta à notificação.

---

### [SEC-003] Arquivos `.env` e `.idea` versionados no Git e keystore `.jks` presente na raiz do projeto

- **Categoria:** Segurança / DevOps
- **Severidade:** ALTA
- **Grau de confiança:** CONFIRMADO
- **Arquivo(s) envolvido(s):** `.env`, `.gitignore`, `.idea/*`, `joaov1821__exercicios_app_frontend_OLD_1.jks`
- **Localização no código:** `.gitignore:15, 35`; saída de `git ls-files` e listagem de arquivos da raiz.
- **Descrição:** Embora `.gitignore` liste `.env` (linha 35), `git ls-files` confirmou que `.env` já está rastreado no índice do Git, assim como 7 arquivos de `.idea/` (incluindo `.idea/caches/deviceStreaming.xml` com 107 KB). Adicionalmente, há um arquivo de chave de assinatura Android (`.jks`) salvo diretamente na raiz do workspace (em diretório sincronizado pelo OneDrive). Observa-se também que variáveis `EXPO_PUBLIC_*` são embutidas em texto claro no bundle JS final.
- **Evidência encontrada:**
  ```text
  $ git ls-files .env .idea *.jks *.pem
  .env
  .idea/.gitignore
  .idea/caches/deviceStreaming.xml
  ...
  # Arquivo presente na raiz (não rastreado pelo Git, mas no diretório local):
  joaov1821__exercicios_app_frontend_OLD_1.jks (2.192 bytes)
  ```
- **Impacto:** Alto risco de commit futuro de segredos em `.env`, poluição do repositório com cache de IDE e exposição da chave privada de assinatura Android (`.jks`) fora de um cofre seguro.
- **Cenário em que ocorre:** Operação contínua de desenvolvimento e controle de versão.
- **Recomendação de correção:** Remover `.env` e `.idea/` do índice do Git (`git rm --cached`), adicionar `.idea/` ao `.gitignore`, criar um `.env.example` sem segredos, nunca colocar segredos em variáveis `EXPO_PUBLIC_*` e mover a keystore `.jks` para armazenamento seguro (cofre de credenciais / EAS Credentials), excluindo-a da pasta do projeto.

---

### [SEC-004] WebView permissiva (`originWhitelist={['*']}`) e validação insegura de host do YouTube

- **Categoria:** Segurança / Mídia
- **Severidade:** ALTA
- **Grau de confiança:** CONFIRMADO
- **Arquivo(s) envolvido(s):** `telas/treinoExecucao/ExercicioMidia.tsx`
- **Localização no código:** `telas/treinoExecucao/ExercicioMidia.tsx:34-42, 50-80, 147-155`
- **Descrição:** A função `isYouTubeUrl` valida o domínio usando `hostname.endsWith(entry)`, o que aceita domínios arbitrários que apenas terminem com `youtube.com` ou `youtu.be` (ex.: `atacante-youtube.com`). Além disso, o `<WebView>` usa `originWhitelist={['*']}`, `javaScriptEnabled` e `domStorageEnabled` sem `onShouldStartLoadWithRequest`, permitindo navegação para qualquer URL ou esquema. Na montagem do embed, o `videoId` não é sanitizado/escapado ao ser interpolado em `playlist=${videoId}`.
- **Evidência encontrada:**
  ```ts
  // telas/treinoExecucao/ExercicioMidia.tsx:38, 147-155
  return YOUTUBE_HOSTS.some((entry) => hostname.endsWith(entry));
  ...
  <WebView source={{ uri: sourceUri }} javaScriptEnabled domStorageEnabled originWhitelist={['*']} />
  ```
- **Impacto:** Caso o campo `videoUrl` da API seja manipulado ou contenha links externos inesperados, a WebView pode carregar páginas arbitrárias ou redirecionar o usuário para fora do embed seguro.
- **Cenário em que ocorre:** Ao renderizar qualquer exercício identificado como URL do YouTube em dispositivos móveis.
- **Recomendação de correção:** Validar igualdade exata de hostname (`YOUTUBE_HOSTS.includes(hostname)`), validar o `videoId` com regex estrita (`/^[A-Za-z0-9_-]{11}$/`), restringir `originWhitelist={['https://*']}` e filtrar navegações em `onShouldStartLoadWithRequest` apenas para domínios de embed do YouTube.

---

### [BUG-001] Falhas de rede em `registrarProgresso` e `finalizarSessao` são silenciosamente ignoradas, causando perda de dados

- **Categoria:** Funcionalidade / Confiabilidade / APIs
- **Severidade:** ALTA
- **Grau de confiança:** CONFIRMADO
- **Arquivo(s) envolvido(s):** `hooks/useTreinoExecucao.ts`, `estrutura/FluxoTelas.tsx`
- **Localização no código:** `hooks/useTreinoExecucao.ts:124, 137-141, 235-239`; `estrutura/FluxoTelas.tsx:130-144`
- **Descrição:** As chamadas `registrarProgresso(...)` e `finalizarSessao(...)` são disparadas sem `await` e possuem `.catch(() => {})`, engolindo qualquer falha de rede, timeout ou erro HTTP 4xx/5xx. O estado muda imediatamente para `'CONCLUIDA'` ou `'INTERROMPIDA'` e, ao avançar, `FluxoTelas` marca `treinouHoje = true` localmente (quando ≥50%) e abre `TelaFeedback`, podendo disparar `POST /avaliacoes` antes mesmo de `PATCH /sessoes/:id/finalizar` terminar — ou quando ela falhou.
- **Evidência encontrada:**
  ```ts
  // hooks/useTreinoExecucao.ts:124, 137-141
  registrarProgresso(sessaoIdRef.current ?? 0, itemAtual.exercicioId, serieAtualRef.current).catch(() => {});
  ...
  finalizarSessao(sessaoIdRef.current ?? 0, {
    status: 'CONCLUIDA',
    tempoRealizadoSegundos: registroFinal.tempoRealizadoSegundos,
    percentualConcluido: calcularPercentual(proximosItens, treino),
  }).catch(() => {});
  ```
- **Impacto:** O participante conclui o treino, vê mensagem de parabéns e bloqueio de treino diário no app, mas a sessão pode ficar aberta/incompleta no servidor — perdendo pontos, medalhas, avanço de nível e registro clínico da pesquisa.
- **Cenário em que ocorre:** Queda momentânea de Wi-Fi/4G, timeout de 10s ou erro temporário do servidor durante o treino ou ao finalizar.
- **Recomendação de correção:** Aguardar (`await`) `finalizarSessao` com indicador de carregamento e botão de "Tentar novamente" em caso de erro antes de transicionar para `TelaFeedback`; implementar fila de retry/backoff (ou fila persistida localmente) para `registrarProgresso` e `finalizarSessao`, e não enviar `sessaoId` `0` quando `sessaoIdRef.current` for nulo.

---

### [BUG-002] Estado `erroVideo` não é reiniciado ao avançar para o próximo exercício

- **Categoria:** Funcionalidade / Mídia
- **Severidade:** ALTA
- **Grau de confiança:** CONFIRMADO
- **Arquivo(s) envolvido(s):** `telas/treinoExecucao/ExercicioMidia.tsx`
- **Localização no código:** `telas/treinoExecucao/ExercicioMidia.tsx:89, 136, 181`
- **Descrição:** O componente mantém `const [erroVideo, setErroVideo] = React.useState(false)`, mas não possui `useEffect` resetando `erroVideo` para `false` quando `videoUrl` (ou `sourceUri`) muda. Como `<ExercicioMidia>` permanece montado (exceto quando desmonta durante `DESCANSO`, mas não se houver troca direta ou se falhar no mesmo ciclo), qualquer erro de carga deixa `erroVideo = true` até a desmontagem completa. (Observação: entre séries há transição para `TelaDescanso` que desmonta `ExercicioMidia`, mitigando parcialmente entre séries, porém o bug persiste sempre que `videoUrl` mudar enquanto `ExercicioMidia` permanecer montado ou em retentativas sem desmontar.)
- **Evidência encontrada:**
  ```ts
  // telas/treinoExecucao/ExercicioMidia.tsx:89, 136
  const [erroVideo, setErroVideo] = React.useState(false);
  ...
  {sourceUri && !erroVideo ? ( ... ) : ( <Text>Não foi possível carregar o vídeo.</Text> )}
  ```
- **Impacto:** Se o vídeo falhar por instabilidade transitória de rede, não há botão de tentar novamente e qualquer mudança de `videoUrl` sem desmontagem mantém a tela travada no placeholder de erro.
- **Cenário em que ocorre:** Falha temporária ao carregar vídeo de um exercício ou atualização dinâmica de `videoUrl`.
- **Recomendação de correção:** Resetar `setErroVideo(false)` em `useEffect([sourceUri])` e oferecer botão de "Recarregar vídeo" no placeholder de erro.

---

### [BUG-003] Voltar da tela de feedback reinicia a execução do treino (`POST /sessoes`) e botão voltar da tela de instruções é inoperante

- **Categoria:** Navegação / Funcionalidade
- **Severidade:** ALTA
- **Grau de confiança:** CONFIRMADO
- **Arquivo(s) envolvido(s):** `estrutura/FluxoTelas.tsx`, `telas/TelaInstrucao.tsx`, `telas/TelaFeedback.tsx`
- **Localização no código:** `estrutura/FluxoTelas.tsx:119-128, 202-243`, `telas/TelaInstrucao.tsx:64-70, 127`
- **Descrição:** Em `FluxoTelas`, `handleBackPress` realiza duas operações incorretas:
  1. Quando `screenIndex === 'feedback'`, volta para `'execucao'`, remontando `TelaTreinoExecucao` e disparando um novo `POST /sessoes` para um treino recém-finalizado (gerando erro 409 ou sessão duplicada).
  2. Quando `screenIndex === 'intro'`, `handleBackPress` não faz nada; assim, o botão `←` exibido no primeiro card de `TelaInstrucao` não possui nenhum efeito.
- **Evidência encontrada:**
  ```ts
  // estrutura/FluxoTelas.tsx:119-128
  const handleBackPress = () => {
    if (screenIndex === 'feedback') {
      setScreenIndex('execucao');
      return;
    }
    if (screenIndex === 'execucao') {
      setScreenIndex('intro');
    }
  };
  ```
- **Impacto:** Botão visível sem ação em `TelaInstrucao` (confusão para usuários idosos) e lógica incorreta no retorno de `TelaFeedback` (embora `TelaFeedback` atualmente nem renderize botão usando `onBackPress`, o handler está quebrado se ativado).
- **Cenário em que ocorre:** Ao tocar na seta `←` na primeira tela de `TelaInstrucao` (card 0).
- **Recomendação de correção:** Em `handleBackPress`, quando `screenIndex === 'intro'`, retornar para `setAbaAtiva('inicio')` (ou ocultar o botão `←` no card 0); em `'feedback'`, nunca retornar para `'execucao'` (permitir sair para `'inicio'` apenas após confirmar ou remover `onBackPress` de `TelaFeedback`).

---

### [BUG-004] Logout redireciona o próximo login para a aba `treino` e preserva erros anteriores

- **Categoria:** Funcionalidade / Estado
- **Severidade:** ALTA
- **Grau de confiança:** CONFIRMADO
- **Arquivo(s) envolvido(s):** `estrutura/FluxoTelas.tsx`
- **Localização no código:** `estrutura/FluxoTelas.tsx:249-264`
- **Descrição:** Ao executar `handleLogout`, a função chama `setAbaAtiva('treino')` em vez de `'inicio'`, não limpa `redefinirSenhaError`, `avatarError`, `feedbackError` e não reseta `treinoLoading`.
- **Evidência encontrada:**
  ```ts
  // estrutura/FluxoTelas.tsx:259-263
  setTreinouHoje(false);
  setAbaAtiva('treino');
  setScreenIndex('intro');
  setLoginError(null);
  setEtapa('login');
  ```
- **Impacto:** Se o usuário sair da conta e fizer login novamente (ou outro participante entrar no mesmo aparelho), o app abre diretamente na aba **Treino** em vez de **Início** (pulando o calendário, o banner de boas-vindas e a pergunta "deseja refazer esse treino?"), além de poder exibir mensagens de erro residuais da sessão anterior.
- **Cenário em que ocorre:** Em todo logout seguido de novo login sem fechar o app.
- **Recomendação de correção:** Alterar para `setAbaAtiva('inicio')`, resetar todos os estados de erro (`setRedefinirSenhaError(null)`, `setAvatarError(null)`, `setFeedbackError(null)`) e `setTreinoLoading(true)` no `handleLogout`.

---

### [BUG-005] Treino ativo nunca é recarregado após conclusão de sessão ou mudança de nível/dia

- **Categoria:** Fluxo de Negócio / Sincronização de Estado
- **Severidade:** ALTA
- **Grau de confiança:** CONFIRMADO
- **Arquivo(s) envolvido(s):** `estrutura/FluxoTelas.tsx`
- **Localização no código:** `estrutura/FluxoTelas.tsx:307-320`
- **Descrição:** A chamada `buscarTreinoAtivoDoParticipante(participanteLogado.participanteId)` só existe dentro do callback `onSubmit` da `TelaLogin`. O estado `treino` nunca volta a ser consultado após finalizar uma sessão, enviar feedback, fazer pull-to-refresh na `TelaInicio` ou retornar no dia seguinte com o app em segundo plano.
- **Evidência encontrada:** `git grep buscarTreinoAtivoDoParticipante` aponta apenas uma chamada em todo o projeto: `estrutura/FluxoTelas.tsx:310`.
- **Impacto:** Ao concluir a última sessão de um nível e evoluir para o próximo nível/fase (ou quando o pesquisador altera o treino prescrito no backend), o participante continua vendo e executando o treino obsoleto até fazer logout e login novamente.
- **Cenário em que ocorre:** Após concluir a sessão que muda o nível do participante, ou após atualização do plano de treino pelo pesquisador enquanto o app está aberto.
- **Recomendação de correção:** Extrair `carregarTreinoAtivo` e recarregá-lo após `handleFeedbackSubmit`, no pull-to-refresh da `TelaInicio` e ao retornar do background (`AppState`) quando mudar o dia.

---

### [BUG-006] `tempoRealizadoSegundos` inclui tempo pausado e `continuarTreino` despausa treino que já estava pausado

- **Categoria:** Regras de Negócio / Execução de Treino
- **Severidade:** ALTA
- **Grau de confiança:** CONFIRMADO
- **Arquivo(s) envolvido(s):** `hooks/useTreinoExecucao.ts`
- **Localização no código:** `hooks/useTreinoExecucao.ts:87-92, 207-224`
- **Descrição:**
  1. `tempoDecorridoSegundos()` retorna `Math.round((Date.now() - inicioRef.current) / 1000)` sem subtrair os intervalos em que o treino ficou em `'PAUSADO'` ou com o modal de confirmação aberto.
  2. Em `pedirFinalizar`, se `status` já era `'PAUSADO'`, `statusAnteriorRef.current` permanece como `'EXECUTANDO'` ou `'DESCANSO'`; ao cancelar o modal (`continuarTreino`), o hook chama `countdown.resume()` e restaura `statusAnteriorRef.current`, retomando automaticamente um treino que o usuário havia pausado deliberadamente.
- **Evidência encontrada:**
  ```ts
  // hooks/useTreinoExecucao.ts:87-92, 219-224
  const tempoDecorridoSegundos = useCallback(() => {
    if (inicioRef.current === null) return 0;
    return Math.round((Date.now() - inicioRef.current) / 1000);
  }, []);
  const continuarTreino = useCallback(() => {
    setIsConfirmModalOpen(false);
    countdown.resume();
    setStatus(statusAnteriorRef.current);
  }, []);
  ```
- **Impacto:** Dados de duração de treino enviados ao estudo clínico ficam inflados em pausas longas; e o usuário pausado é surpreendido pelo timer voltando a correr ao fechar o diálogo de finalização.
- **Cenário em que ocorre:** Sempre que o usuário pausa o treino e depois finaliza ou abre/cancela o modal "Finalizar treino".
- **Recomendação de correção:** Acumular o tempo total pausado (`tempoPausadoMsRef`) para subtrair de `Date.now() - inicioRef.current`, e registrar um booleano `estavaPausadoAntesDoModalRef` para não retomar o timer automaticamente em `continuarTreino` se o usuário já estava pausado.

---

### [BUG-007] Vídeos do YouTube não pausam com o treino e ignoram a velocidade prescrita

- **Categoria:** Funcionalidade / Mídia
- **Severidade:** ALTA
- **Grau de confiança:** CONFIRMADO
- **Arquivo(s) envolvido(s):** `telas/treinoExecucao/ExercicioMidia.tsx`
- **Localização no código:** `telas/treinoExecucao/ExercicioMidia.tsx:88, 101-118, 137-156`
- **Descrição:** O efeito de pausa (`isPaused`) e a velocidade de execução (`velocidade` / `taxaReproducao`) atuam apenas em `nativeVideoRef` (`expo-av` `<Video>`) e `webVideoRef` (`<video>`). Para URLs do YouTube (`<WebView>` ou `<iframe>`), não há integração com a YouTube IFrame Player API: o vídeo continua rodando em loop quando o participante pausa o treino e ignora `velocidadeExecucao` configurada pelo pesquisador.
- **Evidência encontrada:** `telas/treinoExecucao/ExercicioMidia.tsx:137-156` renderiza apenas `<WebView source={{ uri: sourceUri }} ... />` sem `ref`, `injectedJavaScript` ou controle de estado `isPaused`/`playbackRate`.
- **Impacto:** Dessincronização entre o vídeo demonstrativo e o estado pausado do exercício, além de descumprimento da cadência/velocidade prescrita para exercícios hospedados no YouTube.
- **Cenário em que ocorre:** Em qualquer exercício cuja `videoUrl` aponte para YouTube e o usuário pause o treino ou o exercício tenha `velocidadeExecucao !== 1`.
- **Recomendação de correção:** Usar a YouTube IFrame Player API via HTML controlado no `WebView` (ou `react-native-youtube-iframe`) enviando comandos `pauseVideo()`, `playVideo()` e `setPlaybackRate(taxaReproducao)`, ou padronizar hospedagem direta de MP4/HLS via `expo-video`.

---

### [UX-002] Telas de formulário sem `KeyboardAvoidingView` e sem `ScrollView`

- **Categoria:** Responsividade / UI/UX
- **Severidade:** ALTA
- **Grau de confiança:** CONFIRMADO
- **Arquivo(s) envolvido(s):** `telas/TelaLogin.tsx`, `telas/TelaRedefinirSenha.tsx`, `telas/TelaEscolhaAvatar.tsx`
- **Localização no código:** `telas/TelaLogin.tsx:35-91`, `telas/TelaRedefinirSenha.tsx:63-139`, `telas/TelaEscolhaAvatar.tsx:52-111`
- **Descrição:** Nenhuma das três telas com `TextInput` utiliza `KeyboardAvoidingView` ou `ScrollView`. Em `TelaRedefinirSenha` há cabeçalho grande + 3 campos + texto de regra + botão dentro de `View` estática; em `TelaEscolhaAvatar` há 2 cartões de imagem com `height: 250` acima do campo `"Nome do avatar"` e do botão `"Continuar"`.
- **Evidência encontrada:** Imports de `TelaLogin.tsx:2`, `TelaRedefinirSenha.tsx:2` e `TelaEscolhaAvatar.tsx:3-11` não incluem `KeyboardAvoidingView` nem `ScrollView`.
- **Impacto:** Ao tocar nos campos de senha ou nome do avatar, o teclado virtual cobre o próprio campo sendo digitado e o botão de confirmação, sem permitir rolagem para visualizar o que está sendo digitado ou submeter o formulário.
- **Cenário em que ocorre:** Ao preencher senha em `TelaLogin`, qualquer campo de senha em `TelaRedefinirSenha` ou o nome do avatar em `TelaEscolhaAvatar` em smartphones físicos.
- **Recomendação de correção:** Envolver os formulários em `KeyboardAvoidingView` (`behavior={Platform.OS === 'ios' ? 'padding' : 'height'}`) combinada com `ScrollView` (`keyboardShouldPersistTaps="handled"` e `contentContainerStyle={{ flexGrow: 1 }}`), além de configurar `returnKeyType` e `onSubmitEditing` para navegação fluida entre campos.

---

### [UX-003] `TelaTreinoExecucao` sem rolagem real e risco de corte de botões/títulos

- **Categoria:** Responsividade / UI/UX
- **Severidade:** ALTA
- **Grau de confiança:** CONFIRMADO
- **Arquivo(s) envolvido(s):** `telas/TelaTreinoExecucao.tsx`, `telas/treinoExecucao/ExercicioHeader.tsx`, `telas/treinoExecucao/TelaDescanso.tsx`
- **Localização no código:** `telas/TelaTreinoExecucao.tsx:131, 174-182`; `telas/treinoExecucao/ExercicioHeader.tsx:19-22`; `telas/treinoExecucao/TelaDescanso.tsx:30-46`
- **Descrição:** Apesar do estilo se chamar `scrollContent`, o container em `TelaTreinoExecucao.tsx:131` é um `<View>`, não um `<ScrollView>`. A soma vertical fixa dos filhos (`ExercicioHeader` ~66dp + `ExercicioMidia` 260dp + `timerWrap` ~80dp + `StatsRow` ~82dp + `AcoesTreino` ~154dp ≈ 642dp) deixa margem mínima em telas compactas ou com fonte ampliada pelo sistema. Além disso, `ExercicioHeader` não aplica `flex: 1` no `View` que envolve o título do exercício, e `TelaDescanso` usa `AnelProgresso` fixo de `260×260dp` sem rolagem.
- **Evidência encontrada:**
  ```tsx
  // telas/TelaTreinoExecucao.tsx:131
  <View style={styles.scrollContent}>
  // telas/treinoExecucao/ExercicioHeader.tsx:19-22
  <View>
    <Text style={styles.legenda}>{`Exercício ${indice}/${total}`}</Text>
    <Text style={styles.titulo}>{nome}</Text>
  </View>
  ```
- **Impacto:** Nomes longos de exercícios estouram a lateral direita da tela, e o botão `"Finalizar Treino"` pode ficar cortado/inacessível em celulares compactos ou com escala de fonte aumentada.
- **Cenário em que ocorre:** Dispositivos de tela pequena (ex.: 5"–5.8"), nomes longos de exercícios ou usuários idosos com tamanho de fonte ampliado no Android/iOS.
- **Recomendação de correção:** Substituir `<View style={styles.scrollContent}>` por `<ScrollView contentContainerStyle={styles.scrollContent}>` (idem para `TelaDescanso` e `TelaFeedback`), aplicar `flex: 1` no bloco de título de `ExercicioHeader`, tornar a altura do vídeo e do `AnelProgresso` proporcionais à altura da viewport (`useWindowDimensions`).

---

### [UX-004] Lacunas importantes de acessibilidade para o público idoso (alvos de toque, leitor de tela e escala de fonte)

- **Categoria:** Acessibilidade / UI/UX
- **Severidade:** ALTA
- **Grau de confiança:** CONFIRMADO
- **Arquivo(s) envolvido(s):** `telas/TelaInicio.tsx`, `estrutura/FluxoTelas.tsx`, `telas/TelaLogin.tsx`, `telas/TelaRedefinirSenha.tsx`, `telas/TelaInstrucao.tsx`, `telas/TelaPerfil.tsx`, `telas/treinoExecucao/AcoesTreino.tsx`, `telas/treinoExecucao/ExercicioHeader.tsx`, `telas/treinoExecucao/ModalFinalizarTreino.tsx`, `telas/ranking/TabelaRanking.tsx`
- **Localização no código:** `telas/TelaInicio.tsx:800-806`; `estrutura/FluxoTelas.tsx:468-480`; `telas/TelaLogin.tsx:68, 74, 82`; `telas/TelaPerfil.tsx:210-218`; `telas/treinoExecucao/ModalFinalizarTreino.tsx:143-164`; `telas/ranking/TabelaRanking.tsx:115-143`
- **Descrição:** Embora o projeto seja voltado ao público idoso (TecnoAging), há múltiplas violações de diretrizes WCAG / Material / Apple HIG:
  - Células interativas do calendário têm `28×28dp` (`hitSlop={2}` → `32×32dp`, abaixo do mínimo recomendado de `44–48dp`).
  - Diversos controles interativos não declaram `accessibilityRole` nem `accessibilityLabel` (botões da tab bar em `FluxoTelas`, ícones de mostrar/ocultar senha, botão voltar de `TelaRedefinirSenha`/`TelaEscolhaAvatar`/`TelaInstrucao`/`ExercicioHeader`, botões de `AcoesTreino` e `ModalFinalizarTreino`).
  - Botões com altura rígida (`height: 44` em `ModalFinalizarTreino` e `TelaInicio` modal; `height: 46` em `AcoesTreino`) cortam texto quando o usuário aumenta o tamanho da fonte no sistema operacional.
  - `TabelaRanking` reserva `238dp` em colunas fixas (`34 + 4×44 + paddings`), comprimindo o nome do participante e causando truncamento severo em telas estreitas ou fontes grandes.
  - Botão `"Sair da conta"` em `TelaPerfil` efetua logout imediato sem diálogo de confirmação, facilitando saída acidental.
- **Evidência encontrada:** `styles.diaBadge: { width: 28, height: 28 }` (`TelaInicio.tsx:800-802`); `tabButton` sem `accessibilityRole="tab"` ou `accessibilityState={{ selected: ativo }}` (`FluxoTelas.tsx:468-473`); `onPress={onLogout}` direto sem `Alert.alert` (`TelaPerfil.tsx:212`).
- **Impacto:** Dificuldade motora para tocar em datas do calendário, incompatibilidade parcial com TalkBack/VoiceOver, corte de rótulos com fonte aumentada e risco de logout acidental.
- **Cenário em que ocorre:** Uso cotidiano por idosos, usuários com baixa visão (fonte ampliada) ou usuários de leitores de tela.
- **Recomendação de correção:** Garantir área mínima tocável de `44–48dp` (inclusive no calendário), substituir `height` rígido por `minHeight` + `paddingVertical` em botões/cards, adicionar `accessibilityRole`/`accessibilityLabel`/`accessibilityState` em todos os elementos interativos, adicionar confirmação antes do logout e ajustar larguras responsivas na `TabelaRanking`.

---

### [NAV-001] Ausência de roteador nativo, de `BackHandler` global no Android e desmontagem das abas ao trocar avatar

- **Categoria:** Navegação / Estado
- **Severidade:** ALTA
- **Grau de confiança:** CONFIRMADO
- **Arquivo(s) envolvido(s):** `estrutura/FluxoTelas.tsx`
- **Localização no código:** `estrutura/FluxoTelas.tsx:62-64, 362-402, 413-460`
- **Descrição:** Toda a navegação é controlada por três estados em `FluxoTelas` (`etapa`, `abaAtiva`, `screenIndex`). Não há `BackHandler` tratando o botão físico/gesto Voltar do Android (exceto em `ModalPremios`). Além disso, `if (etapa === 'escolhaAvatar') return ...` (linha 362) faz retorno antecipado, desmontando toda a árvore principal (`TelaInicio`, `TelaPerfil`, `TelaEngajamento`) quando o usuário acessa "Alterar Avatar" pelo Perfil.
- **Evidência encontrada:** Busca por `BackHandler` em todo o projeto retorna apenas `telas/ranking/ModalPremios.tsx:3, 45`. Em `FluxoTelas.tsx:362`, o retorno condicional desmonta as abas montadas nas linhas 430-460.
- **Impacto:** No Android, pressionar "Voltar" durante um treino em andamento ou na redefinição de senha encerra/minimiza o app imediatamente (sem pausar ou confirmar saída). E alterar o avatar zera o estado da `TelaInicio` (disparando novamente o banner de boas-vindas e refazendo chamadas de API ao voltar).
- **Cenário em que ocorre:** Uso do gesto/botão Voltar do Android em qualquer tela; fluxo Perfil → Alterar Avatar → Voltar/Salvar.
- **Recomendação de correção:** Adotar `@react-navigation/native` (ou `expo-router`) para gerenciar pilhas, abas, botão voltar do Android e deep links de forma padrão — ou, como mitigação imediata, implementar um `BackHandler` centralizado em `FluxoTelas` (acionando `pedirFinalizar` na execução) e renderizar `TelaEscolhaAvatar` como modal/stack sem desmontar as abas.

---

### [API-001] Ausência completa de persistência local de sessão e suporte offline

- **Categoria:** Persistência / Experiência do Usuário
- **Severidade:** ALTA
- **Grau de confiança:** CONFIRMADO
- **Arquivo(s) envolvido(s):** `estrutura/FluxoTelas.tsx`, `package.json`
- **Localização no código:** `estrutura/FluxoTelas.tsx:73`, `package.json:11-26`
- **Descrição:** O estado `participante` existe apenas em memória (`React.useState`). Não há `expo-secure-store`, `@react-native-async-storage/async-storage` ou qualquer camada de armazenamento local instalada no `package.json`.
- **Evidência encontrada:** `package.json:11-26` não contém nenhuma biblioteca de storage; `FluxoTelas.tsx:62, 73` sempre inicia em `etapa = 'login'` e `participante = null`.
- **Impacto:** Toda vez que o sistema operacional encerra o processo em segundo plano ou o usuário fecha e reabre o app (inclusive ao tocar em uma notificação push de lembrete), ele precisa digitar CPF e senha novamente — grande barreira de retenção para idosos. Além disso, quedas de conexão durante o treino resultam em perda de progresso.
- **Cenário em que ocorre:** Ao fechar e reabrir o aplicativo ou quando o Android/iOS recolhe memória em background.
- **Recomendação de correção:** Persistir sessão/token de autenticação com `expo-secure-store` (validando a sessão no boot com tela de splash/loading) e avaliar armazenamento local de fila de conclusão de treino com `@react-native-async-storage/async-storage` para sincronização posterior em caso de queda de rede.

---

### [COMPAT-002] Configurações incompletas para publicação em lojas e uso de pacote depreciado (`expo-av`)

- **Categoria:** Compatibilidade / Publicação
- **Severidade:** ALTA
- **Grau de confiança:** CONFIRMADO
- **Arquivo(s) envolvido(s):** `app.json`, `package.json`, `AGENTS.md`, `hooks/useBipeContagem.ts`, `telas/treinoExecucao/ExercicioMidia.tsx`
- **Localização no código:** `app.json:3, 15-17, 38-41`; `package.json:13-14`; `AGENTS.md:3`
- **Descrição:**
  1. `app.json` define `"name": "exercicios_app_frontend"`, que é o texto exibido abaixo do ícone no celular do usuário (em vez de `"Meraki"`).
  2. `ios` em `app.json` não define `bundleIdentifier`, impossibilitando builds/submissão iOS.
  3. `app.json` mistura a configuração legada `"notification"` (linhas 38-41) com o plugin `"expo-notifications"` (linhas 30-37).
  4. O app usa `expo-av` (`Audio` em `useBipeContagem.ts` e `Video` em `ExercicioMidia.tsx`), biblioteca oficialmente depreciada no Expo SDK 54 (substituída por `expo-audio` e `expo-video`).
  5. `AGENTS.md` referencia documentação do Expo `v57.0.0`, divergindo da versão instalada (`~54.0.37`).
- **Evidência encontrada:** `app.json:3` (`"name": "exercicios_app_frontend"`), `app.json:15-17` (sem `bundleIdentifier`), `package.json:14` (`"expo-av": "~16.0.8"`).
- **Impacto:** Aparência amadora no aparelho do usuário (nome técnico no launcher), bloqueio de publicação iOS e risco de quebra em futuras atualizações de SDK Expo.
- **Cenário em que ocorre:** Ao gerar builds de produção para Play Store e App Store.
- **Recomendação de correção:** Atualizar `expo.name` para `"Meraki"`, adicionar `ios.bundleIdentifier` (ex.: `com.lifesystems.meraki`), remover a chave legada `expo.notification`, planejar migração de `expo-av` para `expo-audio` + `expo-video` e alinhar `AGENTS.md` à versão real do SDK.

---

### [TEST-001] Ausência total de testes automatizados, linter e verificações de qualidade

- **Categoria:** Testes / Qualidade de Código
- **Severidade:** ALTA
- **Grau de confiança:** CONFIRMADO
- **Arquivo(s) envolvido(s):** `package.json`
- **Localização no código:** `package.json:5-10, 27-30`
- **Descrição:** Não existe nenhum arquivo de teste (`*.test.*`, `*.spec.*`), framework de testes (`jest`, `jest-expo`, `@testing-library/react-native`), teste E2E (Maestro/Detox) ou ferramenta de lint (`eslint`, `eslint-config-expo`) instalada ou configurada.
- **Evidência encontrada:** `package.json` contém apenas os scripts `start`, `android`, `ios` e `web`; `devDependencies` tem somente `@types/react` e `typescript`.
- **Impacto:** Regressões em regras críticas (como cálculo de 50%, máquina de estados de execução/descanso, logout, formatação de CPF e chamadas da API) passam despercebidas até chegar aos usuários finais.
- **Cenário em que ocorre:** Em toda evolução ou correção de código.
- **Recomendação de correção:** Configurar `eslint` (`eslint-config-expo`), adicionar scripts `typecheck`, `lint` e `test` no `package.json`, e criar testes unitários com `jest-expo` + `@testing-library/react-native` cobrindo `useCountdown`, `useTreinoExecucao`, `treinoService`, `utils/*` e fluxos críticos de `FluxoTelas`.

---

### [SEC-005] Dependências com vulnerabilidades conhecidas reportadas pelo `npm audit`

- **Categoria:** Segurança / Dependências
- **Severidade:** MÉDIA
- **Grau de confiança:** CONFIRMADO
- **Arquivo(s) envolvido(s):** `package.json`, `package-lock.json`
- **Localização no código:** Árvore de dependências transitivas (`node_modules`)
- **Descrição:** A execução de `npm audit` identificou **13 vulnerabilidades (2 críticas, 5 altas e 6 moderadas)** em dependências transitivas: `cross-spawn` (crítica), `shell-quote` (crítica), `@xmldom/xmldom`, `brace-expansion`, `image-size`, `js-yaml`, `postcss` (altas), além de `glob`, `minimatch`, `@expo/cli`, `@expo/fingerprint` e `@expo/metro-config` (moderadas).
- **Evidência encontrada:** Saída de `npm audit`: `13 vulnerabilities (6 moderate, 5 high, 2 critical)`.
- **Impacto:** Embora grande parte atinja ferramentas de build/CLI (não executadas diretamente no aparelho do usuário final), vulnerabilidades críticas como `cross-spawn` (command injection no Windows) e `shell-quote` expõem máquinas de desenvolvimento e ambientes de CI/CD.
- **Cenário em que ocorre:** Durante execução de scripts locais/CI e resolução de pacotes de build.
- **Recomendação de correção:** Revisar e aplicar atualizações compatíveis (`npm audit fix` sem `--force`, avaliando `overrides` quando seguro) e planejar atualização controlada de SDK Expo para sanar avisos vinculados ao `@expo/cli` / `@expo/metro-config`.

---

### [BUG-008] Condição de corrida ao desmontar `TelaTreinoExecucao` durante `iniciarSessao` e ausência de guarda para `treino.itens` vazio

- **Categoria:** Funcionalidade / Confiabilidade / Hooks
- **Severidade:** MÉDIA
- **Grau de confiança:** CONFIRMADO
- **Arquivo(s) envolvido(s):** `hooks/useTreinoExecucao.ts`
- **Localização no código:** `hooks/useTreinoExecucao.ts:70, 95-103, 172-186`
- **Descrição:** O `useEffect` que dispara `iniciarSessao(treino.id, participanteId)` não possui flag de cancelamento (`cancelado = true` no cleanup). Se o usuário desmontar a tela antes da resposta HTTP, o callback tenta atualizar estado e iniciar o timer (`countdown.start()`), além de deixar uma sessão aberta órfã no backend. Além disso, o hook pressupõe `treino.itens.length > 0`: se a API devolver um treino sem exercícios (`itens: []`), `treino.itens[0].duracaoEstimadaSegundos` (linha 100) e `exercicioAtual.exercicio.nome` em `TelaTreinoExecucao` lançam `TypeError` derrubando o app.
- **Evidência encontrada:**
  ```ts
  // hooks/useTreinoExecucao.ts:100, 172-178
  countdown.reset(treino.itens[0].duracaoEstimadaSegundos);
  ...
  useEffect(() => {
    iniciarSessao(treino.id, participanteId).then(({ sessaoId }) => {
      sessaoIdRef.current = sessaoId;
      setSessaoId(sessaoId);
      countdown.start();
    })...
  }, []);
  ```
- **Impacto:** Possível crash imediato caso exista um treino mal cadastrado sem itens, e vazamento de timer/sessão órfã em cancelamentos rápidos.
- **Cenário em que ocorre:** Treino retornado com `itens: []` ou saída abrupta da tela durante latência de rede no `POST /sessoes`.
- **Recomendação de correção:** Validar `treino.itens.length === 0` antes de iniciar a execução (exibindo estado vazio amigável) e adicionar `let ativo = true` + `AbortController` no `useEffect` de `iniciarSessao`.

---

### [BUG-009] Banner de boas-vindas pode travar aberto na tela e referência de data `hoje` não atualiza após a meia-noite

- **Categoria:** Funcionalidade / Hooks
- **Severidade:** MÉDIA
- **Grau de confiança:** CONFIRMADO
- **Arquivo(s) envolvido(s):** `telas/TelaInicio.tsx`
- **Localização no código:** `telas/TelaInicio.tsx:169, 346-357`
- **Descrição:**
  1. O `useEffect` que dispara `mostrarBanner()` tem `[dados, loading]` nas dependências e limpa `bannerTimeoutRef.current` no seu cleanup. Se `dados` atualizar dentro dos 6 segundos iniciais (ex.: usuário troca o mês do calendário ou puxa para atualizar), o timer de fechamento automático é cancelado e nunca recriado (pois `bannerJaExibidoRef.current` já é `true`), deixando o banner fixo sobre o topo da tela até ser tocado.
  2. `const hoje = React.useMemo(() => new Date(), [])` congela a data na montagem inicial; se o app permanecer em segundo plano na virada do dia, o destaque do dia atual no calendário e `ehMesAtual` ficam defasados.
- **Evidência encontrada:**
  ```ts
  // telas/TelaInicio.tsx:169, 346-357
  const hoje = React.useMemo(() => new Date(), []);
  ...
  React.useEffect(() => {
    if (!loading && dados && !bannerJaExibidoRef.current) { ... mostrarBanner(); }
    return () => { if (bannerTimeoutRef.current) clearTimeout(bannerTimeoutRef.current); };
  }, [dados, loading]);
  ```
- **Impacto:** Toast de boas-vindas preso cobrindo parte da tela e destaque de "hoje" incorreto após virada de data.
- **Cenário em que ocorre:** Troca de mês ou pull-to-refresh nos primeiros 6 segundos após o login; uso contínuo entre dois dias sem fechar o app.
- **Recomendação de correção:** Mover o cleanup de `bannerTimeoutRef` para um `useEffect(..., [])` exclusivo de desmontagem e atualizar a data de referência ao retornar do background (`AppState`) ou ao tornar a aba visível.

---

### [BUG-010] `formatarMembroDesde` vulnerável a fuso horário e datas inválidas (`"undefined NaN"`)

- **Categoria:** Funcionalidade / Dados
- **Severidade:** MÉDIA
- **Grau de confiança:** CONFIRMADO
- **Arquivo(s) envolvido(s):** `telas/TelaPerfil.tsx`
- **Localização no código:** `telas/TelaPerfil.tsx:32-35`
- **Descrição:** `formatarMembroDesde` instancia `new Date(dataIso)` sem verificar `Number.isNaN(data.getTime())`. Se `dataIso` vier vazia ou fora de formato, exibe `"undefined NaN"`. Além disso, strings ISO somente com data (`"YYYY-MM-DD"`) são interpretadas como UTC `00:00`, o que no fuso do Brasil (`UTC-3`) recua para o dia anterior (ex.: `"2026-01-01"` vira `"Dezembro 2025"`).
- **Evidência encontrada:**
  ```ts
  // telas/TelaPerfil.tsx:32-35
  function formatarMembroDesde(dataIso: string): string {
    const data = new Date(dataIso);
    return `${MESES[data.getMonth()]} ${data.getFullYear()}`;
  }
  ```
- **Impacto:** Exibição de mês/ano incorreto no perfil do participante ou texto quebrado `"undefined NaN"`.
- **Cenário em que ocorre:** Datas de adesão no dia 1º do mês retornadas em formato `YYYY-MM-DD` (ou string de data inválida).
- **Recomendação de correção:** Fazer parsing explícito de ano/mês (ou usar `getUTCMonth()`/`getUTCFullYear()` para datas `YYYY-MM-DD`) e retornar fallback (ex.: `'—'`) caso a data seja inválida.

---

### [BUG-011] Validações incompletas em formulários e possibilidade de pular escolha obrigatória de avatar

- **Categoria:** Funcionalidade / Validação / UX
- **Severidade:** MÉDIA
- **Grau de confiança:** CONFIRMADO
- **Arquivo(s) envolvido(s):** `telas/TelaLogin.tsx`, `telas/TelaRedefinirSenha.tsx`, `estrutura/FluxoTelas.tsx`
- **Localização no código:** `telas/TelaLogin.tsx:26-33`; `telas/TelaRedefinirSenha.tsx:42-45`; `estrutura/FluxoTelas.tsx:281, 341-348, 372`
- **Descrição:**
  1. `TelaLogin` permite enviar CPF vazio/incompleto e senha vazia para a API, e não limpa `loginError` quando o usuário edita os campos ou navega para `redefinirSenha` e volta.
  2. `TelaRedefinirSenha` valida CPF apenas por comprimento (`length !== 11`), aceitando sequências inválidas (`000.000.000-00`), não limpa `redefinirSenhaError` ao voltar e redireciona para o login após sucesso sem nenhuma confirmação visual de que a senha foi alterada.
  3. No primeiro login (quando `perfil.avatarGenero === null`), `FluxoTelas.tsx:372` passa `onBackPress={() => setEtapa(participante ? 'app' : 'login')}` para `TelaEscolhaAvatar`: tocar na seta `←` pula o onboarding do avatar e leva o participante direto para o app sem avatar salvo.
- **Evidência encontrada:** `TelaLogin.tsx:26-33` (nenhuma validação antes de `onSubmit`); `FluxoTelas.tsx:345-347` (redireciona para `'login'` sem feedback); `FluxoTelas.tsx:372` (`setEtapa(participante ? 'app' : 'login')`).
- **Impacto:** Requisições desnecessárias, incerteza do usuário ao redefinir senha e quebra da regra de onboarding do avatar no primeiro acesso.
- **Cenário em que ocorre:** Envio de formulários com dados incompletos, redefinição bem-sucedida de senha ou clique em voltar durante a escolha inicial de avatar.
- **Recomendação de correção:** Validar dígitos verificadores de CPF e campos obrigatórios no cliente, limpar mensagens de erro ao alterar inputs/trocar etapa, exibir aviso de sucesso após redefinir senha e ocultar/bloquear `onBackPress` em `TelaEscolhaAvatar` quando o usuário ainda não possuir avatar configurado.

---

### [BUG-012] Falta de guarda contra `fase` inesperada no ranking e ausência de indicador de carregamento no retry

- **Categoria:** Confiabilidade / UI/UX
- **Severidade:** MÉDIA
- **Grau de confiança:** CONFIRMADO
- **Arquivo(s) envolvido(s):** `telas/ranking/TabelaRanking.tsx`, `telas/ranking/ModalPremios.tsx`, `telas/TelaInicio.tsx`, `telas/TelaPerfil.tsx`, `telas/TelaEngajamento.tsx`
- **Localização no código:** `telas/ranking/TabelaRanking.tsx:44, 83`; `telas/ranking/ModalPremios.tsx:39`; `telas/TelaInicio.tsx:402-407`; `telas/TelaPerfil.tsx:105-107`; `telas/TelaEngajamento.tsx:67-69`
- **Descrição:**
  1. `corDaFase[fase]` em `TabelaRanking` e `ModalPremios` assume que a API sempre retornará exatamente `'INICIANTE' | 'INTERMEDIARIO' | 'AVANCADO'`; qualquer outro valor (ou `undefined`) causa crash ao acessar `cor.fundo`.
  2. Nos estados de erro de `TelaInicio`, `TelaPerfil` e `TelaEngajamento`, tocar em `"Tentar novamente"` chama `carregar()` sem reativar `setLoading(true)`, deixando a tela parada no erro durante toda a requisição (até 10s de timeout) sem feedback visual e permitindo múltiplos cliques simultâneos.
  3. Em `TabelaRanking.tsx:83`, falta concordância singular/plural (`"1 participantes nesta fase"`).
- **Evidência encontrada:** `const cor = corDaFase[fase];` sem fallback (`TabelaRanking.tsx:44`); `onPress={carregar}` sem `setLoading(true)` (`TelaPerfil.tsx:105`, `TelaEngajamento.tsx:67`).
- **Impacto:** Risco de crash em evolução futura de fases da API e sensação de botão travado ao tentar reconectar após erro de rede.
- **Cenário em que ocorre:** Falha de rede inicial seguida de toque em "Tentar novamente"; ou retorno de fase não mapeada pela API.
- **Recomendação de correção:** Usar fallback `corDaFase[fase] ?? corDaFase.INICIANTE`, ativar estado de carregamento (e desabilitar o botão) no retry das três telas e corrigir pluralização em `TabelaRanking`.

---

### [API-002] Endpoints de login/senha/avatar sem timeout e padronização incompleta da camada HTTP

- **Categoria:** APIs / Confiabilidade
- **Severidade:** MÉDIA
- **Grau de confiança:** CONFIRMADO
- **Arquivo(s) envolvido(s):** `services/treinoService.ts`
- **Localização no código:** `services/treinoService.ts:51-111`
- **Descrição:** As funções `login` (L64), `redefinirSenha` (L80) e `salvarAvatar` (L100) chamam `fetch(...)` diretamente em vez de `fetchComTimeout(...)`, podendo ficar pendentes indefinidamente (`Entrando...` / `Salvando...`) em conexões instáveis. Além disso, `tratarResposta` (L51-55) não extrai `payload.error` enviado pelo backend, exibindo mensagens técnicas como `"(status 400)"` ou `"(status 500)"` ao usuário final, e nenhuma resposta JSON possui validação de estrutura em runtime.
- **Evidência encontrada:**
  ```ts
  // services/treinoService.ts:51-55, 64
  async function tratarResposta(response: Response, mensagemErro: string): Promise<void> {
    if (!response.ok) throw new Error(`${mensagemErro} (status ${response.status})`);
  }
  const response = await fetch(`${API_BASE_URL}/login`, { ... }); // sem fetchComTimeout
  ```
- **Impacto:** Travamento indefinido de botões de submit sob perda de pacotes e exibição de códigos HTTP crus para usuários leigos.
- **Cenário em que ocorre:** Login, redefinição de senha ou salvamento de avatar sob rede móvel ruim; erros 4xx/5xx em endpoints que usam `tratarResposta`.
- **Recomendação de correção:** Centralizar todas as chamadas em um único helper HTTP com `fetchComTimeout`, suporte a `AbortSignal` externo, leitura segura de `payload.error` (com mensagens amigáveis por faixa de status HTTP) e validação defensiva dos DTOs.

---

### [API-003] Chamadas redundantes à API no login e a cada troca para a aba Ranking

- **Categoria:** APIs / Desempenho / Estado
- **Severidade:** MÉDIA
- **Grau de confiança:** CONFIRMADO
- **Arquivo(s) envolvido(s):** `estrutura/FluxoTelas.tsx`, `telas/TelaInicio.tsx`, `telas/TelaPerfil.tsx`, `telas/TelaEngajamento.tsx`
- **Localização no código:** `estrutura/FluxoTelas.tsx:293, 413-460`; `telas/TelaInicio.tsx:188-191`; `telas/TelaPerfil.tsx:68-70`
- **Descrição:** Logo após `login()`:
  1. `FluxoTelas.tsx:293` executa `GET /participantes/:id/perfil`. Assim que `etapa` vira `'app'`, `TelaPerfil` já é montada (oculta via `display: 'none'`) e dispara imediatamente um **segundo** `GET /participantes/:id/perfil`.
  2. `TelaInicio` busca `GET /engajamento` apenas para exibir o card "Seu Progresso". Ao tocar na aba Ranking, `TelaEngajamento` é montada do zero (pois usa renderização condicional `{abaAtiva === 'ranking' && ...}`) e dispara novo `GET /engajamento` com spinner de tela cheia a cada troca de aba.
- **Evidência encontrada:** `FluxoTelas.tsx:293` + `FluxoTelas.tsx:448-460` + `TelaPerfil.tsx:68-70` (duplo `/perfil`); `TelaInicio.tsx:190` + `TelaEngajamento.tsx:35` (`/engajamento` duplicado).
- **Impacto:** Consumo desnecessário de rede/bateria, aumento de carga no backend e latência perceptível ao alternar para a aba Ranking.
- **Cenário em que ocorre:** A cada login e em toda navegação entre as abas Início ↔ Ranking.
- **Recomendação de correção:** Compartilhar dados do servidor com TanStack Query (React Query) ou contexto de cache com invalidação controlada após ações de mutação (salvar avatar, finalizar treino, enviar avaliação).

---

### [UX-005] Inconsistência de modais (risco de z-index/tab bar clicável), paleta fragmentada e swipe acidental em `TelaInstrucao`

- **Categoria:** UI/UX / Consistência
- **Severidade:** MÉDIA
- **Grau de confiança:** CONFIRMADO
- **Arquivo(s) envolvido(s):** `telas/ranking/ModalPremios.tsx`, `telas/treinoExecucao/ModalFinalizarTreino.tsx`, `telas/TelaInicio.tsx`, `telas/TelaInstrucao.tsx`, `estrutura/FluxoTelas.tsx`
- **Localização no código:** `telas/ranking/ModalPremios.tsx:57, 98-104`; `telas/treinoExecucao/ModalFinalizarTreino.tsx:82, 113-119`; `telas/TelaInstrucao.tsx:80-96, 139-143`
- **Descrição:**
  1. O app usa 3 implementações diferentes de modal: `<Modal>` nativo em `TelaInicio`, `<View style={StyleSheet.absoluteFillObject}>` em `ModalPremios` (que **não cobre a bottom tab bar**, deixando-a clicável enquanto o modal está aberto) e `<View>` absoluto sem `zIndex`/`elevation` em `ModalFinalizarTreino` (suscetível no Android a ficar abaixo de `WebView`/`Video`).
  2. Em `TelaInstrucao`, o `PanResponder` interpreta um swipe para a esquerda (`dx < -50`) no card 2 como `onPrimaryPress()`, podendo iniciar o treino acidentalmente enquanto o usuário tenta rolar a lista de materiais; além disso, a tela exibe um emoji (`🏋️`/`🧘‍♀️`/`🤖`) em vez do `AvatarImagem` escolhido pelo participante.
  3. Há 4 tonalidades diferentes de azul primário espalhadas no app (`#4467f2`, `#3b5cff`, `#3856df`, `#2e5be6`) e mistura de emojis de sistema (que variam entre Android/iOS) com ícones vetoriais.
- **Evidência encontrada:** `ModalPremios.tsx:57` dentro de `phoneContent` acima da `tabBar` (`FluxoTelas.tsx:412-464`); `ModalFinalizarTreino.tsx:113-119` sem `elevation`/`zIndex`; `TelaInstrucao.tsx:90-92` (`if (gestureState.dx < -50) handlePrimary()`).
- **Impacto:** Quebra de consistência visual, risco de sobreposição incorreta de modal sobre vídeo no Android e início não intencional de treino por gesto horizontal.
- **Cenário em que ocorre:** Ao abrir "Como ganhar prêmios" no Ranking, abrir "Finalizar treino" durante exercício com vídeo/WebView no Android ou deslizar o dedo na lista de materiais de `TelaInstrucao`.
- **Recomendação de correção:** Padronizar todos os modais usando `<Modal transparent>` do React Native (ou componente `AppModal` único), centralizar tokens de design (`theme/colors.ts`, `theme/typography.ts`), substituir emojis da tab bar/perfil/instrução por ícones vetoriais e `AvatarImagem`, e restringir o gesto de swipe em `TelaInstrucao` apenas à alternância entre cards (exigindo clique explícito no botão `"Iniciar treino"`).

---

### [PERF-001] Imagens PNG superdimensionadas sem otimização (`4,85 MB` em 6 arquivos)

- **Categoria:** Desempenho / Bundle Size / Memória
- **Severidade:** MÉDIA
- **Grau de confiança:** CONFIRMADO
- **Arquivo(s) envolvido(s):** `assets/bonecos/Esforco_Barra_01_Facil.png`, `Esforco_Barra_02_Medio.png`, `Esforco_Barra_03_Dificil.png`, `Esforco_Barra_04_MuitoDificil.png`, `assets/avatares/avatar_feminino.png`, `avatar_masculino.png`, `telas/TelaFeedback.tsx`, `telas/AvatarImagem.tsx`
- **Localização no código:** `telas/TelaFeedback.tsx:34-39, 72, 152-160`; `telas/AvatarImagem.tsx:25-33`
- **Descrição:** As 4 ilustrações da escala de esforço têm `1254×1254 px` (entre `864 KB` e `1.159 KB` cada — **`4,12 MB`** no total), embora sejam exibidas simultaneamente em `TelaFeedback` com altura máxima de `100dp`. Em memória RAM decodificada (RGBA 32-bit), 4 imagens `1254×1254` consomem cerca de **`25,2 MB`** simultaneamente. Os 2 avatares (`725×1200 px`, `735 KB` combinados) também são carregados em resolução completa para miniaturas de `40×56 dp` na `TelaInicio`.
- **Evidência encontrada:** Medição direta via `image-size`:
  - `Esforco_Barra_01_Facil.png`: `1254x1254` (`1152.3 KB`)
  - `Esforco_Barra_02_Medio.png`: `1254x1254` (`864.4 KB`)
  - `Esforco_Barra_03_Dificil.png`: `1254x1254` (`1159.1 KB`)
  - `Esforco_Barra_04_MuitoDificil.png`: `1254x1254` (`940.2 KB`)
  - `avatar_feminino.png`: `725x1200` (`233.9 KB`), `avatar_masculino.png`: `723x1200` (`501.4 KB`)
- **Impacto:** Aumento desnecessário do tamanho do AAB/APK, pico de consumo de memória ao abrir `TelaFeedback` (especialmente em aparelhos Android de entrada usados por idosos) e decodificação mais lenta.
- **Cenário em que ocorre:** Download do app e abertura de `TelaFeedback`, `TelaEscolhaAvatar`, `TelaInicio` e `TelaPerfil`.
- **Recomendação de correção:** Redimensionar as imagens para no máximo `3x` do tamanho exibido (ex.: `320×320` ou `400×400 px` para os bonecos de esforço) e convertê-las para **WebP** comprimido (redução estimada > 85% em disco e memória).

---

### [ARCH-001] Concentração de responsabilidades ("God Components") e duplicação de tipos/regras

- **Categoria:** Arquitetura / Manutenibilidade
- **Severidade:** MÉDIA
- **Grau de confiança:** CONFIRMADO
- **Arquivo(s) envolvido(s):** `estrutura/FluxoTelas.tsx`, `telas/TelaInicio.tsx`, `telas/TelaInstrucao.tsx`, `telas/TelaPerfil.tsx`, `services/treinoService.ts`, `types/treino.ts`, `types/engajamento.ts`, `types/perfil.ts`, `utils/avatar.ts`
- **Localização no código:** `estrutura/FluxoTelas.tsx:61-489` (673 linhas); `telas/TelaInicio.tsx:158-657` (993 linhas)
- **Descrição:**
  - `FluxoTelas.tsx` acumula controle de autenticação, fluxo de telas, barra inferior, chamadas de API, regra de negócio de 50% de séries concluídas (duplicada em `useTreinoExecucao.ts:47-54`) e layout de shell.
  - `TelaInicio.tsx` mistura calendário interativo, animação de toast de boas-vindas, modal de refazer treino, busca de 2 domínios da API e 3 cartões de resumo em quase 1.000 linhas.
  - Tipos idênticos estão duplicados em múltiplos módulos: `GeneroAvatar` em 3 arquivos (`services/treinoService.ts:93`, `types/perfil.ts:1`, `utils/avatar.ts:3`) e `FaseTreino` em 2 arquivos (`types/engajamento.ts:1`, `types/treino.ts:20`).
  - Helpers idênticos estão duplicados: `formatarDuracao` e `LABEL_FASE` em `TelaInicio.tsx:93-110` e `TelaInstrucao.tsx:22-39`; lista de meses em `TelaInicio.tsx:76-89` e `TelaPerfil.tsx:17-30`.
- **Evidência encontrada:** Contagem direta de linhas e definições duplicadas nos arquivos listados.
- **Impacto:** Custo elevado de manutenção, maior risco de divergência de regras de negócio entre telas e dificuldade para testar módulos isoladamente.
- **Cenário em que ocorre:** Ao adicionar novas telas, alterar regras de gamificação/treino ou corrigir bugs de estado.
- **Recomendação de correção:** Extrair contextos/stores separados (ex.: `AuthContext`, `TreinoContext`), decompor `TelaInicio` em componentes menores (`CalendarioMensal`, `BannerBoasVindas`, `ModalPerguntaRefazer`, `CardProximoTreino`) e consolidar tipos/helpers compartilhados em `types/` e `utils/`.

---

### [ARCH-002] Código morto, símbolos/props não utilizados, uso de `any` e 10 supressões de `exhaustive-deps`

- **Categoria:** Qualidade de Código
- **Severidade:** MÉDIA
- **Grau de confiança:** CONFIRMADO
- **Arquivo(s) envolvido(s):** `telas/treinoExecucao/InstrucoesExercicio.tsx`, `utils/formatTempo.ts`, `services/treinoService.ts`, `telas/TelaFeedback.tsx`, `telas/treinoExecucao/ExercicioMidia.tsx`, `telas/ranking/CartaoSemana.tsx`, `telas/ranking/GraficoEsforco.tsx`, `telas/TelaEngajamento.tsx`, `estrutura/FluxoTelas.tsx`, `hooks/useTreinoExecucao.ts`, `telas/TelaInicio.tsx`
- **Localização no código:**
  - Arquivos/exports órfãos: `telas/treinoExecucao/InstrucoesExercicio.tsx` (nunca importado), `utils/formatTempo.ts` (nunca importado), `services/treinoService.ts:113` (`buscarTreinoAtivo` nunca chamada).
  - Props mortas: `telas/TelaFeedback.tsx:55, 58-62` (`onBackPress`, `nomeTreino`, `fase`, `nivel`, `quantidadeExercicios`, `duracaoTotalSegundos`).
  - Variáveis/imports/estilos não usados: `FluxoTelas.tsx:32` (`TreinoExercicioDTO`), `CartaoSemana.tsx:23` (`semanasSeguidasCompletas`, `semanasParaEstrela`), `TelaEngajamento.tsx:150` (`botaoPremiosTexto`), `GraficoEsforco.tsx:102` (`legenda`), além de 10 imports `React` redundantes com `"jsx": "react-jsx"`.
  - Uso explícito de `any`: `ExercicioMidia.tsx:90-91` (`useRef<any>(null)`).
  - Supressões de hooks: 8× `// eslint-disable-next-line react-hooks/exhaustive-deps` em `hooks/useTreinoExecucao.ts` e 2× em `telas/TelaInicio.tsx`.
- **Evidência encontrada:** `npx --no-install tsc --noEmit --noUnusedLocals --noUnusedParameters` reportou **19 erros** (`TS6133`/`TS6196`), complementados por `git grep`.
- **Impacto:** Código enganoso para novos desenvolvedores (ex.: `InstrucoesExercicio` implementada mas nunca exibida, props passadas para `TelaFeedback` sem efeito) e risco de closures obsoletas mascaradas por supressões em `useTreinoExecucao`.
- **Cenário em que ocorre:** Manutenção contínua e evolução dos hooks de treino.
- **Recomendação de correção:** Remover ou integrar explicitamente `InstrucoesExercicio` (se exigida pelo requisito funcional), limpar funções/props/estilos mortos, tipar refs de `ExercicioMidia` (`Video` / `HTMLVideoElement`) sem `any`, habilitar `noUnusedLocals`/`noUnusedParameters` no CI e refatorar `useTreinoExecucao` para eliminar as supressões de `exhaustive-deps`.

---

### [SEC-006] Logs de console em produção e exposição de URL técnica/debug na interface

- **Categoria:** Segurança / Qualidade de Código
- **Severidade:** BAIXA
- **Grau de confiança:** CONFIRMADO
- **Arquivo(s) envolvido(s):** `services/pushNotifications.ts`, `telas/treinoExecucao/ExercicioMidia.tsx`
- **Localização no código:** `services/pushNotifications.ts:65, 93, 105`; `telas/treinoExecucao/ExercicioMidia.tsx:190, 193-195`
- **Descrição:** `pushNotifications.ts` chama `console.warn` sem checar `__DEV__`. `ExercicioMidia.tsx` exibe a `videoUrl` bruta no card de erro (linha 190) e mantém um texto de depuração (`YouTube embed: {sourceUri}`) visível no alvo Web (linhas 193-195).
- **Evidência encontrada:**
  ```tsx
  // telas/treinoExecucao/ExercicioMidia.tsx:190, 193-195
  {videoUrl ? <Text style={styles.placeholderText}>{videoUrl}</Text> : null}
  {Platform.OS === 'web' && isYouTube ? <Text style={styles.debugText}>YouTube embed: {sourceUri}</Text> : null}
  ```
- **Impacto:** Exposição desnecessária de URLs internas/debug ao usuário final e ruído em logs de produção.
- **Cenário em que ocorre:** Erro de carregamento de vídeo ou abertura da tela de exercício na versão Web.
- **Recomendação de correção:** Remover o texto `debugText` e a URL bruta do placeholder de erro, e encapsular logs em um logger condicionado a `__DEV__` (ou serviço de telemetria como Sentry para produção).

---

### [BUG-013] Regra de texto em `CartaoSemana` assume `meta === 3`, falha de mês é silenciosa e slider de `TelaFeedback` pode medir `topoEscalaRef` atrasado

- **Categoria:** Funcionalidade / UX
- **Severidade:** BAIXA
- **Grau de confiança:** PROVÁVEL
- **Arquivo(s) envolvido(s):** `telas/ranking/CartaoSemana.tsx`, `telas/TelaInicio.tsx`, `telas/TelaFeedback.tsx`
- **Localização no código:** `telas/ranking/CartaoSemana.tsx:8-19`; `telas/TelaInicio.tsx:210-211`; `telas/TelaFeedback.tsx:107-116`
- **Descrição:**
  1. `textoProximoPremio` em `CartaoSemana` assume implicitamente `meta === 3` (para `treinos >= 2 && treinos < meta`, sempre exibe `"Mais 1 treino: +50 pontos de bônus e uma medalha."`).
  2. Em `TelaInicio.tsx:210`, se `carregarMes` falhar, o calendário apenas volta ao mês anterior sem informar o erro ao usuário.
  3. Em `TelaFeedback.tsx:107-116`, `onPanResponderGrant` mede `topoEscalaRef` de forma assíncrona (`measureInWindow`), mas `onPanResponderMove` usa `topoEscalaRef.current` imediatamente — num arraste muito rápido no primeiro toque, `topoEscalaRef.current` ainda pode estar `0`.
  4. Em `TelaPerfil.tsx:382-395`, `dadosValor` em `dadosLinha` não possui `flexShrink: 1`, podendo estourar a linha em nomes muito longos.
- **Evidência encontrada:** Implementações diretas nos trechos indicados.
- **Impacto:** Comportamento impreciso em casos de borda (metas diferentes de 3, erro ao navegar meses, primeiro arraste rápido na escala OMNI e nomes extensos no perfil).
- **Cenário em que ocorre:** Alteração de meta semanal no backend, navegação de mês sem internet, arraste rápido na escala de esforço ou cadastro de participante com nome longo.
- **Recomendação de correção:** Usar `treinos === meta - 1` em `CartaoSemana`, exibir aviso discreto de erro ao falhar troca de mês, atualizar `topoEscalaRef` também no `onLayout` de `TelaFeedback` e aplicar `flex: 1, textAlign: 'right'` em `dadosValor` na `TelaPerfil`.

---

### [PERF-002] Monitoramento de desempenho em runtime e ausência de virtualização em lista de ranking

- **Categoria:** Desempenho
- **Severidade:** INFORMATIVA
- **Grau de confiança:** POTENCIAL
- **Arquivo(s) envolvido(s):** `telas/ranking/TabelaRanking.tsx`, `estrutura/FluxoTelas.tsx`
- **Localização no código:** `telas/ranking/TabelaRanking.tsx:65-67`; `estrutura/FluxoTelas.tsx:430-460`
- **Descrição:** `TabelaRanking` renderiza `ranking.itens.map(...)` dentro de um `ScrollView`. Caso o backend sempre limite o ranking ao top N (ex.: top 5 ou top 10, sugerido pela existência de `participanteForaDoTopo`), o impacto é desprezível; caso retorne dezenas/centenas de participantes, causará degradação de memória e renderização. Além disso, `FluxoTelas` mantém `TelaInicio` e `TelaPerfil` montadas com `display: 'none'`.
- **Evidência encontrada:** Análise estática de `TabelaRanking.tsx:65-67` e `FluxoTelas.tsx:430-460`.
- **Impacto:** Potencial lentidão em listas extensas ou dispositivos com pouca memória (não mensurado em runtime neste ambiente).
- **Cenário em que ocorre:** Crescimento expressivo da lista `ranking.itens` ou sessões prolongadas em aparelhos de baixo desempenho.
- **Recomendação de correção:** Confirmar paginação/limite no backend (ou migrar para `FlatList` caso a lista cresça) e validar FPS/memória com React Native DevTools / Android Studio Profiler em dispositivo físico de entrada.

---

### Referência cruzada — Problemas especializados de UX/UI (Seção 12.11)

Os problemas técnicos com impacto visual/interativo já registrados acima (`UX-001` a `UX-005`, `BUG-003`, `BUG-004`, `BUG-009`, `BUG-011`, `BUG-012`, `BUG-013` e `NAV-001`) são complementados por **16 novos achados especializados de UX/UI** detalhados integralmente na **Seção 12.11** (evitando duplicação de registros):

| ID | Título resumido | Severidade | Confiança |
|---|---|---|---|
| **UX-006** | Beco sem saída na `TelaFeedback` ao interromper treino com <50% (sem saída + HTTP 400 do backend) | CRÍTICA | CONFIRMADO |
| **UX-007** | `TelaRedefinirSenha` sem campo `Data de nascimento` exigido pelo backend (fluxo 100% quebrado) | CRÍTICA | CONFIRMADO |
| **UX-008** | Falhas sistemáticas de contraste WCAG 2.2 AA em CTAs, erros, legendas e textos (`1,24:1` a `4,31:1`) | ALTA | CONFIRMADO |
| **UX-009** | Ausência de tempo numérico na execução, rótulo `"Descanso"` na contagem inicial e falta de estado visual de pausa | ALTA | CONFIRMADO |
| **UX-010** | Instruções do exercício ausentes durante a execução (`InstrucoesExercicio` morto) e `"Descanso: 0s"` enganoso | ALTA | CONFIRMADO |
| **UX-011** | Hierarquia visual invertida em `AcoesTreino` (botão vermelho dominante) e copy culpabilizante no modal | ALTA | CONFIRMADO |
| **UX-012** | Baixa affordance inicial, alvos estreitos (`~30dp`) na escala OMNI e ausência de celebração pós-treino | ALTA | CONFIRMADO |
| **UX-013** | Barreiras de leitor de tela: TalkBack lê emojis na Tab Bar e `accessibilityLabel="Aviso"` oculta texto do toast | ALTA | CONFIRMADO |
| **UX-014** | Título do treino duplicado em tela e conflito terminológico (`Fase` / `Nível` / `Categoria`) | MÉDIA | CONFIRMADO |
| **UX-015** | Sobreposição visual no calendário (`Hoje` oculta `Treino realizado` e borda ativa) e falta de legenda | MÉDIA | CONFIRMADO |
| **UX-016** | Fricção de 3 cliques para iniciar treino (`TelaInstrucao`), `statusPill` decorativo e copy divergente | MÉDIA | CONFIRMADO |
| **UX-017** | Fragmentação de tokens visuais (7 azuis, 3 verdes, 5 raios, 4 sistemas de ícones) e emojis sem cor ativa | MÉDIA | CONFIRMADO |
| **UX-018** | Lacunas de compreensão no Ranking (colunas só com ícones, `?` sem rótulo e sequência de estrela oculta) | MÉDIA | CONFIRMADO |
| **UX-019** | Banner de boas-vindas de 6s curto para idosos (WCAG 2.2 SC 2.2.1) e tela "Treino concluído" sem CTA | MÉDIA | CONFIRMADO |
| **UX-020** | Ausência de estado `pressed`, atributos de teclado/autofill e troca de senha para usuário autenticado | MÉDIA | CONFIRMADO |
| **UX-021** | Enquadramento inconsistente do avatar entre telas e divergência do cabeçalho de marca em Auth | BAIXA | CONFIRMADO |

---

## 6. Inconsistências de interface e experiência

| Tela / Componente | Inconsistência observada | Referência | Recomendação |
|---|---|---|---|
| `FluxoTelas` / Telas de Auth | Moldura fixa `390×720` com sombras e bordas arredondadas (visual de simulador web) em vez de tela cheia nativa | **UX-001** | Ocupar `100%` da tela em Android/iOS com `SafeAreaProvider` |
| `TelaLogin`, `TelaRedefinirSenha`, `TelaEscolhaAvatar` | Teclado virtual cobre campos inferiores e botão de ação; falta confirmação de sucesso após redefinir senha | **UX-002**, **BUG-011** | Envolver em `KeyboardAvoidingView` + `ScrollView` e exibir feedback claro pós-redefinição |
| `TelaInstrucao` | Seta `←` no card 0 não faz nada; exibe emoji genérico em vez do `AvatarImagem` escolhido; swipe para esquerda no card 2 dispara o treino sem clique no botão | **BUG-003**, **UX-005** | Conectar volta à aba Início (ou ocultar no card 0), exibir `AvatarImagem` e desabilitar início via swipe |
| `TelaTreinoExecucao` & `ExercicioHeader` | Container `scrollContent` não rola; título sem `flex: 1`; `InstrucoesExercicio.tsx` existe no código mas não é exibida na tela | **UX-003**, **ARCH-002** | Usar `ScrollView`, adicionar `flex: 1` no header e decidir pela exibição ou remoção de `InstrucoesExercicio` |
| `ModalPremios` vs `ModalFinalizarTreino` vs `TelaInicio` | Três estratégias distintas de modal (`Modal` nativo vs `View` absoluta deixando tab bar clicável vs `View` sem `elevation`) | **UX-005** | Criar componente `AppModal` padronizado sobre `<Modal>` nativo |
| `TelaInicio` (Calendário) | Alvos de toque de `28×28dp`, erro silencioso ao trocar mês, banner podendo travar aberto | **UX-004**, **BUG-009**, **BUG-013** | Aumentar área tocável para ≥44dp, exibir feedback de erro e isolar cleanup do timer do banner |
| `TelaPerfil` | Logout sem diálogo de confirmação; possível quebra horizontal de nomes longos em `dadosLinha` | **UX-004**, **BUG-013** | Adicionar `Alert.alert` de confirmação no logout e `flexShrink: 1` em `dadosValor` |
| Identidade visual global | 4 tons diferentes de azul primário (`#4467f2`, `#3b5cff`, `#3856df`, `#2e5be6`) e mistura de emojis com ícones vetoriais | **UX-005** | Centralizar paleta, tipografia e ícones vetoriais em módulo `theme/` |

---

## 7. Análise da arquitetura de software e qualidade

### 7.1 Estilo arquitetural identificado e mapa estrutural

A base de código totaliza **43 arquivos TypeScript/TSX (~6.699 linhas)** organizados em uma **arquitetura em camadas rasas orientada por tipo técnico com orquestrador centralizado (*Hub-and-Spoke*)**:

| Camada / Diretório | Arquivos | Linhas | Papel efetivo observado |
|---|---:|---:|---|
| `index.ts` + `estrutura/` | 3 | 686 | Bootstrap Expo (`index.ts`, `App.tsx`) e orquestrador monolítico (`FluxoTelas.tsx`, 673 linhas) |
| `telas/` (raiz) | 11 | 3.529 | Telas principais + 2 componentes compartilhados (`AvatarImagem.tsx`, `IconeOlho.tsx`) misturados com telas |
| `telas/treinoExecucao/` | 11 | 880 | Subcomponentes bem particionados da execução de treino (média de 80 linhas/arquivo) |
| `telas/ranking/` | 5 | 570 | Subcomponentes coesos do módulo de ranking/engajamento (média de 114 linhas/arquivo) |
| `hooks/` | 3 | 434 | Máquina de estado de execução de treino (`useTreinoExecucao`), timer (`useCountdown`) e áudio (`useBipeContagem`) |
| `services/` | 2 | 358 | Cliente REST monolítico (`treinoService.ts`, 248 linhas) e integração de push (`pushNotifications.ts`, 110 linhas) |
| `types/` | 4 | 147 | DTOs de resposta da API e tipos de estado de execução |
| `utils/` | 4 | 95 | Helpers puros (`formatCpf`, `formatTempo`, `mensagens`) e constantes/assets de avatar (`avatar.ts`) |

Nota-se uma **arquitetura híbrida em transição**: os módulos mais recentes (`telas/ranking/` e `telas/treinoExecucao/` + `hooks/useTreinoExecucao.ts`) já seguem separação clara entre container, hook de negócio e componentes apresentacionais, enquanto o restante da aplicação permanece acoplado ao padrão inicial centrado em `FluxoTelas.tsx` e `TelaInicio.tsx`.

### 7.2 Grafo de dependências, acoplamento e coesão

A inspeção estática de todos os imports internos confirmou um ponto positivo importante: **não existem dependências circulares** no projeto. O fluxo segue direção unidirecional (`index.ts` → `estrutura` → `telas` → `hooks` / `services` / `utils` / `types`).

Entretanto, o grafo revela **dois gargalos estruturais de acoplamento** (alto *fan-out* em `FluxoTelas.tsx` e alto *fan-in* em `treinoService.ts`):

```mermaid
flowchart TD
    INDEX["index.ts -> estrutura/App.tsx"] --> FLUXO["estrutura/FluxoTelas.tsx (673L | 12 imports)"]

    FLUXO --> AUTH["TelaLogin / TelaRedefinirSenha / TelaEscolhaAvatar"]
    FLUXO --> INICIO["TelaInicio.tsx (993L)"]
    FLUXO --> INSTRUCAO["TelaInstrucao.tsx (401L)"]
    FLUXO --> EXEC["TelaTreinoExecucao.tsx (216L)"]
    FLUXO --> FEEDBACK["TelaFeedback.tsx (363L)"]
    FLUXO --> ENGAJ["TelaEngajamento.tsx (206L)"]
    FLUXO --> PERFIL["TelaPerfil.tsx (445L)"]
    FLUXO --> PUSH["services/pushNotifications.ts"]
    FLUXO --> SVC["services/treinoService.ts (248L | 14 endpoints)"]

    EXEC --> H_EXEC["hooks/useTreinoExecucao.ts"]
    EXEC --> SUB_EXEC["telas/treinoExecucao/* (11 arqs)"]
    H_EXEC --> H_AUX["useCountdown + useBipeContagem"]
    H_EXEC --> SVC

    ENGAJ --> SUB_RANK["telas/ranking/* (5 arqs)"]
    ENGAJ --> SVC
    INICIO --> SVC
    PERFIL --> SVC
    PUSH --> SVC

    SVC --> TYPES["types/* (4 DTOs)"]
```

- **Concentração de volume (*God Components*):** apenas 2 arquivos — `telas/TelaInicio.tsx` (993 linhas, 14,8% do código) e `estrutura/FluxoTelas.tsx` (673 linhas, 10,0%) — concentram **24,8% de toda a base de código**.
- **Alto acoplamento eferente (*Fan-Out*):** `estrutura/FluxoTelas.tsx` depende diretamente de **12 módulos internos** (9 telas, 2 serviços e 1 tipo) e gerencia **17 estados locais (`useState`)**, acumulando simultaneamente roteamento, layout de shell/tab bar, estado de sessão, chamadas de API e regra de negócio (cálculo de ≥50% para marcar `treinouHoje`).
- **Alto acoplamento aferente (*Fan-In*) e baixa coesão em serviços:** `services/treinoService.ts` é importado por **6 módulos em 3 camadas diferentes** (`FluxoTelas`, `useTreinoExecucao`, `pushNotifications`, `TelaInicio`, `TelaEngajamento`, `TelaPerfil`). Apesar do nome sugerir escopo de treino, o arquivo mistura 5 domínios distintos (autenticação/senha, perfil/avatar, início/calendário, treinos/sessões/avaliações, engajamento/ranking e tokens push) sem abstração compartilhada de cliente HTTP.
- **Inconsistência arquitetural entre telas:** `TelaTreinoExecucao.tsx` isola estado, efeitos e API no hook `useTreinoExecucao.ts`; já `TelaInicio.tsx`, `TelaEngajamento.tsx` e `TelaPerfil.tsx` invocam `services/treinoService.ts` diretamente dentro de `useEffect`, acoplando UI à camada de transporte.

### 7.3 Fronteiras de camadas, domínio e propriedade de estado (*State Ownership*)

1. **Regras de negócio dispersas na camada de apresentação:**
   - Regra de conclusão mínima de 50% para contabilizar treino do dia duplicada em `estrutura/FluxoTelas.tsx:136-143` e `hooks/useTreinoExecucao.ts:47-54`.
   - Regras de gamificação/pontuação semanal hardcoded em componentes visuais (`telas/ranking/CartaoSemana.tsx:8-19` e `telas/ranking/ModalPremios.tsx:15-36`).
   - Regra de complexidade de senha embutida em `telas/TelaRedefinirSenha.tsx:14-18`.
2. **Ausência de fonte única de verdade (*Single Source of Truth*) para estado do servidor:**
   - `avatarGenero` e `nomeAvatar` são mantidos em `FluxoTelas` e duplicados no estado `dados` de `TelaPerfil` (originando dupla chamada a `GET /participantes/:id/perfil` no login — **API-003**).
   - `treinouHoje` é obtido em `TelaInicio`, propagado para cima via callback `onTreinouHojeChange` até `FluxoTelas`, e também alterado localmente em `handleTreinoFinish` (sincronização bidirecional frágil).
   - `engajamento` é requisitado de forma isolada em `TelaInicio` e novamente em `TelaEngajamento`.
   - `treino` reside em `FluxoTelas` sem mecanismo de invalidação/revalidação após término de nível (**BUG-005**).
3. **Ciclo de vida heterogêneo de abas e telas:**
   - `TelaInicio` e `TelaPerfil` permanecem montadas ocultas via `display: 'none'` controladas por uma prop manual `visivel`, enquanto `TelaEngajamento` e o fluxo de treino montam e desmontam a cada troca de aba. Ao abrir `TelaEscolhaAvatar`, o retorno condicional em `FluxoTelas.tsx:362` desmonta toda a árvore de abas (**NAV-001**).
4. **Camadas transversais ausentes:**
   - **Infraestrutura HTTP:** falta um `httpClient` único (headers de autenticação, refresh token, timeout padronizado, tratamento unificado de erros e suporte a `AbortSignal` — **SEC-001**, **API-002**).
   - **Persistência local:** não há camada de armazenamento seguro/local (`SecureStore` / `AsyncStorage` — **API-001**).
   - **Design System / Tema global:** estilos compartilhados existem apenas localmente em `telas/ranking/estilo.ts` e `telas/treinoExecucao/cores.ts`, deixando as demais telas com tokens hardcoded e divergentes (**UX-005**).
   - **Observabilidade / Error Boundaries:** não há `ErrorBoundary` React nem camada de logging/monitoramento de exceções para produção.

### 7.4 Problemas concretos de qualidade de código

- **Código morto e higiene de TypeScript (`ARCH-002`):** 2 arquivos nunca importados (`telas/treinoExecucao/InstrucoesExercicio.tsx`, `utils/formatTempo.ts`), 1 serviço sem chamadores (`buscarTreinoAtivo`), 6 props mortas em `TelaFeedback.tsx`, 2 usos explícitos de `any` em `ExercicioMidia.tsx`, 19 avisos em `tsc --noEmit --noUnusedLocals --noUnusedParameters` e 10 supressões de `react-hooks/exhaustive-deps` (mesmo sem ESLint instalado).
- **Duplicação de contratos e utilitários (`ARCH-001`):** `GeneroAvatar` (3 definições), `FaseTreino` (2 definições), `formatarDuracao` (2 definições), `LABEL_FASE` (2 definições) e lista de meses (2 definições).
- **Ausência de governança automatizada (`TEST-001`):** sem ESLint, sem testes automatizados e sem scripts de validação no `package.json`.

### 7.5 Avaliação de sustentabilidade e arquitetura-alvo recomendada

Para o porte atual da aplicação (~6,7 mil linhas, 5 domínios claros e 1 cliente REST), a arquitetura atual **não escala com segurança** à medida que entrarem autenticação por token, persistência offline, deep links de push e novas regras clínicas — pois cada nova funcionalidade tende a inflar ainda mais `FluxoTelas.tsx`, `TelaInicio.tsx` e `treinoService.ts`.

Ao mesmo tempo, **não se recomenda *over-engineering*** (como Redux complexo ou múltiplas camadas de abstração desnecessárias para o tamanho do app). A evolução mais proporcional, sustentável e alinhada ao ecossistema Expo/React Native é uma **arquitetura modular por funcionalidade (*Feature-Based*) com núcleo compartilhado enxuto**:

```mermaid
flowchart TD
    APP["src/app (Providers: SafeArea, QueryClient, Auth, ErrorBoundary)"] --> NAV["src/navigation (Stack + Bottom Tabs nativos)"]
    NAV --> FEAT["src/features/{auth, inicio, treino, engajamento, perfil}"]
    FEAT --> SHARED["src/shared (ui/, types/, utils/)"]
    FEAT --> CORE["src/core (api/httpClient, storage/secureStore, theme/, notifications/)"]
```

1. **Navegação declarativa (`@react-navigation/native` ou `expo-router`):** substitui a máquina de estados manual de `FluxoTelas.tsx`, resolvendo **NAV-001**, **BUG-003** e **UX-001** (histórico nativo, `BackHandler` Android, preservação de abas ao abrir modais/telas secundárias e deep links para push).
2. **Camada `src/core/api/httpClient.ts` + TanStack Query (`@tanstack/react-query`):** centraliza `Authorization: Bearer`, timeout uniforme, tratamento de `401` e parser de `payload.error` (**SEC-001**, **API-002**), enquanto o TanStack Query elimina fetches redundantes (**API-003**), sincroniza `treino` após conclusão de nível (**BUG-005**) e padroniza estados de loading/retry (**BUG-012**).
3. **Separação de serviços e regras por domínio (`src/features/*`):** dividir `treinoService.ts` em `authService`, `perfilService`, `inicioService`, `treinoService` e `engajamentoService`; decompor `TelaInicio.tsx` (993 linhas) em subcomponentes (`CalendarioMensal`, `BannerBoasVindas`, `CardProximoTreino`, `ModalPerguntaRefazer`); mover regras puras (cálculo de ≥50%, validação de CPF, formatação de datas) para funções puras testáveis.
4. **Núcleo visual e de plataforma (`src/core/theme/` + `react-native-safe-area-context` + `ErrorBoundary`):** corrige `edgeToEdgeEnabled: true` no Android (**UX-001**), padroniza cores/tipografia/modais (**UX-005**) e protege o app contra crashes não tratados em produção.

---

## 8. Segurança e confiabilidade

### Vulnerabilidades e riscos críticos/altos
1. **Autenticação inexistente nas rotas pós-login (`SEC-001`):** ausência de token JWT/sessão expõe todos os recursos a IDOR.
2. **Troca de senha sem prova de posse (`SEC-002`):** `PATCH /senha` apenas com CPF permite tomada de contas.
3. **Higiene de segredos e repositório (`SEC-003`):** `.env` e `.idea` seguem rastreados no Git e há uma keystore `.jks` solta na raiz do projeto em pasta OneDrive.
4. **Superfície de ataque na WebView (`SEC-004`):** `originWhitelist={['*']}` e validação de host com `.endsWith(...)` podem permitir carregamento de conteúdo não confiável.
5. **Vulnerabilidades em dependências (`SEC-005`):** 13 vulnerabilidades no `npm audit` (2 críticas: `cross-spawn` e `shell-quote`; 5 altas; 6 moderadas).

### Pontos de atenção de confiabilidade e produção
- **Perda de dados de treino sem aviso (`BUG-001`):** `registrarProgresso` e `finalizarSessao` descartam erros silenciosamente.
- **Push notifications silenciosamente quebradas no Android de produção (`COMPAT-001`):** falta `android.googleServicesFile` (FCM).
- **Sem monitoração de erros em produção (Crashlytics/Sentry):** exceções não tratadas (ex.: `treino.itens` vazio em **BUG-008** ou `fase` inesperada em **BUG-012**) derrubarão o app sem visibilidade para a equipe.
- **Variáveis `EXPO_PUBLIC_*`:** lembrete de que `EXPO_PUBLIC_API_URL` (atualmente apontando para `https://meraki.lifesystems.dev` via HTTPS) é embutida publicamente no bundle — adequado para URL da API, mas nunca deve receber chaves privadas ou segredos.

---

## 9. Resultado dos testes

| Teste/Comando | Resultado | Erros ou observações |
|---|---|---|
| TypeScript (`npx --no-install tsc --noEmit`) | **Aprovado** (exit code `0`) | Zero erros de tipo na configuração atual (`tsconfig.json` com `strict: true`). |
| TypeScript estrito de limpeza (`npx --no-install tsc --noEmit --noUnusedLocals --noUnusedParameters`) | **Falhou** (exit code `1`) | **19 erros** (`TS6133`/`TS6196`): 6 props não usadas em `TelaFeedback.tsx`, `TreinoExercicioDTO` em `FluxoTelas.tsx`, 2 variáveis em `CartaoSemana.tsx` e 10 imports `React` redundantes. |
| ESLint | **Não executado** | Não instalado nem configurado no projeto (`package.json` sem `eslint` e sem arquivos de configuração). |
| Testes automatizados | **Não executado** | Inexistentes no repositório (sem Jest, Testing Library, Detox ou Maestro). |
| Build (EAS / Android / iOS) | **Não executado** | Não disparado por diretriz de não executar builds/alterações externas; análise estática de `app.json`/`eas.json` apontou bloqueios (`COMPAT-001`, `COMPAT-002`). |
| Análise de dependências (`npx --no-install expo install --check`) | **Aprovado** (exit code `0`) | `Dependencies are up to date` em relação ao Expo SDK 54 (`~54.0.37`). |
| Análise de vulnerabilidades (`npm audit`) | **Falhou** (exit code `1`) | **13 vulnerabilidades** em dependências transitivas: 2 críticas (`cross-spawn`, `shell-quote`), 5 altas (`@xmldom/xmldom`, `brace-expansion`, `image-size`, `js-yaml`, `postcss`) e 6 moderadas (`glob`, `minimatch`, `@expo/*`). |

---

## 10. Plano de ação priorizado

### Prioridade 1 — Correções críticas

1. **Implementar autenticação por token (JWT/Bearer) e proteger endpoints contra IDOR**
   - **Problema relacionado:** `SEC-001`, `API-001`
   - **Ação recomendada:** Alterar o contrato de login (backend + `treinoService.ts`) para retornar token de acesso/refresh, persistir em `expo-secure-store`, enviar `Authorization: Bearer` em todas as chamadas autenticadas e tratar HTTP `401` redirecionando ao login.
   - **Benefício esperado:** Elimina acesso não autorizado a dados de outros participantes e mantém o usuário logado entre reaberturas do app.
   - **Complexidade estimada:** Alta
   - **Dependências ou pré-requisitos:** Adequação do backend (`exercicios-app-backend`) para emissão e validação de tokens.

2. **Alinhar fluxo de redefinição de senha ao backend e fortalecer verificação de identidade**
   - **Problema relacionado:** `SEC-002`, `UX-007`
   - **Ação recomendada:** Adicionar imediatamente o campo `Data de nascimento` com máscara/validação em `TelaRedefinirSenha` e enviá-lo em `PATCH /senha` (restaurando o fluxo atualmente quebrado com HTTP `400`), exibir confirmação clara de sucesso após redefinir e evoluir para verificação fora de banda (código/token temporário) antes da liberação ampla.
   - **Benefício esperado:** Desbloqueia 100% do fluxo "Esqueceu sua senha?" e reduz risco de tomada de conta.
   - **Complexidade estimada:** Média
   - **Dependências ou pré-requisitos:** Para a correção imediata do campo `dataNascimento`, o backend já está pronto; para OTP, requer suporte adicional no backend.

3. **Eliminar beco sem saída na `TelaFeedback` (<50%) e corrigir contrato de encerramento antecipado**
   - **Problema relacionado:** `UX-006`, `BUG-003`
   - **Ação recomendada:** Não redirecionar sessões encerradas com `< 50%` para `TelaFeedback` (voltar diretamente para `TelaInicio` após a mensagem de encerramento), adicionar saída segura na `TelaFeedback` em caso de erro persistente e exibir `payload.error` legível em vez de `"(status 400)"`.
   - **Benefício esperado:** Elimina o travamento completo do usuário idoso ao interromper um treino por cansaço ou mal-estar.
   - **Complexidade estimada:** Baixa
   - **Dependências ou pré-requisitos:** Nenhuma.

4. **Remover moldura fixa `390×720` e adotar `react-native-safe-area-context`**
   - **Problema relacionado:** `UX-001`, `UX-003`
   - **Ação recomendada:** Instalar `react-native-safe-area-context`, remover `height: 720`/`maxWidth: 390` no mobile, aplicar insets seguros no cabeçalho e na bottom bar e converter `TelaTreinoExecucao`, `TelaDescanso` e `TelaFeedback` para containers com `ScrollView`.
   - **Benefício esperado:** Compatibilidade visual real em smartphones compactos, telas grandes e Android 15+ edge-to-edge sem cortes.
   - **Complexidade estimada:** Média
   - **Dependências ou pré-requisitos:** Instalação de `react-native-safe-area-context`.

5. **Configurar FCM (`google-services.json`) e metadados obrigatórios de produção**
   - **Problema relacionado:** `COMPAT-001`, `COMPAT-002`
   - **Ação recomendada:** Adicionar `android.googleServicesFile` e credenciais FCM V1 no EAS, atualizar `expo.name` para `"Meraki"`, configurar `ios.bundleIdentifier`, remover chave legada `notification` e adicionar listener de clique em notificação.
   - **Benefício esperado:** Push notifications funcionais na Play Store e identidade correta no dispositivo do usuário.
   - **Complexidade estimada:** Baixa
   - **Dependências ou pré-requisitos:** Acesso ao projeto Firebase e conta EAS/Google Play.

6. **Corrigir limpeza de segredos e arquivos sensíveis no repositório/workspace**
   - **Problema relacionado:** `SEC-003`
   - **Ação recomendada:** Remover `.env` e `.idea/` do índice Git (`git rm --cached`), adicionar `.idea/` ao `.gitignore` e mover `joaov1821__exercicios_app_frontend_OLD_1.jks` para cofre seguro fora da pasta do projeto.
   - **Benefício esperado:** Redução imediata do risco de vazamento de chaves de assinatura e variáveis locais.
   - **Complexidade estimada:** Baixa
   - **Dependências ou pré-requisitos:** Nenhuma.

---

### Prioridade 2 — Correções importantes

1. **Corrigir falhas críticas de contraste WCAG 2.2 AA e acessibilidade de leitor de tela para idosos**
   - **Problema relacionado:** `UX-008`, `UX-013`, `UX-004`
   - **Ação recomendada:** Escurecer todos os CTAs e textos com contraste `< 4,5:1` (em especial `"Iniciar treino"` `#1fc45b` → verde escuro ≥4,5:1, `"Continuar"` `#7d8ce8` → azul primário único, `#e5484d` → vermelho ≥4,5:1, rótulos `#7a8298`/`#9099ac`/`#8a90a0`/`#707a90` → `#5a6273`), elevar fontes mínimas para `14px`, remover leitura de emojis na Tab Bar adicionando `accessibilityRole="tab"` + `accessibilityState={{ selected }}`, remover `accessibilityLabel="Aviso"` que mascara o banner de boas-vindas e ampliar células do calendário para ≥44dp.
   - **Benefício esperado:** Interface legível e utilizável por pessoas de 60–85+ anos com baixa visão, presbiopia ou uso de TalkBack/VoiceOver.
   - **Complexidade estimada:** Média
   - **Dependências ou pré-requisitos:** Nenhuma.

2. **Aprimorar usabilidade da execução de treino e escala OMNI**
   - **Problema relacionado:** `UX-009`, `UX-010`, `UX-011`, `UX-012`
   - **Ação recomendada:** Exibir cronômetro numérico (`MM:SS` ou `Xs`) em `TimerExecucao`, renomear a contagem inicial de 3s para `"Prepare-se"`, adicionar indicador visual claro de `"Treino pausado"`, integrar `InstrucoesExercicio`, exibir o descanso real de transição em `StatsRow`, rebaixar o destaque visual do botão destrutivo `"Finalizar Treino"` (outline/texto), suavizar o copy culpabilizante em `ModalFinalizarTreino`, melhorar a affordance e altura das linhas da escala OMNI (incluindo legenda na nota `4`) e exibir resumo celebratório dos pontos/prêmios após enviar avaliação.
   - **Benefício esperado:** Reduz erros acidentais durante o exercício, melhora compreensão motora/cognitiva e reforça a motivação do participante.
   - **Complexidade estimada:** Média
   - **Dependências ou pré-requisitos:** Nenhuma.

3. **Garantir confiabilidade no salvamento de progresso e finalização de treino**
   - **Problema relacionado:** `BUG-001`, `BUG-006`, `BUG-008`
   - **Ação recomendada:** Aguardar `finalizarSessao` com UI de carregamento/retry antes de avançar para feedback, não descartar erros silenciosamente, descontar pausas em `tempoRealizadoSegundos`, corrigir `continuarTreino` quando já pausado, validar `treino.itens.length > 0` e cancelar `iniciarSessao` ao desmontar.
   - **Benefício esperado:** Elimina perda de sessões clínicas/gamificação e distorção de métricas de tempo.
   - **Complexidade estimada:** Média
   - **Dependências ou pré-requisitos:** Nenhuma.

4. **Corrigir bugs de fluxo de navegação, logout, refresh de treino e mídia**
   - **Problema relacionado:** `BUG-002`, `BUG-003`, `BUG-004`, `BUG-005`, `BUG-007`, `SEC-004`
   - **Ação recomendada:** Resetar `erroVideo` quando `sourceUri` mudar; corrigir `handleBackPress` (card 0 de `TelaInstrucao` e retorno de `TelaFeedback`); ajustar `handleLogout` para aba `'inicio'` limpando erros; recarregar treino ativo após feedback/refresh; endurecer validação de YouTube/WebView e suportar pausa/velocidade em vídeos YouTube (ou migrar para vídeos diretos).
   - **Benefício esperado:** Elimina travamentos de vídeo, sessões duplicadas e exibição de treinos desatualizados.
   - **Complexidade estimada:** Média
   - **Dependências ou pré-requisitos:** Definição do padrão de hospedagem de vídeos (YouTube IFrame API vs MP4/HLS).

5. **Adicionar tratamento de teclado nos formulários e correções de validação/datas**
   - **Problema relacionado:** `UX-002`, `UX-020`, `BUG-009`, `BUG-010`, `BUG-011`, `BUG-012`, `API-002`
   - **Ação recomendada:** Incluir `KeyboardAvoidingView` + `ScrollView`, `returnKeyType`, `onSubmitEditing`, `autoComplete` e feedback `pressed` em Login/Redefinir Senha/Avatar; padronizar `fetchComTimeout` em todos os endpoints; validar CPF completo; bloquear bypass do avatar no primeiro acesso; corrigir `formatarMembroDesde`, cleanup do banner em `TelaInicio`, fallback de `corDaFase` e spinner nos botões "Tentar novamente".
   - **Benefício esperado:** Formulários utilizáveis em qualquer tela e eliminação de erros de interface silenciosos.
   - **Complexidade estimada:** Média
   - **Dependências ou pré-requisitos:** Nenhuma.

---

### Prioridade 3 — Melhorias estruturais

1. **Migrar navegação para `@react-navigation/native` (ou `expo-router`)**
   - **Problema relacionado:** `NAV-001`, `UX-005`
   - **Ação recomendada:** Substituir o estado manual em `FluxoTelas` por Stack + Bottom Tabs nativos, preservando o estado das abas ao abrir `TelaEscolhaAvatar` e tratando o botão Voltar do Android corretamente.
   - **Benefício esperado:** Navegação previsível, suporte a deep links e redução drástica da complexidade de `FluxoTelas.tsx`.
   - **Complexidade estimada:** Média
   - **Dependências ou pré-requisitos:** Instalação do pacote de navegação escolhido.

2. **Adotar TanStack Query e decompor componentes extensos**
   - **Problema relacionado:** `ARCH-001`, `API-003`
   - **Ação recomendada:** Centralizar chamadas de leitura/mutação com cache e invalidação, quebrar `TelaInicio.tsx` (993 linhas) e `FluxoTelas.tsx` (673 linhas) em componentes/hooks coesos e unificar tipos/helpers duplicados.
   - **Benefício esperado:** Eliminação de chamadas duplicadas (`/perfil`, `/engajamento`) e maior facilidade de manutenção.
   - **Complexidade estimada:** Média
   - **Dependências ou pré-requisitos:** Instalação de `@tanstack/react-query`.

3. **Implantar testes automatizados, ESLint e atualização de dependências**
   - **Problema relacionado:** `TEST-001`, `SEC-005`, `COMPAT-002`
   - **Ação recomendada:** Configurar `eslint-config-expo`, `jest-expo` + `@testing-library/react-native`, criar testes para hooks/serviços/fluxos críticos, corrigir vulnerabilidades do `npm audit` e planejar migração de `expo-av` para `expo-audio` e `expo-video`.
   - **Benefício esperado:** Detecção precoce de regressões, menor superfície de vulnerabilidades e compatibilidade futura com Expo SDK 55+.
   - **Complexidade estimada:** Média
   - **Dependências ou pré-requisitos:** Autorização para instalar `devDependencies` de lint/teste.

---

### Prioridade 4 — Melhorias incrementais

1. **Otimizar assets gráficos (WebP e redimensionamento)**
   - **Problema relacionado:** `PERF-001`
   - **Ação recomendada:** Redimensionar e converter os 4 PNGs de `assets/bonecos/` e os 2 de `assets/avatares/` para WebP otimizado.
   - **Benefício esperado:** Redução de ~4 MB no bundle e ~20+ MB no pico de RAM na `TelaFeedback`.
   - **Complexidade estimada:** Baixa
   - **Dependências ou pré-requisitos:** Nenhuma.

2. **Unificar design system, simplificar jornadas e refinar comunicação visual**
   - **Problema relacionado:** `UX-005`, `UX-014`, `UX-015`, `UX-016`, `UX-017`, `UX-018`, `UX-019`, `UX-021`, `BUG-013`
   - **Ação recomendada:** Consolidar tokens visuais em `theme/` (1 azul primário, 1 verde acessível, raios de botão e modais padronizados, ícones vetoriais na Tab Bar substituindo emojis); unificar `TelaInstrucao` em 1 etapa única sem `statusPill`; remover duplicação no título do treino e padronizar `Fase`/`Nível`; adicionar legenda e distinguir `Hoje + Treino` no calendário; exibir rótulos curtos nas colunas do Ranking, rótulo no botão `?` e progresso da sequência semanal em `CartaoSemana`; ampliar/permitir controle do banner de boas-vindas e adicionar CTA na tela "Treino de hoje concluído"; padronizar enquadramento do avatar (`modo="rosto"`) e cabeçalho de marca em Auth; oferecer troca de senha na aba Perfil e confirmação no logout.
   - **Benefício esperado:** Experiência coesa, previsível, de menor esforço cognitivo e mais confortável para usuários de 60–85+ anos.
   - **Complexidade estimada:** Média
   - **Dependências ou pré-requisitos:** Nenhuma.

3. **Limpeza de código morto e higiene de logs**
   - **Problema relacionado:** `ARCH-002`, `SEC-006`
   - **Ação recomendada:** Remover ou integrar `InstrucoesExercicio.tsx`, remover `formatTempo.ts`, `buscarTreinoAtivo`, props/estilos/imports não usados, eliminar `any` em `ExercicioMidia.tsx`, remover texto de debug/URL crua no erro de vídeo e proteger logs com `__DEV__`.
   - **Benefício esperado:** Base de código mais enxuta, previsível e livre de ruído técnico.
   - **Complexidade estimada:** Baixa
   - **Dependências ou pré-requisitos:** Confirmar com o produto se `InstrucoesExercicio` deve ser exibida ou removida.

---

## 11. Avaliação final

1. **A aplicação apresenta condições técnicas e de UX/UI adequadas para produção?**
   **Não.** Embora os fluxos principais existam, há bloqueios críticos de segurança (ausência de autenticação por token), de jornada do usuário (beco sem saída na `TelaFeedback` ao interromper treino com `< 50%` e `TelaRedefinirSenha` quebrada frente ao backend por falta de `dataNascimento`), de layout/usabilidade em dispositivos reais (moldura fixa `390×720` confirmada em Android físico, `SafeAreaView` legada com `edgeToEdgeEnabled: true` e falhas severas de contraste WCAG 2.2 AA para idosos), de push notifications no Android (`googleServicesFile` ausente) e de confiabilidade de dados (`finalizarSessao` com erro silenciado). A auditoria especializada de UX/UI atribuiu nota ponderada **4,4 / 10,0 (*Insatisfatório*)**.

2. **Quais são os riscos mais relevantes?**
   - Acesso indevido e alteração de contas/dados de participantes por ausência de autenticação por token (`SEC-001`, `SEC-002`).
   - Aprisionamento do usuário idoso em telas sem saída (`TelaFeedback` <50% — `UX-006`) e incapacidade total de recuperar senha (`TelaRedefinirSenha` — `UX-007`).
   - Barreiras de leitura e toque para a terceira idade (contraste `1,24:1`–`4,31:1`, fontes `11–12px`, células `28×28dp`, teclado cobrindo campos e botões destrutivos próximos de ações frequentes — `UX-002`, `UX-004`, `UX-008`, `UX-011`, `UX-013`).
   - Perda silenciosa de sessões de treino realizadas pelos participantes sob rede instável (`BUG-001`) e falha silenciosa de notificações push na Play Store (`COMPAT-001`).
   - Exposição operacional de `.jks`/`.env` no ambiente local e Git (`SEC-003`).

3. **Quais funcionalidades exigem maior atenção?**
   - **Autenticação e recuperação de senha** (`TelaLogin`, `TelaRedefinirSenha`, `treinoService` — alinhamento imediato de `dataNascimento` e tokens).
   - **Execução de treino, encerramento antecipado e avaliação OMNI** (`useTreinoExecucao`, `TelaTreinoExecucao`, `ExercicioMidia`, `TelaFeedback` — eliminação do beco sem saída <50%, timer numérico, instruções e contraste/affordance).
   - **Orquestração de fluxo, responsividade e abas** (`FluxoTelas`, remoção da moldura `390×720`, `SafeAreaProvider`, `BackHandler`, logout e recarga do treino ativo).
   - **Acessibilidade e comunicação visual para idosos** (contraste WCAG 2.2 AA, TalkBack na Tab Bar e banner, calendário e simplificação de `TelaInstrucao`).
   - **Notificações push no Android** (`pushNotifications.ts` + `app.json`).

4. **Existem problemas que podem provocar perda ou inconsistência de dados?**
   **Sim.** O mais grave é `BUG-001`: `registrarProgresso` e `finalizarSessao` descartam erros de rede com `.catch(() => {})`, podendo deixar o app exibindo "Treino concluído" enquanto a sessão jamais foi encerrada no backend. Também há distorção no tempo realizado (`BUG-006`, que contabiliza tempo pausado), risco de sessão duplicada ao voltar de `TelaFeedback` (`BUG-003`), treino obsoleto em memória após mudança de nível (`BUG-005`) e possível erro de mês em `formatarMembroDesde` por fuso horário (`BUG-010`).

5. **Existem riscos de segurança?**
   **Sim — riscos críticos e altos confirmados:** ausência de autenticação baseada em token / exposição a IDOR (`SEC-001`), redefinição de senha sem verificação de identidade (`SEC-002`), `.env` rastreado no Git e keystore `.jks` na raiz do projeto (`SEC-003`), `WebView` excessivamente permissiva com validação frágil de domínio (`SEC-004`) e 13 vulnerabilidades em dependências transitivas (`SEC-005`).

6. **Quais correções devem ocorrer antes da próxima publicação?**
   - Implementar autenticação por token + persistência segura de sessão (`SEC-001`, `API-001`), adicionar `dataNascimento` e proteção adequada na redefinição de senha (`SEC-002`, `UX-007`) e eliminar o beco sem saída da `TelaFeedback` para sessões `< 50%` (`UX-006`).
   - Remover a moldura fixa `390×720`, instalar `react-native-safe-area-context` e colocar `KeyboardAvoidingView`/`ScrollView` nos formulários e na execução de treino/feedback (`UX-001`, `UX-002`, `UX-003`).
   - Corrigir falhas de contraste WCAG 2.2 AA (`UX-008`), alvos de toque do calendário (`UX-004`), barreiras de TalkBack (`UX-013`), timer/pausa/instruções na execução (`UX-009`, `UX-010`) e hierarquia/copy do encerramento (`UX-011`).
   - Configurar `android.googleServicesFile` (FCM) e corrigir `expo.name` para `"Meraki"` em `app.json` (`COMPAT-001`, `COMPAT-002`).
   - Tratar erros e aguardar conclusão em `finalizarSessao`, corrigir cálculo de pausa, `handleLogout`, `handleBackPress`, `erroVideo`, `BackHandler` no Android e recarga de treino ativo (`BUG-001` a `BUG-008`, `NAV-001`).
   - Remover `.env`/`.idea` do Git e retirar a keystore `.jks` da pasta do projeto (`SEC-003`), além de restringir a `WebView` (`SEC-004`).

7. **Quais melhorias podem ser planejadas para versões futuras?**
   - Migração completa da navegação para `@react-navigation/native` ou `expo-router`.
   - Adoção de TanStack Query, modularização de `TelaInicio`/`FluxoTelas`, unificação completa de design tokens (`theme/`), simplificação de `TelaInstrucao` em etapa única e melhorias de visualização/celebração no Ranking e pós-treino (`UX-012`, `UX-014` a `UX-021`).
   - Migração de `expo-av` para `expo-audio` e `expo-video`, suporte a sincronização offline robusta de sessões, otimização de assets para WebP, suíte automatizada de testes (unitários + E2E), testes moderados de usabilidade com participantes idosos reais (60–85+) e monitoramento de crashes em produção (Sentry/Crashlytics).

### Conclusão técnica e de experiência
O aplicativo **Meraki (`exercicios_app_frontend`)** possui uma base funcional clara e alinhada ao propósito do projeto TecnoAging, com boas decisões pontuais como tipagem estrita, cronômetro imune a drift, comunicação acolhedora e um módulo de ranking (`telas/ranking/`) bem desenhado para leitura por idosos. Entretanto, tanto sua engenharia quanto sua experiência do usuário ainda refletem características de protótipo — agravadas por dois becos sem saída funcionais confirmados em execução (`TelaFeedback` <50% e `TelaRedefinirSenha`), falhas sistemáticas de contraste WCAG 2.2 AA, moldura fixa `390×720` em celulares reais, ausência de persistência e lacunas de segurança. Endereçar os itens de **Prioridade 1 e Prioridade 2** — acompanhados de validação em dispositivos físicos Android/iOS reais com escala de fonte ampliada (`130%–200%`), TalkBack/VoiceOver e sessões de teste com idosos reais — colocará a aplicação em patamar sólido, inclusivo, seguro e confiável para publicação na Play Store e App Store.


---

# 12. Auditoria especializada de UX/UI

### 12.1. Escopo e metodologia

Esta auditoria especializada avalia o **Meraki (`exercicios_app_frontend`)** sob a ótica de **Design de Produto Mobile, Usabilidade (Heurísticas de Nielsen), Arquitetura da Informação, Responsividade e Acessibilidade (WCAG 2.2)**, calibrada especificamente para o público-alvo do projeto TecnoAging: **adultos mais velhos e idosos (60 a 85+ anos)** executando rotinas de exercícios físicos em ambiente domiciliar.

#### Inventário completo da interface mapeada

| Tela / Elemento | Arquivo(s) | Responsabilidade | Formulários / Entradas | Estados mapeados (loading / vazio / erro / sucesso) |
|---|---|---|---|---|
| **Orquestrador e Tab Bar** | `estrutura/FluxoTelas.tsx` | Roteamento manual (`etapa`, `abaAtiva`, `screenIndex`), moldura `phoneShell`, barra inferior com 4 abas (`Início`, `Treino`, `Ranking`, `Perfil`) e tela `"Treino de hoje concluído"` | — | Loading textual em `Treino`; estado vazio/erro textual via `renderPlaceholder`; cartão verde `"Treino de hoje concluído"` |
| **Login** | `telas/TelaLogin.tsx` | Autenticação por CPF e senha, alternância de visibilidade de senha e acesso à recuperação | 2 campos (`CPF` mascarado, `Senha`) | `isSubmitting` (`"Entrando..."`); erro textual centralizado; sem estado de sucesso próprio |
| **Redefinir senha** | `telas/TelaRedefinirSenha.tsx` | Alteração de senha por CPF + nova senha + confirmação | 3 campos (`CPF`, `Nova senha`, `Confirmar senha`) | `isSubmitting` (`"Salvando..."`); erro local ou da API; **sem feedback de sucesso** |
| **Escolha de avatar** | `telas/TelaEscolhaAvatar.tsx` | Seleção de gênero do personagem (`Feminino`/`Masculino`) e nomeação do avatar | 2 cartões selecionáveis + 1 campo condicional (`Nome do avatar`) | `isSubmitting` (`"Salvando..."`); erro textual; botão desabilitado até preencher |
| **Início** | `telas/TelaInicio.tsx` | Saudação, atalho ao perfil, banner rotativo de boas-vindas (toast), calendário mensal interativo, card do treino do dia selecionado, próximo treino com CTA, progresso de nível e modal `"Bom te ver de novo!"` (`perguntaRefazer`) | Navegação de mês, toque em dias verdes, pull-to-refresh, modal 2 ações | Spinner tela cheia + spinner no mês; `"Nenhum treino disponível"`; erro tela cheia com retry; toast de boas-vindas |
| **Instruções pré-treino** | `telas/TelaInstrucao.tsx` | Fluxo em 2 cards com swipe horizontal: boas-vindas (card 0) e lista de materiais (card 1) antes de iniciar | Swipe (`PanResponder`), seta voltar, botão `Próximo` / `Iniciar treino` | Estado vazio (`"Nenhum material específico..."`); loading herdado no rótulo do botão |
| **Execução de treino** | `telas/TelaTreinoExecucao.tsx`, `telas/treinoExecucao/*` | Condução cronometrada de exercícios e descansos: vídeo demonstrativo (`ExercicioMidia`), barra de progresso (`TimerExecucao`), métricas (`StatsRow`), pausa/finalização (`AcoesTreino`), contagem regressiva (`TelaDescanso` + `AnelProgresso`) e `ModalFinalizarTreino` (3 modos) | Botões `Pausar/Retomar`, `Finalizar Treino`, `←` e modal de confirmação | Erro de vídeo (placeholder com URL); erro ao iniciar sessão (`erroIniciar`); modal `"Treino concluído"` / `"Treino finalizado"`; **sem loading durante `POST /sessoes`** |
| **Avaliação de esforço (OMNI)** | `telas/TelaFeedback.tsx` | Coleta de Percepção Subjetiva de Esforço (0 a 10) em escala vertical interativa com 4 bonecos ilustrativos | Escala vertical via `PanResponder` (0–10) + ação acessível `increment`/`decrement` | Botão desabilitado sem nota; `isSubmitting` (`"Salvando..."`); erro textual; **sem feedback de celebração/pontos** |
| **Ranking e progresso** | `telas/TelaEngajamento.tsx`, `telas/ranking/*` | Mensagem motivacional, meta semanal (`CartaoSemana`), ranking por fase (`TabelaRanking`), gráfico histórico de esforço (`GraficoEsforco`) e modal explicativo (`ModalPremios`) | Pull-to-refresh, botão `?` (`ModalPremios`) | Spinner tela cheia; estados vazios em `TabelaRanking` e `GraficoEsforco`; erro com retry |
| **Perfil** | `telas/TelaPerfil.tsx` | Resumo de desempenho, próximo nível, dados pessoais, edição de avatar e encerramento de sessão | Pull-to-refresh, `Alterar Avatar` (2 pontos), `Sair da conta` | Spinner tela cheia; erro com retry; sem confirmação de logout |
| **Componentes compartilhados** | `telas/AvatarImagem.tsx`, `telas/IconeOlho.tsx` | Renderização de avatar (`modo="corpo"` e `modo="rosto"`) e ícone SVG de olho aberto/fechado | — | Fallback de ícone quando `genero` é nulo |
| **Componente órfão (não renderizado)** | `telas/treinoExecucao/InstrucoesExercicio.tsx` | Acordeão `"Ver instruções"` com passos do exercício | Toggle expansível | Nunca montado em `TelaTreinoExecucao` |

#### Ferramentas, ambiente e condições da avaliação

1. **Inspeção estática integral:** leitura completa de 100% dos 43 arquivos TypeScript/TSX, folhas de estilo (`StyleSheet`), textos de interface, hooks de estado/timer, serviços REST e assets.
2. **Auditoria matemática exata de contraste WCAG 2.2:** cálculo programático (fórmula de luminância relativa W3C) de **38 pares de cor de primeiro plano/fundo** efetivamente utilizados no aplicativo.
3. **Inspeção visual e de acessibilidade em execução em dispositivo Android real:** captura de tela e extração da árvore real de acessibilidade (`adb exec-out screencap` + `uiautomator dump`) em smartphone Android físico (`1080×2400 px`, `400 dpi`, área lógica `432×960 dp`) executando o aplicativo via **Expo Go** conectado ao backend local (`http://192.168.0.2:3000`) com banco PostgreSQL populado (16 participantes, 18 treinos e vídeos reais).
4. **Verificação ao vivo de contratos UX/API:** validação não destrutiva das respostas reais do backend local para `PATCH /senha` (com o payload exato de `TelaRedefinirSenha`), `POST /avaliacoes` (com sessão `< 50%`), `GET /engajamento` e `GET /participantes/:id/inicio`.

#### Limitações registradas

- A inspeção via Chrome DevTools (alvo Web) não pôde ser iniciada porque o navegador Chrome local não estava com *remote debugging* habilitado (`DevToolsActivePort` ausente).
- A inspeção ao vivo no dispositivo Android físico restringiu-se à captura não intrusiva da `TelaInicio` e de sua árvore de acessibilidade, pois o aparelho físico estava em uso ativo pelo proprietário; para evitar interferência indevida, a navegação interativa pelas demais telas no aparelho foi interrompida e complementada por verificação direta das respostas do backend e análise geométrica/estática completa.
- Consequentemente, comportamentos dependentes de dispositivo em tempo real — como sobreposição exata do teclado virtual nativo, animações em 60 fps, leitura falada do TalkBack/VoiceOver, reprodução contínua de vídeo e renderização com escalas de fonte do sistema de `130%` a `200%` — foram avaliados de forma estática com evidência direta no código e marcados com confiança adequada (`CONFIRMADO` quando determinísticos ou observados na captura/API/cálculo WCAG; `PROVÁVEL` quando inferidos da geometria/código sem reprodução visual direta).

---

### 12.2. Avaliação geral da experiência

O Meraki demonstra uma **intenção de produto genuinamente empática e bem direcionada** ao seu domínio clínico: há preocupação clara em manter a tela acesa durante o treino (`useKeepAwake`), oferecer contagem sonora nos segundos finais (`useBipeContagem`), evitar bloqueios modais na entrada (`BannerBoasVindas`), proteger a privacidade no ranking exibindo o apelido do avatar (`Aninha`, `Seu João`) e organizar a gamificação com linguagem simples e encorajadora.

Contudo, a experiência real entregue hoje revela **duas gerações distintas de qualidade convivendo lado a lado**:

- **Módulo de referência (`telas/ranking/*`):** adota paleta concentrada em `estilo.ts`, corpo de texto generoso (`15–18px`), ótimo contraste secundário (`#5a6273`, `6,12:1`), alvos tocáveis altos (`minHeight: 48–52dp`), feedback de toque (`pressed`), suporte a `BackHandler` e excelente semântica de leitor de tela.
- **Restante da aplicação (`FluxoTelas`, Auth, Início, Instrução, Execução, Feedback, Perfil):** ainda carrega fortes marcas de protótipo web transposto para mobile — moldura fixa de celular flutuando em tela cheia real, **dois becos sem saída críticos** que impedem concluir tarefas essenciais (`TelaFeedback` <50% e `TelaRedefinirSenha`), falhas recorrentes de contraste WCAG 2.2 AA em botões e textos-chave, fontes diminutas (`11–12px`), inconsistência severa de cores/ícones/modais e lacunas importantes durante o momento mais sensível do produto: **a execução do exercício físico por uma pessoa idosa**.

Em resumo, o aplicativo tem excelente potencial como ferramenta de saúde digital domiciliar, mas hoje impõe **barreiras evitáveis de visão, precisão motora, compreensão e recuperação de erros** que aumentam o risco de frustração e abandono pelo público 60+.

---

### 12.3. Identidade visual e consistência

#### 12.3.1. Cores e contraste (WCAG 2.2)

Não existe arquivo global de tema (`theme/colors.ts`). Como consequência direta, o aplicativo acumula uma fragmentação severa de paleta:

- **7 variações distintas de azul primário/interativo:** `#4467f2` (`TelaLogin`, `TelaRedefinirSenha`, `TelaInstrucao`, `treinoExecucao/cores.ts`, botões retry), `#3b5cff` (`FluxoTelas` Tab Bar, `TelaInicio`, `TelaPerfil`), `#3856df` (`telas/ranking/estilo.ts`, `ActivityIndicator`), `#2e5be6` (`TelaFeedback` botão/nota ativa), `#3261e8` (`TelaFeedback` seletor), `#4f62d9` (`TelaEscolhaAvatar` card selecionado) e `#7d8ce8` (`TelaEscolhaAvatar` botão habilitado).
- **3 variações distintas de verde de sucesso:** `#1fc45b` (`TelaInstrucao`), `#11a84f` (`TelaInicio` / `FluxoTelas`) e `#1d9e75` (`telas/ranking/estilo.ts`).
- **3 variações de fundo de tela:** `#f8fafc` (`FluxoTelas`), `#f7f8fb` (`TelaEngajamento`, `TelaTreinoExecucao`) e `#ffffff` (`TelaInicio`, `TelaPerfil`, `TelaFeedback`).

A auditoria matemática de contraste (WCAG 2.2 AA exige **≥ 4,5:1** para texto normal, **≥ 3,0:1** para texto grande ≥ 18pt / 14pt bold e componentes gráficos) revelou **14 reprovações concretas**:

| Elemento / Localização | Cor texto / ícone | Fundo | Contraste real | Requisito WCAG 2.2 AA | Situação |
|---|---|---|---:|---|---|
| Botão `"Continuar"` desabilitado (`TelaEscolhaAvatar:285`) | `#ffffff` | `#e4e6f3` | **1,24:1** | — *(quase ilegível)* | **Crítico (ilegível)** |
| Seta `›` em `"Alterar Avatar"` (`TelaPerfil:423`) | `#b7bece` | `#ffffff` | **1,86:1** | ≥ 3,0:1 (UI) | **Reprovado** |
| Botão `"Iniciar treino"` (`TelaInstrucao:388`) | `#ffffff` | `#1fc45b` | **2,31:1** | ≥ 4,5:1 (16px bold) | **Reprovado** |
| Botão `"Enviar Avaliação"` desabilitado (`TelaFeedback:343`) | `#ffffff` | `#91a9ec` *(+0.6 op.)* | **2,31:1** *(~1,57 efetivo)* | — *(muito baixo)* | **Reprovado** |
| Ícone Ouro em `corDaFase.AVANCADO` (`ranking/estilo.ts:22`) | `#c9971a` | `#fdf4d8` | **2,41:1** | ≥ 3,0:1 (1.4.11) | **Reprovado** |
| Placeholders e `IconeOlho` (`TelaLogin`, `TelaRedefinirSenha`, `TelaEscolhaAvatar`) | `#9aa1af` | `#ffffff` | **2,60:1** | ≥ 4,5:1 / ≥ 3,0:1 | **Reprovado** |
| Cabeçalho dias da semana `D S T Q Q S S` (`TelaInicio:784`) | `#9099ac` | `#ffffff` | **2,86:1** | ≥ 4,5:1 (12px) | **Reprovado** |
| Botão `"Continuar"` **habilitado** (`TelaEscolhaAvatar:282`) | `#ffffff` | `#7d8ce8` | **3,09:1** | ≥ 4,5:1 (18px bold)* | **Abaixo do ideal (parece desabilitado)** |
| Subtítulo `TelaEscolhaAvatar:194` (`17px`) | `#8b93a3` | `#ffffff` | **3,09:1** | ≥ 4,5:1 | **Reprovado** |
| Regra de senha `hintText` (`TelaRedefinirSenha:245`, `13px`) | `#8a90a0` | `#ffffff` | **3,19:1** | ≥ 4,5:1 | **Reprovado** |
| Placeholder de erro de vídeo (`ExercicioMidia:218`, `16px`) | `#7a7f8c` | `#eceef2` | **3,45:1** | ≥ 4,5:1 | **Reprovado** |
| Botão `"Sair da conta"` (`TelaPerfil:434,443`, `15px bold`) | `#e5484d` | `#fff5f5` | **3,66:1** | ≥ 4,5:1 | **Reprovado** |
| `progressoTexto` (`TelaInicio:934`), `statLabel` (`TelaPerfil:341`, `11px`), `dadosLabel` (`TelaPerfil:389`) | `#7a8298` | `#ffffff` | **3,84:1** | ≥ 4,5:1 | **Reprovado** |
| `errorText` (`TelaLogin:188`, `TelaRedefinirSenha:250`, `TelaFeedback:334`) e `"Finalizar Treino"` (`AcoesTreino:49`) | `#e5484d` / `#ffffff` | `#ffffff` / `#e5484d` | **3,91:1** | ≥ 4,5:1 (13–15px) | **Reprovado** |
| Rótulo inativo da Tab Bar (`FluxoTelas:666`, `12px`) | `#707a90` | `#ffffff` | **4,31:1** | ≥ 4,5:1 | **Reprovado** |
| Textos secundários em `TelaDescanso` / `TimerExecucao` (`#6d7482` sobre `#f7f8fb`) | `#6d7482` | `#f7f8fb` | **4,42:1** | ≥ 4,5:1 | **Reprovado (limítrofe)** |

*\*Nota: `18px bold` em React Native corresponde a ~13,5pt bold (abaixo do limiar de 14pt bold = 18,67px da WCAG 2.2), exigindo ≥ 4,5:1; mesmo sob o critério de texto grande (3,0:1), `#7d8ce8` fica no limite mínimo (`3,09:1`) e transmite aparência lavada/desabilitada.*

Por outro lado, destacam-se positivamente os contrastes de `#24307a` sobre `#eef2ff` (`10,56:1` no banner de boas-vindas), `#5a6273` sobre `#ffffff` (`6,12:1` em `telas/ranking/`) e `#3856df` sobre `#ffffff` (`5,89:1`).

#### 12.3.2. Tipografia

- **Família:** usa apenas a fonte padrão do sistema (sem `fontFamily` customizada), o que é adequado para desempenho e familiaridade nativa, desde que acompanhado de escala consistente.
- **Ausência de escala tipográfica:** tamanhos variam de forma ad hoc (`11`, `12`, `13`, `14`, `15`, `16`, `17`, `18`, `19`, `20`, `22`, `24`, `25`, `28`, `34`, `64`).
- **Textos excessivamente pequenos para idosos:** `statLabel` em `TelaPerfil` usa **`11px`** com `lineHeight: 14` (`"Sessões para próximo nível"` em 3 linhas minúsculas); `TelaInicio`, `FluxoTelas` (Tab Bar), `ExercicioHeader` e `StatBox` usam **`12px`**. Para público 60+, recomenda-se mínimo absoluto de `14px` para metadados/legendas e `16px` para corpo.
- **Line-height ausente e alturas fixas:** diversos `<Text>` não definem `lineHeight`, e vários botões/inputs usam `height` fixo (`44`, `46`, `48`, `54`, `58`), causando corte vertical quando o usuário ativa fonte ampliada no Android/iOS.

#### 12.3.3. Espaçamento e composição

- **Moldura de protótipo em tela real (`UX-001`, confirmado ao vivo):** na captura real do dispositivo Android (`1080×2400`), `phoneShell` (`height: 720, maxWidth: 390, borderRadius: 22`) desperdiça ~25% da altura vertical em margens cinzas vazias ao redor do cartão branco.
- **Margens horizontais sem grid consistente:** `14px` (`TelaInicio`, `TelaPerfil`), `16px` (`TelaEngajamento`), `20px` (`TelaEscolhaAvatar`, `TelaInstrucao`, `TelaTreinoExecucao`), `22px` (`TelaLogin`, `TelaRedefinirSenha`) e `24px` (`TelaFeedback`).
- **Salto de layout em `TelaEscolhaAvatar`:** o campo `"Nome do avatar"` só é montado após o toque em `Feminino` ou `Masculino` (`TelaEscolhaAvatar.tsx:79`), deslocando o layout vertical repentinamente; além disso, `opcaoCardSelecionada` altera `borderWidth` de `2` para `3`, provocando microdeslocamento dos cards.

#### 12.3.4. Consistência de componentes visuais

- **Botões:** convivem **6 raios de borda diferentes** (`10`, `12`, `14`, `24`, `26`, `29`), 4 alturas distintas (`44`, `46`, `48`, `58`), cores primárias diferentes entre telas e ausência de estilo `pressed` fora do módulo `ranking`.
- **Modais (`UX-005`):** 3 implementações incompatíveis (`<Modal>` nativo em `TelaInicio`, `<View>` absoluta sobreposta apenas ao conteúdo em `ModalPremios` deixando a Tab Bar exposta, e `<View>` absoluta sem `elevation` em `ModalFinalizarTreino`).
- **Ícones:** mistura de **4 sistemas** — emojis nativos (`🏠`, `🏋️`, `🏆`, `👤`, `🔥`, `🎖️`, `🧘‍♀️`, `🤖`), glifos Unicode (`←`, `‹`, `›`, `✎`, `⇥`, `▶`, `⏸`, `✕`), `@expo/vector-icons` (`Feather` e `MaterialCommunityIcons`) e SVG manual (`IconeOlho.tsx`). Na captura real do Android, os emojis da Tab Bar renderizam sempre coloridos e ignoram `tabIconActive: { color: '#3b5cff' }`.
- **Cabeçalhos de marca e avatar inconsistentes:** `TelaLogin` exibe apenas `"Meraki"`, enquanto `TelaRedefinirSenha` acrescenta o subtítulo `"Poder cuidar a partir do conforto da sua casa"`. O avatar do participante aparece em **3 formatos diferentes**: miniatura de corpo inteiro em pose A-pose (`40×56dp`) em `TelaInicio`, recorte circular de rosto (`88×88dp`) em `TelaPerfil`, e um **emoji genérico** (`🏋️`/`🧘‍♀️`) em `TelaInstrucao`.
- **Artefato decorativo sem função:** `TelaInstrucao.tsx:130` exibe `statusPill` (barra branca `40×6dp` no topo direito do header) herdada de mockup, sem ação nem significado.

---

### 12.4. Usabilidade e heurísticas de Nielsen

| # | Heurística de Nielsen | Avaliação | Evidências concretas observadas na aplicação |
|---|---|---|---|
| **1** | **Visibilidade do status do sistema** | **Insatisfatório** | • Durante `POST /sessoes` na abertura de `TelaTreinoExecucao`, a tela mostra `"Descanso"` com um `"3"` congelado sem indicador de carregamento.<br>• `TimerExecucao` não exibe os segundos restantes durante o exercício (apenas barra horizontal).<br>• Pausar o treino não altera visualmente o vídeo nem exibe selo `"PAUSADO"`.<br>• Botões `"Tentar novamente"` (`TelaInicio`, `TelaPerfil`, `TelaEngajamento`) e botões do modal `perguntaRefazer` não exibem spinner durante a requisição (`BUG-012`).<br>• Na `TelaInicio`, o círculo azul de `"Hoje"` sobrescreve o verde de `"Treino realizado"`, escondendo o status concluído do dia atual.<br>• Após enviar avaliação OMNI, salta para `Ranking` sem informar quantos pontos/medalhas o participante acabou de ganhar. |
| **2** | **Correspondência entre sistema e mundo real** | **Requer melhorias** | • Pontos positivos: mensagens motivacionais calorosas em português acessível e ilustrações de esforço na escala OMNI.<br>• Problemas: uso de anglicismos para público 60+ (`"Login"`, `"próximo card"`, `"não marcará pontos no game!"`), jargão de desktop (`"clique em Iniciar"` em vez de `"toque"`), rótulo `"Descanso"` para a preparação inicial antes do 1º exercício, `"Descanso: 0s"` em `StatsRow` quando há descanso de transição de `10s`, e conflito terminológico (`Fase`, `Nível`, `Categoria` para o mesmo dado). |
| **3** | **Controle e liberdade do usuário** | **Crítico** | • **Beco sem saída em `TelaFeedback` (`UX-006`):** interromper treino com `< 50%` leva à tela de avaliação sem botão voltar e sem Tab Bar, onde o envio sempre falha com HTTP `400` — sem saída possível.<br>• Seta `←` no card 0 de `TelaInstrucao` não faz nada (`BUG-003`).<br>• Ausência de `BackHandler` global no Android fecha/minimiza o app no meio do treino (`NAV-001`).<br>• `"Sair da conta"` em `TelaPerfil` desloga imediatamente sem diálogo de confirmação (`UX-004`).<br>• `ModalPremios` não fecha ao tocar no fundo escuro e não possui botão `×` no topo. |
| **4** | **Consistência e padrões** | **Insatisfatório** | • 7 tons de azul, 3 verdes, 6 raios de botão, 3 padrões de modal, 4 sistemas de ícones.<br>• Emojis da Tab Bar não mudam de cor ao selecionar a aba.<br>• Título do treino duplica fase e nível em `TelaInicio` e `TelaInstrucao` (`INICIANTE – NÍVEL 1 · TREINO A - NÍVEL 1 - INICIANTE`), confirmado na captura real do Android.<br>• Avatar aparece de corpo inteiro na Home, rosto circular no Perfil e emoji na Instrução.<br>• Card 1 da `TelaInstrucao` referencia o botão `"Iniciar"`, mas o botão no Card 2 chama-se `"Iniciar treino"`. |
| **5** | **Prevenção de erros** | **Insatisfatório** | • Em `AcoesTreino`, o botão vermelho destrutivo `"Finalizar Treino"` tem maior destaque visual que `"Pausar Treino"` e fica a apenas `10dp` abaixo dele, favorecendo toques acidentais durante o exercício.<br>• Em `TelaInstrucao`, deslizar horizontalmente para a esquerda no Card 2 dispara o treino sem confirmação (`UX-005`).<br>• `TelaLogin` permite submeter CPF vazio/incompleto e senha vazia (`BUG-011`).<br>• `TelaEscolhaAvatar` permite pular o onboarding obrigatório via seta `←` (`BUG-011`).<br>• `TelaPerfil` permite logout instantâneo por toque acidental. |
| **6** | **Reconhecimento em vez de memorização** | **Requer melhorias** | • `TabelaRanking` usa **apenas ícones** no cabeçalho das 4 colunas numéricas (sem rótulos curtos `"Pts"`, `"Estr."`, `"Med."`, `"Trof."`), forçando o idoso a memorizar ou abrir o botão `?`.<br>• Botão de ajuda em `TelaEngajamento` mostra somente `?` (o estilo `botaoPremiosTexto` existe, mas o texto `"Como ganhar"` foi omitido).<br>• Calendário não tem legenda de cores nem indicação de que dias verdes são tocáveis.<br>• `TelaFeedback` não exibe o seletor azul na trilha antes do primeiro toque e omite legenda na nota `4`.<br>• `TelaTreinoExecucao` omite completamente as instruções textuais do exercício (`InstrucoesExercicio` não renderizado). |
| **7** | **Flexibilidade e eficiência de uso** | **Requer melhorias** | • Iniciar um treino pela Home exige **3 toques** (`Iniciar Treino` → `Próximo` → `Iniciar treino`), passando por um Card 1 sem informação acionável.<br>• Ausência de persistência de sessão obriga digitar CPF e senha toda vez que o app reinicia (`API-001`).<br>• Inputs sem `returnKeyType`/`onSubmitEditing` impedem avançar do campo CPF para Senha pelo teclado.<br>• `Seu Progresso` na `TelaInicio` não é clicável para levar ao detalhamento em `Ranking`. |
| **8** | **Design estético e minimalista** | **Requer melhorias** | • Layout geral limpo com cartões bem separados, porém prejudicado pela moldura de protótipo `390×720` que cria duplo enquadramento em celular real, pela `statusPill` decorativa inútil em `TelaInstrucao`, pela duplicação de texto no título do treino e pela exposição de URL técnica no erro de vídeo (`SEC-006`). |
| **9** | **Reconhecimento, diagnóstico e recuperação de erros** | **Crítico** | • `TelaRedefinirSenha` exibe `"Data de nascimento é obrigatória"` retornado pelo backend para um campo que **não existe na tela** (`UX-007`).<br>• `tratarResposta` em `treinoService.ts` exibe mensagens técnicas com código HTTP (`"Não foi possível enviar a avaliação (status 400)"`) descartando a explicação real do backend (`API-002`).<br>• Falhas de troca de mês no calendário (`BUG-013`) e falhas ao salvar treino (`BUG-001`) são silenciadas sem qualquer aviso.<br>• Erro de vídeo não oferece botão `"Tentar novamente"` (`BUG-002`). |
| **10** | **Ajuda e documentação** | **Requer melhorias** | • Ponto forte: `ModalPremios` explica com clareza exemplar as regras de pontos, medalhas, estrelas e troféus.<br>• Lacunas: não há orientação contextual na `TelaFeedback` explicando como interagir com a barra vertical (tocar/arrastar), não há legenda explicativa de `0 a 10` no `GraficoEsforco`, não há guia de execução textual nos exercícios (`InstrucoesExercicio` desligado) e não há canal de suporte/ajuda caso o participante esqueça dados ou tenha dificuldades. |

---

### 12.5. Navegação e jornadas

#### Mapa das jornadas críticas e pontos de atrito

```mermaid
flowchart TD
    LOGIN["TelaLogin (CPF + Senha)"] -->|"Esqueceu sua senha?"| RESET["TelaRedefinirSenha"]
    RESET -->|"Confirmar -> PATCH /senha sem dataNascimento"| RESET_ERR["DEAD-END UX-007: HTTP 400 'Data de nascimento é obrigatória'"]
    LOGIN -->|"1º acesso sem avatar"| AVATAR["TelaEscolhaAvatar"]
    AVATAR -->|"Seta <- (bypass BUG-011)"| HOME["Aba Início (TelaInicio)"]
    AVATAR -->|"Continuar (salva)"| HOME
    LOGIN -->|"Já tem avatar"| HOME

    HOME -->|"1. Iniciar Treino"| INTRO1["TelaInstrucao Card 1 (Seta <- inoperante)"]
    INTRO1 -->|"2. Próximo"| INTRO2["TelaInstrucao Card 2 (Materiais / Swipe acidental)"]
    INTRO2 -->|"3. Iniciar treino"| PREP["TelaDescanso Inicial (3s - rótulo 'Descanso')"]
    PREP --> EXEC["TelaTreinoExecucao (Sem scroll, sem timer numérico, sem instruções)"]
    EXEC -->|"Interromper < 50%"| MODAL_END["ModalFinalizarTreino -> Continuar"]
    MODAL_END -->|"Sempre abre Feedback"| FB["TelaFeedback (Sem voltar, sem Tab Bar)"]
    FB -->|"Enviar Avaliação (< 50%)"| FB_ERR["DEAD-END UX-006: HTTP 400 sem saída na tela"]
    EXEC -->|"Concluir >= 50% ou 100%"| MODAL_OK["ModalFinalizarTreino -> Continuar"]
    MODAL_OK --> FB2["TelaFeedback (OMNI 0-10)"]
    FB2 -->|"Enviar Avaliação (200 OK)"| RANK["Aba Ranking (Salto direto sem celebração)"]

    HOME -->|"Aba Perfil"| PERFIL["TelaPerfil"]
    PERFIL -->|"Sair da conta (sem confirmação)"| LOGIN_AGAIN["TelaLogin -> Próximo login cai na Aba Treino (BUG-004)"]
```

#### Análise detalhada por jornada

1. **Jornada de Acesso e Recuperação (`TelaLogin` → `TelaRedefinirSenha` → `TelaEscolhaAvatar`):**
   - *Atritos:* 100% quebrada na recuperação de senha (`UX-007`); falta de persistência exige refazer login a cada encerramento do app (`API-001`); erros persistem ao alternar entre Login e Redefinir Senha (`BUG-011`); no primeiro acesso, a seta `←` em `TelaEscolhaAvatar` permite pular o cadastro obrigatório de avatar (`BUG-011`).
2. **Jornada Principal de Treino (`TelaInicio` → `TelaInstrucao` → `TelaTreinoExecucao` → `TelaFeedback` → `TelaEngajamento`):**
   - *Atritos:* excesso de 3 toques para começar (Card 1 redundante); seta `←` inoperante no Card 1; botão `"Iniciar treino"` verde de baixíssimo contraste (`2,31:1`); preparação inicial chamada de `"Descanso"`; ausência de instruções e de segundos na execução; botão destrutivo vermelho proeminente a `10dp` de `Pausar`; **beco sem saída fatal** ao interromper com `< 50%` (`UX-006`); salto silencioso para `Ranking` após avaliação sem celebrar a conquista.
3. **Jornada de Acompanhamento e Conta (`TelaInicio` ↔ `TelaEngajamento` ↔ `TelaPerfil`):**
   - *Atritos:* `TelaInicio` duplica o título do treino, oculta o verde do dia concluído sob o azul de `"Hoje"`, não oferece legenda do calendário e mantém `Seu Progresso` não clicável; `TelaEngajamento` recarrega com spinner inteiro a cada troca de aba (`API-003`), omite rótulos nas colunas da tabela e esconde o progresso da sequência semanal para a estrela; `TelaPerfil` mistura termos (`Nível Iniciante` vs `Categoria`), desmonta as abas ao abrir `Alterar Avatar` (`NAV-001`) e desloga sem confirmação jogando o próximo login na aba `Treino` (`BUG-004`).

#### Arquitetura da informação

- **Inconsistência terminológica:** o mesmo conceito (`INICIANTE` / `INTERMEDIARIO` / `AVANCADO`) recebe **3 rótulos diferentes**: `"Fase"` (`TabelaRanking`), `"Nível"` (`TelaPerfil:131` → `"Nível Iniciante"`, gerando ambiguidade com `Nível 1` e `Nível 2`) e `"Categoria"` (`TelaPerfil:188`).
- **Identidade do usuário fragmentada:** `TelaInicio` cumprimenta pelo primeiro nome civil (`Olá, Usuário`), `TabelaRanking` exibe `Você (Teste)` (nome do avatar), e `TelaPerfil` destaca o nome civil no topo e o nome do avatar apenas numa linha secundária de `Dados Pessoais`.
- **Informação fora de contexto no modal `perguntaRefazer`:** o backend retorna `"Quando você retornar por aqui, deseja refazer esse treino?"` dentro de um modal intitulado `"Bom te ver de novo!"` — redação no futuro exibida quando o participante já retornou.

---

### 12.6. Responsividade

| Cenário / Condição | Evidência (execução / geometria de código) | Problemas identificados |
|---|---|---|
| **Smartphone Android real (`1080×2400`, `400dpi` → `432×960dp`)** | **CONFIRMADO** via captura real no dispositivo físico | `phoneShell` (`maxWidth: 390, height: 720`) deixa ~`240dp` verticais (~25% da tela) desperdiçados em fundo cinza `#f8fafc` com sombra e bordas arredondadas, reduzindo inutilmente a área útil de leitura. |
| **Smartphones compactos (`360×640dp`, `375×667dp`)** | **PROVÁVEL** (geometria determinística) | `phoneShell` (`height: 720`) + `phoneShellWrap` (`paddingVertical: 20` × 2 = `40`) exige `760dp` verticais. Em `640dp`, ocorre corte de `120dp`, amputando cabeçalho e/ou bottom tab bar (`UX-001`). Na `TabelaRanking`, `238dp` de larguras fixas deixam apenas ~`84dp` para o nome do participante, truncando nomes como `"Você (Seu João)"` (`UX-004`). |
| **Tablets (`supportsTablet: true` em `app.json`) e modo paisagem** | **PROVÁVEL** | O app fica aprisionado em uma caixa estreita de `390×720` no centro da tela em tablets; em paisagem (altura ~`360–412dp`), `TelaLogin`, `TelaRedefinirSenha`, `TelaEscolhaAvatar`, `TelaTreinoExecucao`, `TelaDescanso` e `TelaFeedback` ficam severamente cortadas por ausência de `ScrollView`. |
| **Teclado virtual aberto** | **CONFIRMADO** no código (`UX-002`) | `TelaLogin`, `TelaRedefinirSenha` e `TelaEscolhaAvatar` não possuem `KeyboardAvoidingView` nem `ScrollView`; o teclado cobre o campo inferior e o CTA principal. |
| **Safe Areas / Android 15+ (`edgeToEdgeEnabled: true`)** | **CONFIRMADO** (`UX-001`) | `SafeAreaView` importada de `react-native` é ignorada no Android, sem `react-native-safe-area-context`. |
| **Escala de fonte ampliada (`130%–200%`)** | **PROVÁVEL** | Alturas rígidas (`height: 44/46/48/54/58`), `ExercicioHeader` sem `flex: 1`, `TelaTreinoExecucao` sem rolagem (`~642dp` fixos), `TelaDescanso` com anel fixo `260×260dp`, `TelaFeedback` sem rolagem (`minHeight: 330`) e `TelaPerfil` `dadosValor` sem `flexShrink: 1` provocam cortes e sobreposição de textos. |

---

### 12.7. Acessibilidade

Avaliação orientada pelas diretrizes **WCAG 2.2 (nível AA)** e recomendações para **idosos (W3C WAI Older Users)**:

1. **Acessibilidade visual:**
   - **14 falhas de contraste WCAG 2.2 AA** medidas matematicamente (ver tabela da Seção 12.3.1), incluindo CTAs críticos (`2,31:1` em `"Iniciar treino"`, `3,09:1`/`1,24:1` em `"Continuar"`), mensagens de erro (`3,91:1`), `"Sair da conta"` (`3,66:1`) e metadados (`2,86:1` a `4,31:1`).
   - **Tipografia subdimensionada:** textos de `11px` e `12px` em `TelaPerfil`, `TelaInicio`, `FluxoTelas`, `ExercicioHeader` e `StatBox`.
   - **Uso exclusivo de cor (WCAG 2.2 SC 1.4.1):** calendário diferencia `"Hoje"` (azul) e `"Dia com treino"` (verde) apenas por cor — e quando coincidem no mesmo dia, o azul anula o verde sem ícone, ponto ou borda distintiva.
   - **Tempo de leitura insuficiente (WCAG 2.2 SC 2.2.1):** `BannerBoasVindas` desaparece automaticamente em `6.000 ms` mesmo para mensagens de 30+ palavras (~178 caracteres), insuficiente para leitura confortável por idosos.
2. **Acessibilidade motora e de toque (WCAG 2.2 SC 2.5.8 / HIG `44dp` / Material `48dp`):**
   - Células do calendário confirmadas na árvore real do Android em **`28×28dp`** (`70×70px` a `400dpi`); setas de mês medidas em **`21,6×26,8dp`**.
   - Linhas da escala OMNI em `TelaFeedback` têm `~30dp` de altura útil (`330 / 11`), dificultando seleção precisa para usuários com tremor motor.
   - Botão destrutivo `"Finalizar Treino"` colado (`10dp`) abaixo de `"Pausar Treino"`.
   - Botão de fechar modal (`ModalPremios`, `ModalFinalizarTreino`, `perguntaRefazer`) sem padrão consistente de fechamento por toque externo/botão Voltar.
3. **Leitores de tela (TalkBack / VoiceOver) — falhas confirmadas na árvore real do Android:**
   - **Tab Bar (`FluxoTelas.tsx:468-480`):** o dump real do Android registrou `desc='🏠, Início'`, `desc='🏋️, Treino'`, `desc='🏆, Ranking'`, `desc='👤, Perfil'` — o TalkBack narra o nome dos emojis antes de cada aba e **não anuncia `role="tab"` nem o estado `selected`**.
   - **Banner de boas-vindas (`TelaInicio.tsx:647`):** define `accessibilityLabel="Aviso"` no `Pressable` pai, o que **sobrescreve o texto filho (`mensagemEntrada`)** no TalkBack/VoiceOver — o usuário cego ouve apenas `"Aviso, botão"` e nunca escuta a mensagem motivacional!
   - **Controles sem semântica:** alternadores de visibilidade de senha (`IconeOlho`), botões voltar (`TelaRedefinirSenha`, `TelaEscolhaAvatar`, `TelaInstrucao`, `ExercicioHeader`), `AcoesTreino`, `ModalFinalizarTreino` (sem `accessibilityViewIsModal`), barra `"Seu Progresso"` em `TelaInicio` (sem `progressbar`) e `AnelProgresso` em `TelaDescanso` (sem `accessibilityLabel`/`liveRegion`).
   - **Dias sem treino no calendário:** apesar de `disabled={!temTreino}`, o dump Android lista todos os 31 dias com `click=true`, gerando ruído na navegação por foco.
   - **Ponto positivo a preservar:** `TelaFeedback` implementa `accessibilityRole="adjustable"` com `accessibilityActions` (`increment`/`decrement`), e `telas/ranking/*` possui excelentes labels agregados por linha.

---

### 12.8. Microinterações e feedback

- **Ausência de feedback de pressionamento (`pressed`):** com exceção de `TelaEngajamento` e `ModalPremios`, **nenhum `Pressable`** nas demais 8 telas altera opacidade, cor ou escala ao toque (e vários botões usam `Pressable` em vez de `TouchableOpacity` sem callback de estilo), gerando incerteza tátil — especialmente crítica para idosos, que frequentemente tocam duas vezes ao achar que o botão "não funcionou".
- **Operações em andamento sem feedback:**
  - `POST /sessoes` na entrada de `TelaTreinoExecucao` exibe `"Descanso / 3"` estático.
  - Botões `"Tentar novamente"` (`TelaInicio`, `TelaPerfil`, `TelaEngajamento`) não ativam spinner nem bloqueiam toques repetidos (`BUG-012`).
  - `ModalPerguntaRefazer` desabilita os botões durante `respondendoPerguntaRefazer`, mas sem alterar rótulo ou exibir `ActivityIndicator`.
  - `finalizarSessao` ocorre em segundo plano sem aguardar confirmação (`BUG-001`).
- **Estados sem confirmação ou recompensa:**
  - `TelaRedefinirSenha` volta silenciosamente para `TelaLogin` após sucesso (`BUG-011`).
  - `TelaTreinoExecucao` pausada não exibe overlay nem badge `"Treino pausado"`.
  - Após enviar a escala OMNI em `TelaFeedback`, o app abre `Ranking` silenciosamente, descartando o `resumoSessao` de pontos/medalhas retornado pelo backend (`POST /avaliacoes`) — perdendo o principal momento de recompensa emocional da gamificação.
  - Emojis da Tab Bar não refletem visualmente o estado ativo.

---

### 12.9. Formulários e comunicação

#### Auditoria individual dos formulários

1. **`TelaLogin`:** possui máscara automática de CPF (`formatCpf`) e alternância de senha visível (`IconeOlho`), mas carece de validação pré-envio (`BUG-011`), `KeyboardAvoidingView`/`ScrollView` (`UX-002`), destaque visual de foco nos inputs, atributos `autoComplete` (`username`/`current-password`), `returnKeyType` (`next`/`done`), `onSubmitEditing` (avançar para senha e submeter), limpeza de `loginError` ao digitar e acessibilidade nos campos/ícone de olho.
2. **`TelaRedefinirSenha`:** **completamente inoperante contra o backend atual** por omitir o campo obrigatório `Data de nascimento` (`UX-007`), além de aceitar CPFs matematicamente inválidos (`000.000.000-00`), não validar em tempo real os critérios da senha (checklist visual de 8+ caracteres, letra e número), não destacar qual campo tem erro, omitir `KeyboardAvoidingView`/`ScrollView` e não confirmar sucesso após salvar.
3. **`TelaEscolhaAvatar`:** oculta o campo `"Nome do avatar"` até a escolha do gênero (salto de layout), deixa o botão `"Continuar"` desabilitado em contraste `1,24:1` sem indicar o que falta preencher, não possui `KeyboardAvoidingView`/`ScrollView` (teclado encobre o campo e o botão) e permite saída acidental via seta `←` no primeiro acesso (`BUG-011`).
4. **`TelaFeedback` (entrada OMNI 0–10):** não exibe o seletor antes do primeiro toque, não informa por texto como usar a barra, usa linhas de `~30dp`, omite rótulo na nota `4` e não possui ação de escape caso o envio falhe.

#### Avaliação de conteúdo (UX Writing) e sugestões de texto alternativo

| Localização | Texto atual | Problema identificado | Sugestão de texto alternativo |
|---|---|---|---|
| `TelaLogin:42` | `Login` | Anglicismo pouco natural para idosos brasileiros | `Entrar na sua conta` (ou `Entrar`) |
| `TelaInicio:120` / `TelaInstrucao:116` | `INICIANTE – NÍVEL 1 · TREINO A - NÍVEL 1 - INICIANTE` | Redundância visual (fase e nível repetidos 2×) | `Treino A · Iniciante – Nível 1` |
| `TelaInstrucao:149-153` | `Confira os materiais que você vai precisar no próximo card. Assim que estiver com tudo em mãos, clique em Iniciar para começar.` | Anglicismo (`card`), termo de desktop (`clique`) e nome de botão divergente (`Iniciar` vs `Iniciar treino`) | `Separe os materiais abaixo. Quando estiver pronto(a), toque em "Iniciar treino".` *(em tela única)* |
| `TelaDescanso:31` *(no início)* | `Descanso` *(antes do 1º exercício)* | Semântica incorreta: usuário ainda não se exercitou | `Prepare-se!` *(quando `descansoInicial === true`)* |
| `ModalFinalizarTreino:16-17` | `Você realizou poucos minutos de treino, isso pode prejudicar a sua saúde. E se encerrar agora, não marcará pontos no game! Tem certeza de que quer finalizar o treino agora?` | Tom culpabilizante/alarmista (arriscado se o idoso parar por dor/tontura) + anglicismo (`game`) | `Você fez menos da metade do treino de hoje. Se encerrar agora, esta sessão não contará pontos nem progresso. Se estiver cansado(a) ou com desconforto, tudo bem parar e descansar. Deseja encerrar agora?` |
| `TelaInicio:45-46` | `...Te espero aqui! Até mais` / `comprometido/comprometida` | Falta ponto final; barra `o/a` quebra fluidez na leitura e no TalkBack | `...Te espero aqui na segunda-feira. Até lá!` / `Que dedicação com a sua saúde!` |
| `TelaInicio` *(via API `perguntaRefazer`)* | `Quando você retornar por aqui, deseja refazer esse treino?` | Tempo verbal no futuro dentro de modal `"Bom te ver de novo!"` | `Na última sessão você concluiu parte deste treino. Deseja refazê-lo hoje?` |
| `TelaPerfil:131` e `188` | `Nível Iniciante` / `Categoria` | Conflito com `"Fase"` e `"Nível 1/2"` usados nas demais telas | `Fase Iniciante · Nível 1` (header) e `Fase atual` (em Dados Pessoais) |
| `TabelaRanking:83` | `1 participantes nesta fase` | Erro de concordância singular/plural (`BUG-012`) | `1 participante nesta fase` / `{N} participantes nesta fase` |
| `services/treinoService.ts:53` | `Não foi possível enviar a avaliação (status 400)` | Exposição de jargão HTTP sem orientar recuperação | Mensagem amigável do `payload.error` ou `"Não foi possível enviar sua avaliação agora. Verifique a internet e tente novamente."` |

---

### 12.10. Avaliação quantitativa

| Dimensão | Peso | Nota (0–10) | Nota ponderada | Classificação | Justificativa resumida baseada em evidências |
|---|---:|---:|---:|---|---|
| Consistência visual e identidade | 15% | **4,5** | 0,675 | Insatisfatório | 7 tons de azul, 3 verdes, 6 raios de botão, 3 padrões de modal, 4 sistemas de ícones, avatar em 3 formatos e header inconsistente em Auth; parcialmente compensado por base limpa e módulo `ranking` bem padronizado. |
| Usabilidade e heurísticas de Nielsen | 20% | **4,8** | 0,960 | Insatisfatório | 2 becos sem saída críticos confirmados (`UX-006`, `UX-007`), botão voltar inoperante em `TelaInstrucao`, ausência de instruções e timer numérico na execução, hierarquia invertida em `AcoesTreino`, 3 cliques para treinar e logout sem confirmação. |
| Navegação e arquitetura da informação | 15% | **4,5** | 0,675 | Insatisfatório | Roteamento manual sem `BackHandler`, desmontagem de abas no avatar, logout levando à aba errada (`BUG-004`), título de treino duplicado, conflito `Fase`/`Nível`/`Categoria`, calendário sem legenda e colunas do ranking sem rótulo. |
| Responsividade mobile | 15% | **3,5** | 0,525 | Insatisfatório | Moldura fixa `390×720` confirmada em Android real (`1080×2400`) com ~25% de espaço desperdiçado e risco de corte em `360×640`, `SafeAreaView` legada com `edgeToEdgeEnabled: true`, formulários sem `KeyboardAvoidingView`/`ScrollView` e telas de treino/feedback sem rolagem. |
| Acessibilidade | 15% | **4,2** | 0,630 | Insatisfatório | 14 falhas de contraste WCAG 2.2 AA (`1,24:1`–`4,42:1`), textos `11–12px`, alvos `28×28dp` no calendário confirmados no Android, TalkBack lendo emojis nas abas e mascarando o texto do banner (`"Aviso"`), e toast de 6s para textos longos; atenuado pelo bom trabalho em `telas/ranking/` e `accessibilityRole="adjustable"` em `TelaFeedback`. |
| Feedback e microinterações | 10% | **5,0** | 0,500 | Requer melhorias | Conta com bipes sonoros, anel de descanso, barra de execução, `RefreshControl` e animações no banner, mas falha em estado `pressed`, estado visual de pausa, loading em `POST /sessoes`/retry, confirmação de senha redefinida e celebração pós-treino. |
| Formulários e comunicação | 10% | **4,5** | 0,450 | Insatisfatório | Boa máscara de CPF e visibilidade de senha, porém `TelaRedefinirSenha` quebrada frente ao backend (`dataNascimento` ausente), falta de validação/autofill/teclado, anglicismos (`Login`, `card`, `game`) e copy culpabilizante ao interromper treino. |
| **Nota ponderada geral** | **100%** | — | **4,4 / 10,0** | **Insatisfatório** | Faixa **3,0 a 4,9 (insatisfatório)**: experiência funcionalmente comprometida por becos sem saída, barreiras visuais/motoras para idosos e layout de protótipo. |

> **Nota metodológica:** as pontuações acima constituem uma avaliação qualitativa estruturada de auditoria especialista (heurística + inspeção de código + contraste matemático WCAG 2.2 + validação ao vivo no Android/API), e não substituem testes empíricos moderados com usuários idosos reais. Aspectos não observados diretamente em múltiplos aparelhos (ex.: comportamento de teclado em iOS e renderização com escala de fonte 200%) foram ponderados de forma conservadora com base na evidência determinística dos estilos.

---

### 12.11. Problemas encontrados

> **Referência cruzada (sem duplicação):** os problemas de UX/UI já detalhados na **Seção 5** da auditoria técnica permanecem válidos com seus identificadores originais — **`[UX-001]`** (moldura `390×720` e `SafeAreaView` legada — **confirmado ao vivo** no Android `1080×2400`), **`[UX-002]`** (formulários sem `KeyboardAvoidingView`/`ScrollView`), **`[UX-003]`** (`TelaTreinoExecucao`/`TelaDescanso` sem rolagem e `ExercicioHeader` sem `flex: 1`), **`[UX-004]`** (alvos `28×28dp` no calendário — **confirmado ao vivo** na árvore Android, `TabelaRanking` comprimida e logout sem confirmação) e **`[UX-005]`** (3 implementações de modal e swipe acidental em `TelaInstrucao`) — além dos impactos de UX ligados a `BUG-003`, `BUG-004`, `BUG-009`, `BUG-011`, `BUG-012`, `BUG-013` e `NAV-001`. Abaixo seguem os **16 novos problemas especializados de UX/UI** em ordem sequencial (`[UX-006]` a `[UX-021]`).

---

#### [UX-006] Beco sem saída na `TelaFeedback` ao interromper treino com menos de 50% de conclusão

- **Tela/componente:** `FluxoTelas.tsx` → `TelaFeedback.tsx` → `services/treinoService.ts`
- **Categoria:** Fluxo / Usabilidade / Controle do Usuário
- **Severidade:** CRÍTICA
- **Confiança:** CONFIRMADO
- **Localização no código:** `estrutura/FluxoTelas.tsx:130-144, 202-213, 404`; `telas/TelaFeedback.tsx:55, 125-230`; `services/treinoService.ts:51-55, 183-194`
- **Descrição:** Ao encerrar antecipadamente um treino com menos de 50% das séries concluídas, `handleTreinoFinish` ainda direciona o participante para `screenIndex = 'feedback'`. Nessa tela, a bottom bar é ocultada (`escondeBottomBar = true`), `TelaFeedback` não renderiza nenhum botão de voltar/fechar (a prop `onBackPress` não é utilizada) e, ao tentar enviar qualquer nota, o backend rejeita `POST /avaliacoes` com HTTP `400` pois a regra de negócio só aceita feedback OMNI para sessões ≥ 50%.
- **Evidência:** Verificação direta na API local com sessão de 30% (`id: 286`) retornou `HTTP 400 {"error":"Feedback OMNI só é aceito para sessões com pelo menos 50% de conclusão."}`. No frontend, `tratarResposta` descarta o texto da API e exibe apenas `"Não foi possível enviar a avaliação (status 400)"` sem oferecer qualquer botão de retorno.
- **Impacto na experiência:** Se um participante idoso interromper o treino por fadiga, dor ou tontura antes da metade, fica **permanentemente preso** na tela de avaliação, recebendo erro técnico a cada tentativa e sendo obrigado a fechar o aplicativo à força.
- **Recomendação:** Em `handleTreinoFinish`, só navegar para `'feedback'` quando `percentual >= 50`; para sessões `< 50%`, encerrar diretamente retornando para a aba `'inicio'` após o modal `"Treino finalizado"`. Adicionalmente, incluir um botão secundário de saída segura na `TelaFeedback` em caso de erro de rede/API e exibir a mensagem legível de `payload.error`.
- **Resultado esperado:** Interrupções com `< 50%` encerram o fluxo com acolhimento e retorno imediato à tela inicial, eliminando qualquer possibilidade de aprisionamento do usuário.

---

#### [UX-007] Formulário `TelaRedefinirSenha` incompatível com o backend (campo obrigatório `Data de nascimento` ausente)

- **Tela/componente:** `TelaRedefinirSenha.tsx` / `services/treinoService.ts`
- **Categoria:** Formulários / Fluxo / Recuperação de Erros
- **Severidade:** CRÍTICA
- **Confiança:** CONFIRMADO
- **Localização no código:** `telas/TelaRedefinirSenha.tsx:26-59, 78-125`; `services/treinoService.ts:79-91`
- **Descrição:** A tela `"Redefinir senha"` solicita apenas `CPF`, `Nova senha` e `Confirmar senha` e envia `{ cpf, novaSenha }` em `PATCH /senha`. Entretanto, o backend exige obrigatoriamente `dataNascimento` na requisição, fazendo 100% das tentativas de redefinição falharem.
- **Evidência:** Teste ao vivo contra o backend local com o payload exato enviado por `redefinirSenha()` retornou `HTTP 400 {"error":"Data de nascimento é obrigatória"}`, exibindo ao usuário uma mensagem sobre um campo inexistente na interface.
- **Impacto na experiência:** Nenhum participante que esquecer a senha consegue recuperar acesso à conta pelo aplicativo, gerando bloqueio total de uso e dependência de suporte manual da equipe da pesquisa.
- **Recomendação:** Incluir o campo `Data de nascimento` (com máscara `DD/MM/AAAA`, teclado numérico e conversão segura para `YYYY-MM-DD`) em `TelaRedefinirSenha`, enviá-lo em `redefinirSenha(...)` e exibir confirmação explícita de sucesso antes de voltar ao login.
- **Resultado esperado:** Participantes conseguem redefinir a própria senha com autonomia, validação clara e confirmação visual de conclusão.

---

#### [UX-008] Falhas sistemáticas de contraste de cores (WCAG 2.2 AA) em CTAs, erros e rótulos para idosos

- **Tela/componente:** `TelaInstrucao.tsx`, `TelaEscolhaAvatar.tsx`, `TelaFeedback.tsx`, `TelaLogin.tsx`, `TelaRedefinirSenha.tsx`, `TelaInicio.tsx`, `TelaPerfil.tsx`, `FluxoTelas.tsx`, `AcoesTreino.tsx`, `ModalFinalizarTreino.tsx`, `ExercicioMidia.tsx`, `ranking/estilo.ts`
- **Categoria:** Acessibilidade Visual / Identidade Visual
- **Severidade:** ALTA
- **Confiança:** CONFIRMADO
- **Localização no código:** `TelaEscolhaAvatar.tsx:194,282,285`; `TelaInstrucao.tsx:388`; `TelaFeedback.tsx:334,343,355`; `TelaRedefinirSenha.tsx:245,250`; `TelaLogin.tsx:188`; `TelaInicio.tsx:784,934`; `TelaPerfil.tsx:341,389,423,434,443`; `FluxoTelas.tsx:666`; `treinoExecucao/cores.ts:5,9`; `ranking/estilo.ts:22`
- **Descrição:** Cálculo exato pela fórmula WCAG 2.2 confirmou 14 combinações abaixo do mínimo AA (`4,5:1` para texto normal e `3,0:1` para componentes gráficos), atingindo elementos críticos de ação e feedback.
- **Evidência:** Contrastes medidos: `#ffffff` sobre `#e4e6f3` = **`1,24:1`** (`TelaEscolhaAvatar` desabilitado); `#ffffff` sobre `#1fc45b` = **`2,31:1`** (`"Iniciar treino"`); `#ffffff` sobre `#7d8ce8` = **`3,09:1`** (`"Continuar"` habilitado); `#c9971a` sobre `#fdf4d8` = **`2,41:1`** (ícone Ouro); `#9aa1af` sobre `#ffffff` = **`2,60:1`** (placeholders/`IconeOlho`); `#9099ac` sobre `#ffffff` = **`2,86:1`** (dias da semana); `#8a90a0` sobre `#ffffff` = **`3,19:1`** (regra de senha); `#e5484d` sobre `#fff5f5` = **`3,66:1`** (`"Sair da conta"`); `#7a8298` sobre `#ffffff` = **`3,84:1`** (legendas `11–14px`); `#e5484d` sobre `#ffffff` = **`3,91:1`** (erros e `"Finalizar Treino"`); `#707a90` sobre `#ffffff` = **`4,31:1`** (Tab Bar).
- **Impacto na experiência:** Pessoas idosas (com presbiopia, catarata ou uso em ambientes bem iluminados) têm dificuldade real para ler CTAs principais, regras de senha, mensagens de erro e datas, além de confundir botões habilitados (`#7d8ce8`) com desabilitados.
- **Recomendação:** Substituir por tokens acessíveis verificados: azul primário único `#3250d8` (`6,5:1` com branco), verde primário `#137a3a` (`5,3:1` com branco), vermelho erro/ação `#c92a2f` (`5,6:1` com branco e `5,1:1` em `#fff5f5`), texto secundário `#525b6e` (`6,8:1` sobre branco) e botões desabilitados com fundo `#dfe4f0` + texto `#525b6e` (`5,3:1`), além de elevar fontes mínimas de `11–12px` para `14px`.
- **Resultado esperado:** 100% dos textos e botões atingem WCAG 2.2 AA (e AAA nos elementos principais), aumentando legibilidade e segurança visual para a terceira idade.

---

#### [UX-009] Ausência de tempo numérico na execução, rótulo `"Descanso"` na contagem inicial e falta de indicador visual de pausa

- **Tela/componente:** `TimerExecucao.tsx`, `TelaDescanso.tsx`, `TelaTreinoExecucao.tsx`, `AnelProgresso.tsx`
- **Categoria:** Usabilidade / Visibilidade do Status do Sistema
- **Severidade:** ALTA
- **Confiança:** CONFIRMADO
- **Localização no código:** `telas/treinoExecucao/TimerExecucao.tsx:20-31`; `telas/treinoExecucao/TelaDescanso.tsx:30-40`; `telas/TelaTreinoExecucao.tsx:95-157`; `telas/treinoExecucao/AnelProgresso.tsx:20-40`
- **Descrição:** Três falhas de visibilidade de status afetam o momento central do aplicativo: (1) `TimerExecucao` mostra apenas uma barra horizontal `"Progresso do exercício"` sem exibir os segundos restantes; (2) nos 3 segundos iniciais antes do 1º exercício (e durante a espera de `POST /sessoes`), `TelaDescanso` exibe o título `"Descanso"` com um `"3"` congelado sem loading; (3) ao pausar (`status === 'PAUSADO'`), não há overlay nem badge `"Treino pausado"`, mudando apenas o rótulo do botão inferior; (4) `AnelProgresso` não desenha trilha de fundo circular para dar referência de quanto tempo já passou.
- **Evidência:** `TimerExecucao.tsx` calcula `restantes` (linha 16), mas nunca o renderiza em `<Text>`; `TelaDescanso.tsx:31` fixa `<Text style={styles.titulo}>Descanso</Text>` mesmo quando `descansoInicial === true`; `TelaTreinoExecucao.tsx` não recebe nem exibe estado visual de `sessaoId === null` nem selo visual para `pausado`.
- **Impacto na experiência:** Durante o exercício físico, o idoso não sabe quantos segundos faltam para terminar a série, estranha ver `"Descanso"` antes de começar e pode não perceber rapidamente se o treino está pausado ou travado.
- **Recomendação:** Exibir `Restam {restantes}s` (em fonte tabular grande) junto à barra em `TimerExecucao`; mostrar loading `"Preparando seu treino..."` enquanto `sessaoId === null` e usar título `"Prepare-se!"` quando `descansoInicial === true`; adicionar trilha de fundo cinza/azul-claro em `AnelProgresso`; e exibir faixa/badge visível `"Treino pausado"` sobre a área de mídia/anel quando `pausado === true`.
- **Resultado esperado:** O participante acompanha o ritmo de cada exercício e descanso com previsibilidade total e sem ambiguidade.

---

#### [UX-010] Ausência de instruções do exercício durante a execução (`InstrucoesExercicio` morto) e `"Descanso: 0s"` enganoso

- **Tela/componente:** `TelaTreinoExecucao.tsx`, `StatsRow.tsx`, `InstrucoesExercicio.tsx`
- **Categoria:** Usabilidade / Arquitetura da Informação / Acessibilidade Cognitiva
- **Severidade:** ALTA
- **Confiança:** CONFIRMADO
- **Localização no código:** `telas/TelaTreinoExecucao.tsx:131-157`; `telas/treinoExecucao/StatsRow.tsx:13-21`; `telas/treinoExecucao/InstrucoesExercicio.tsx:1-77`
- **Descrição:** Embora todos os exercícios cadastrados contenham instruções passo a passo (`exercicio.instrucao: string[]`) e o componente `InstrucoesExercicio.tsx` já exista pronto no projeto, ele nunca é importado nem renderizado em `TelaTreinoExecucao`. Além disso, `StatsRow` exibe sempre `descansoSegundos` (descanso entre séries do mesmo exercício), mostrando `"Descanso: 0s"` nos treinos de 1 série por exercício mesmo quando há `10s` de `descansoTransicaoSegundos` entre exercícios.
- **Evidência:** Payload real do `GET /treinos/participante/16/ativo` devolve `series: 1, descansoSegundos: 0, descansoTransicaoSegundos: 10` e 3 instruções por exercício; `TelaTreinoExecucao.tsx` não importa `InstrucoesExercicio` e passa `descansoSegundos={exercicioAtual.descansoSegundos}` (`0s`) para `StatsRow`.
- **Impacto na experiência:** Participantes que não conseguem discernir detalhes de postura apenas pelo vídeo mudo (baixa visão, tela pequena ou erro de carregamento do vídeo) ficam sem qualquer orientação escrita; e `"Descanso: 0s"` contradiz o descanso de `10s` exibido logo em seguida.
- **Recomendação:** Integrar `InstrucoesExercicio` em `TelaTreinoExecucao` (dentro de `ScrollView`, com área de toque ≥44dp e opção de manter aberta ou pausar ao ler) e exibir em `StatsRow` o descanso efetivamente aplicável (`descansoSegundos` quando `series > 1`, ou `descansoTransicaoSegundos` com rótulo `"Intervalo"` quando `series === 1`).
- **Resultado esperado:** Execução mais segura e acessível (inclusive se o vídeo falhar) e métricas coerentes com o comportamento real do treino.

---

#### [UX-011] Hierarquia visual invertida em `AcoesTreino` e copy culpabilizante em `ModalFinalizarTreino`

- **Tela/componente:** `AcoesTreino.tsx`, `ModalFinalizarTreino.tsx`
- **Categoria:** Prevenção de Erros / Conteúdo e Comunicação / Hierarquia Visual
- **Severidade:** ALTA
- **Confiança:** CONFIRMADO
- **Localização no código:** `telas/treinoExecucao/AcoesTreino.tsx:14-57`; `telas/treinoExecucao/ModalFinalizarTreino.tsx:15-18, 98-105`
- **Descrição:** Em `AcoesTreino`, a ação frequente e segura (`"Pausar Treino"`) é um botão discreto branco com borda fina, enquanto a ação destrutiva (`"Finalizar Treino"`) é um botão sólido vermelho de largura total posicionado a apenas `10dp` abaixo. Além disso, quando o usuário interrompe antes de 50%, `ModalFinalizarTreino` exibe `"Você realizou poucos minutos de treino, isso pode prejudicar a sua saúde. E se encerrar agora, não marcará pontos no game!"` — texto culpabilizante e com anglicismo (`"game"`).
- **Evidência:** `AcoesTreino.tsx:27-52` (`botaoPausar` branco + `marginTop: 10` + `botaoFinalizar` sólido `#e5484d`); `ModalFinalizarTreino.tsx:16-17`.
- **Impacto na experiência:** Risco elevado de toque acidental em `"Finalizar Treino"` durante esforço físico por usuários com menor precisão motora; e potencial risco clínico/emocional ao pressionar um idoso com dor, falta de ar ou tontura a continuar por medo de `"prejudicar a sua saúde"`.
- **Recomendação:** Promover `"Pausar / Retomar Treino"` a botão primário de alto destaque (azul primário sólido ou neutro destacado com altura ≥52dp), rebaixar `"Finalizar Treino"` para botão secundário/outline ou link textual com separação vertical ≥16dp, e reescrever as mensagens de `< 50%` com tom acolhedor que valide a segurança física do participante e remova o termo `"game"`.
- **Resultado esperado:** Redução de interrupções acidentais e comunicação clinicamente responsável e acolhedora.

---

#### [UX-012] Baixa affordance inicial, linhas estreitas (`~30dp`) na escala OMNI e ausência de celebração pós-treino

- **Tela/componente:** `TelaFeedback.tsx`, `FluxoTelas.tsx`
- **Categoria:** Usabilidade / Acessibilidade Motora / Microinterações
- **Severidade:** ALTA
- **Confiança:** CONFIRMADO
- **Localização no código:** `telas/TelaFeedback.tsx:26-32, 128-206, 259-265`; `estrutura/FluxoTelas.tsx:146-165`
- **Descrição:** Ao abrir `TelaFeedback`, `selectedRating` inicia como `null` e o seletor circular azul não é exibido na trilha, deixando apenas uma linha cinza fina sem instrução explícita de toque/arraste. Cada uma das 11 faixas ocupa apenas `~30dp` (`minHeight: 330 / 11`), abaixo do mínimo confortável para idosos (`44–48dp`), e a escala omite rótulo intermediário na nota `4` (`0, 2, 6, 8, 10`). Por fim, após `enviarFeedback` concluir com sucesso, o app apenas muda para `abaAtiva('ranking')` sem celebrar a conquista nem exibir os pontos/medalhas ganhos (embora a API já devolva `gamificacao` e `resumoSessao`).
- **Evidência:** `TelaFeedback.tsx:26-32, 179-186, 261`; `FluxoTelas.tsx:154-157` (`await enviarFeedback(sessaoId, rating); setAbaAtiva('ranking');` ignorando o corpo retornado).
- **Impacto na experiência:** Usuários idosos podem hesitar sem entender onde tocar na escala, errar a nota desejada por falta de precisão em faixas de `30dp` e perder o reforço positivo imediato ao concluir o treino.
- **Recomendação:** Adicionar instrução curta `"Toque em um número ou deslize o dedo na barra"`, exibir um marcador/dica visual na trilha e/ou botões rápidos `−` / `+` abaixo da escala (com o valor escolhido destacado em card grande, ex.: `"Nota selecionada: 4 – Moderado"`), preencher a legenda da nota `4` (conforme escala OMNI) e exibir um cartão/modal celebratório breve com os pontos e prêmios conquistados antes de abrir o Ranking.
- **Resultado esperado:** Seleção de esforço intuitiva, precisa e acessível, encerrando o treino com recompensa clara e motivadora.

---

#### [UX-013] Barreiras específicas de leitor de tela (TalkBack/VoiceOver) na Tab Bar e no banner de boas-vindas

- **Tela/componente:** `FluxoTelas.tsx`, `TelaInicio.tsx`
- **Categoria:** Acessibilidade (Leitores de Tela — WCAG 2.2 SC 1.1.1 / 4.1.2)
- **Severidade:** ALTA
- **Confiança:** CONFIRMADO
- **Localização no código:** `estrutura/FluxoTelas.tsx:38-43, 464-483`; `telas/TelaInicio.tsx:643-652`
- **Descrição:** Duas falhas concretas foram confirmadas diretamente na árvore de acessibilidade do Android e no código: (1) na Tab Bar, os emojis são renderizados em `<Text>` acessíveis dentro de `TouchableOpacity` sem `accessibilityRole="tab"` nem `accessibilityState={{ selected }}`, fazendo o TalkBack ler o nome do emoji antes do rótulo da aba; (2) no banner de boas-vindas de `TelaInicio`, `accessibilityLabel="Aviso"` no `Pressable` pai sobrescreve o texto `mensagemEntrada`, impedindo que leitores de tela leiam a mensagem real.
- **Evidência:** Dump real do Android (`uiautomator dump`): `desc='🏠, Início'`, `desc='🏋️, Treino'`, `desc='🏆, Ranking'`, `desc='👤, Perfil'` (sem papel `tab` nem estado `selected`). Em `TelaInicio.tsx:647`, `accessibilityLabel="Aviso"` substitui `<Text>{mensagemEntrada}</Text>`.
- **Impacto na experiência:** Usuários com deficiência visual ou baixa visão severa ouvindo o TalkBack/VoiceOver escutam descrições confusas de emojis, não sabem em qual aba estão e nunca ouvem o conteúdo real do banner de boas-vindas.
- **Recomendação:** Na Tab Bar, substituir emojis por ícones vetoriais com `importantForAccessibility="no"` e aplicar `accessibilityRole="tab"`, `accessibilityLabel={item.label}` e `accessibilityState={{ selected: ativo }}`. No banner de `TelaInicio`, definir `accessibilityLabel={mensagemEntrada}` (mantendo `accessibilityHint="Toque para fechar este aviso"`).
- **Resultado esperado:** Navegação clara, silenciosa de ruídos de emoji e anúncio completo das mensagens no TalkBack e VoiceOver.

---

#### [UX-014] Título do treino duplicado em tela e conflito terminológico (`Fase` / `Nível` / `Categoria`)

- **Tela/componente:** `TelaInicio.tsx`, `TelaInstrucao.tsx`, `TelaPerfil.tsx`
- **Categoria:** Arquitetura da Informação / Comunicação
- **Severidade:** MÉDIA
- **Confiança:** CONFIRMADO
- **Localização no código:** `telas/TelaInicio.tsx:112-121, 542-548`; `telas/TelaInstrucao.tsx:108-117, 132-134`; `telas/TelaPerfil.tsx:131, 188-189`
- **Descrição:** O backend já entrega `treino.nome` contendo fase e nível (ex.: `"Iniciante – Nível 1 · Treino A"`), mas `tituloTreino()` concatena novamente `NÍVEL ${nivel}` e `${faseLabel}`, gerando títulos redundantes e longos em caixa alta. Em paralelo, o mesmo conceito (`Iniciante` / `Intermediário` / `Avançado`) é chamado de `"Fase"` no Ranking, `"Nível"` no cabeçalho do Perfil (`"Nível Iniciante"`) e `"Categoria"` em Dados Pessoais.
- **Evidência:** Captura real em dispositivo Android e dump UI registraram literalmente `INICIANTE – NÍVEL 1 · TREINO A - NÍVEL 1 - INICIANTE` no card `"Próximo Treino"`. Em `TelaPerfil.tsx:131`: `<Text>Nível {dados.categoria}</Text>`.
- **Impacto na experiência:** Ruído visual, confusão conceitual entre fase (`Iniciante`) e nível (`Nível 1`/`2`) e aumento desnecessário de carga cognitiva.
- **Recomendação:** Exibir `treino.nome` diretamente sem concatenar fase/nível novamente (ou formatar apenas quando não estiverem presentes no nome) e unificar a terminologia em todo o app como **`Fase`** (Iniciante/Intermediário/Avançado) e **`Nível`** (`1`/`2`).
- **Resultado esperado:** Títulos limpos, curtos e vocabulário consistente em 100% das telas.

---

#### [UX-015] Sobreposição visual no calendário (`Hoje` oculta `Treino realizado` e borda selecionada) e falta de legenda

- **Tela/componente:** `TelaInicio.tsx`
- **Categoria:** Usabilidade / Acessibilidade Visual (WCAG 2.2 SC 1.4.1)
- **Severidade:** MÉDIA
- **Confiança:** CONFIRMADO
- **Localização no código:** `telas/TelaInicio.tsx:481-500, 800-824`
- **Descrição:** No calendário mensal, o estilo `diaBadgeHoje` (`backgroundColor: '#3b5cff'`) é aplicado após `diaBadgeComTreino` (`backgroundColor: '#d5f2df'`), sobrescrevendo completamente a marcação verde quando o participante conclui o treino no dia atual. Da mesma forma, `diaBadgeSelecionado` usa `borderColor: '#3b5cff'`, tornando-se invisível ao tocar em `"Hoje"`. Além disso, não existe legenda explicando o significado das cores nem pista visual de que os dias verdes são clicáveis, e o dump Android expõe dias sem treino com `click=true`.
- **Evidência:** `TelaInicio.tsx:490-495` (ordem dos estilos no array) e captura/dump real no Android (`click=true` em todos os 31 dias).
- **Impacto na experiência:** O participante conclui o treino hoje, olha o calendário e não vê a bolinha verde de conquista no dia atual; e usuários novos não descobrem que podem tocar em dias anteriores para rever treinos realizados.
- **Recomendação:** Representar `"Hoje"` por um anel/borda azul (ou badge com ponto indicador verde abaixo do número quando houver treino) em vez de sobrescrever o preenchimento verde; adicionar legenda discreta abaixo do calendário (`● Treino realizado  ○ Hoje · Toque no dia verde para ver detalhes`); e renderizar dias sem treino como `<View>` não clicável.
- **Resultado esperado:** Calendário autoexplicativo, fiel ao status real do dia atual e livre de ruído na árvore de toque.

---

#### [UX-016] Fricção de 3 cliques para iniciar treino (`TelaInstrucao`), `statusPill` decorativo e copy divergente

- **Tela/componente:** `TelaInstrucao.tsx`
- **Categoria:** Eficiência de Uso / Design Minimalista / Conteúdo
- **Severidade:** MÉDIA
- **Confiança:** CONFIRMADO
- **Localização no código:** `telas/TelaInstrucao.tsx:125-177, 241-246`
- **Descrição:** Após tocar em `"Iniciar Treino"` na Home, o participante cai no Card 1 de `TelaInstrucao` — que contém apenas uma mensagem genérica mandando ir ao `"próximo card"` e `"clicar em Iniciar"` — obrigando um clique extra em `"Próximo"` para só então ver os 2 materiais e tocar em `"Iniciar treino"` (total de 3 cliques para começar). No topo direito do header existe ainda `statusPill`, uma barrinha branca puramente decorativa herdada de mockup.
- **Evidência:** `TelaInstrucao.tsx:130` (`<View style={styles.statusPill} />`), linhas 148-154 (`"próximo card"`, `"clique em Iniciar"`), e linhas 98-100 (`"Próximo"` vs `"Iniciar treino"`).
- **Impacto na experiência:** Passos desnecessários, estranhamento com jargões (`"card"`, `"clique"`) e confusão causada pela barrinha decorativa sem função.
- **Recomendação:** Consolidar `TelaInstrucao` em **uma única tela limpa** (avatar real + mensagem breve de preparação + lista de materiais + botão único `"Iniciar treino"`), remover `statusPill` e o swipe horizontal para iniciar, e conectar o botão `←` ao retorno para `Início`.
- **Resultado esperado:** Jornada de início de treino reduzida de 3 para 2 toques claros e sem atrito.

---

#### [UX-017] Fragmentação severa de tokens visuais e emojis na Tab Bar ignorando o estado ativo

- **Tela/componente:** Global (`FluxoTelas.tsx` e todas as telas)
- **Categoria:** Consistência Visual / Design System
- **Severidade:** MÉDIA
- **Confiança:** CONFIRMADO
- **Localização no código:** `estrutura/FluxoTelas.tsx:38-43, 656-672`; estilos de todas as telas (`TelaLogin`, `TelaEscolhaAvatar`, `TelaInicio`, `TelaInstrucao`, `TelaFeedback`, `TelaPerfil`, `ranking/estilo.ts`, `treinoExecucao/cores.ts`)
- **Descrição:** Além das 4 variações de azul citadas na Seção 5 (`UX-005`), a auditoria de UI mapeou **7 tons de azul primário**, **3 verdes**, **6 raios de borda de botão**, **5 padrões de padding horizontal** e **4 sistemas de ícones**. Na Tab Bar, `tabIconActive` aplica `color: '#3b5cff'` em emojis coloridos (`🏠`, `🏋️`, `🏆`, `👤`), propriedade completamente ignorada pelo motor de renderização nativo.
- **Evidência:** Captura real em dispositivo Android confirma todos os 4 emojis coloridos igualmente na Tab Bar, restando apenas a cor do texto `12px` como diferencial da aba ativa.
- **Impacto na experiência:** Perda de coesão de marca e baixa clareza sobre qual aba está selecionada no momento.
- **Recomendação:** Criar módulo centralizado `theme/` (`colors.ts`, `typography.ts`, `spacing.ts`, `radii.ts`) e substituir emojis/glifos da Tab Bar e do Perfil por ícones vetoriais de `@expo/vector-icons` (`Feather` ou `MaterialCommunityIcons`) acompanhados de indicador visual de aba ativa (pílula suave ou barra superior).
- **Resultado esperado:** Identidade visual coesa de produto profissional e identificação instantânea da aba ativa.

---

#### [UX-018] Lacunas de compreensão e descoberta na aba Ranking (`TabelaRanking`, botão `?` e `CartaoSemana`)

- **Tela/componente:** `TelaEngajamento.tsx`, `TabelaRanking.tsx`, `CartaoSemana.tsx`, `GraficoEsforco.tsx`
- **Categoria:** Arquitetura da Informação / Reconhecimento em vez de Memorização
- **Severidade:** MÉDIA
- **Confiança:** CONFIRMADO
- **Localização no código:** `telas/TelaEngajamento.tsx:84-92, 150-154`; `telas/ranking/TabelaRanking.tsx:55-63`; `telas/ranking/CartaoSemana.tsx:23`; `telas/ranking/GraficoEsforco.tsx:45-81`
- **Descrição:** Embora o módulo `ranking/` seja o mais bem acabado do app, apresenta 4 lacunas de clareza: (1) as 4 colunas numéricas de `TabelaRanking` exibem apenas ícones sem legenda textual; (2) o botão de ajuda no topo mostra apenas `?` (apesar do estilo `botaoPremiosTexto` já existir em `TelaEngajamento.tsx:150`); (3) `CartaoSemana` desestrutura `semanasSeguidasCompletas` e `semanasParaEstrela` mas não os exibe, ocultando o progresso da sequência para ganhar estrela; (4) `GraficoEsforco` não explica visualmente o que significa `0` a `10` nem exibe valores dos pontos.
- **Evidência:** Inspeção direta dos 4 arquivos e payload real `GET /engajamento` (`semanasSeguidasCompletas: 0, semanasParaEstrela: 3`).
- **Impacto na experiência:** Idosos precisam memorizar o significado de 4 ícones parecidos (moedas, estrela, medalha, troféu) e não visualizam o quanto falta na sequência semanal para conquistar uma estrela.
- **Recomendação:** Exibir texto curto `"Prêmios"` ao lado do `?`; adicionar micro-rótulos abaixo dos 4 ícones do cabeçalho da tabela (`Pts`, `Estr.`, `Med.`, `Trof.`) ou legenda horizontal logo acima; mostrar linha discreta em `CartaoSemana` (`"Sequência para estrela: X de 3 semanas"`); e adicionar subtítulo explicativo `"0 = Muito fácil · 10 = Muito difícil"` em `GraficoEsforco`.
- **Resultado esperado:** Gamificação 100% compreensível no primeiro olhar, sem depender de memorização.

---

#### [UX-019] Banner de boas-vindas de 6 segundos insuficiente para idosos (WCAG 2.2 SC 2.2.1) e tela `"Treino de hoje concluído"` sem ação

- **Tela/componente:** `TelaInicio.tsx`, `FluxoTelas.tsx`
- **Categoria:** Acessibilidade / Controle do Usuário / Navegação
- **Severidade:** MÉDIA
- **Confiança:** CONFIRMADO
- **Localização no código:** `telas/TelaInicio.tsx:44-49, 62, 340`; `estrutura/FluxoTelas.tsx:181-197`
- **Descrição:** O `BannerBoasVindas` fecha automaticamente em `6.000 ms` (`BANNER_BOAS_VINDAS_DURACAO_MS`), mesmo para mensagens de semana completa com 30+ palavras (~178 caracteres), violando a diretriz WCAG 2.2 SC 2.2.1 (*Timing Adjustable*) para leitores idosos e sem botão explícito `×` indicando que pode ser dispensado. Na aba `Treino`, o cartão `"Treino de hoje concluído"` não oferece nenhum botão de continuidade (ex.: `"Ver meu progresso"` ou `"Voltar ao início"`).
- **Evidência:** `TelaInicio.tsx:45, 62, 340` e `FluxoTelas.tsx:183-195`.
- **Impacto na experiência:** O idoso começa a ler a mensagem de incentivo e ela desaparece antes do fim; e, ao tocar na aba `Treino` após já ter treinado, encontra uma tela estática sem sugestão de próximo passo.
- **Recomendação:** Aumentar o tempo do banner para pelo menos `10–12 segundos` (ou mantê-lo fixo de forma compacta com botão `×` explícito para fechar) e incluir um CTA secundário `"Ver meu progresso e ranking"` na tela `"Treino de hoje concluído"`.
- **Resultado esperado:** Leitura confortável sem pressa e navegação contínua sem telas sem saída.

---

#### [UX-020] Ausência de estado `pressed`, de atributos de teclado/autofill em formulários e de troca de senha autenticado

- **Tela/componente:** `TelaLogin.tsx`, `TelaRedefinirSenha.tsx`, `TelaEscolhaAvatar.tsx`, `TelaInicio.tsx`, `TelaInstrucao.tsx`, `TelaFeedback.tsx`, `TelaPerfil.tsx`, `AcoesTreino.tsx`, `ModalFinalizarTreino.tsx`
- **Categoria:** Microinterações / Formulários / Conveniência
- **Severidade:** MÉDIA
- **Confiança:** CONFIRMADO
- **Localização no código:** `TelaLogin.tsx:46-88`; `TelaRedefinirSenha.tsx:80-136`; `TelaEscolhaAvatar.tsx:82-108`; `TelaPerfil.tsx:199-219`
- **Descrição:** A grande maioria dos `Pressable` não aplica feedback visual ao toque (`({ pressed }) => [...]`). Os `TextInput` de autenticação não configuram `returnKeyType`, `onSubmitEditing`, `autoComplete` nem `textContentType`, e não alteram a cor da borda ao receber foco. Além disso, não há opção `"Alterar senha"` dentro da `TelaPerfil` (obrigando o usuário logado a fazer logout para usar `"Esqueceu sua senha?"`).
- **Evidência:** Ausência de `pressed`, `returnKeyType`, `onSubmitEditing` e `autoComplete` em todos os arquivos citados.
- **Impacto na experiência:** Sensação de interface pouco responsiva ao toque, maior risco de cliques duplos, preenchimento mais lento no teclado mobile e fluxo pouco intuitivo para trocar a senha.
- **Recomendação:** Criar componente `AppButton` com estado `pressed` consistente (opacidade/escala leve) e componente `AppInput` com borda de foco destacada, `returnKeyType`, `onSubmitEditing` e `autoComplete`; adicionar item `"Alterar senha"` na `TelaPerfil` abaixo de `"Alterar Avatar"`.
- **Resultado esperado:** Interações táteis claras, digitação ágil e gestão completa da conta pelo Perfil.

---

#### [UX-021] Enquadramento inconsistente do avatar entre telas e divergência do cabeçalho de marca em Auth

- **Tela/componente:** `TelaInicio.tsx`, `TelaPerfil.tsx`, `TelaInstrucao.tsx`, `TelaLogin.tsx`, `TelaRedefinirSenha.tsx`
- **Categoria:** Consistência Visual / Estética
- **Severidade:** BAIXA
- **Confiança:** CONFIRMADO
- **Localização no código:** `telas/TelaInicio.tsx:429`; `telas/TelaPerfil.tsx:125`; `telas/TelaInstrucao.tsx:140-142`; `telas/TelaLogin.tsx:37-39`; `telas/TelaRedefinirSenha.tsx:71-72`
- **Descrição:** Na `TelaInicio`, o avatar no canto superior direito usa `modo="corpo"` (`40×56dp`), encolhendo a figura de corpo inteiro em pose A-pose até o rosto ficar minúsculo (confirmado na captura Android), enquanto `TelaPerfil` usa `modo="rosto"` circular (`88×88dp`) e `TelaInstrucao` descarta a imagem do avatar usando um emoji (`🏋️`/`🧘‍♀️`). Em paralelo, `TelaLogin` exibe apenas `"Meraki"` no cabeçalho azul, enquanto `TelaRedefinirSenha` exibe `"Meraki"` + `"Poder cuidar a partir do conforto da sua casa"`.
- **Evidência:** Captura real da `TelaInicio` no Android e comparação direta entre `TelaInicio.tsx:429`, `TelaPerfil.tsx:125`, `TelaInstrucao.tsx:141`, `TelaLogin.tsx:38` e `TelaRedefinirSenha.tsx:72`.
- **Impacto na experiência:** Quebra de continuidade afetiva com o avatar personalizado pelo participante e sensação visual de telas feitas por equipes diferentes.
- **Recomendação:** Usar `AvatarImagem` em `modo="rosto"` (circular, ex.: `48×48dp`) na `TelaInicio` e na `TelaInstrucao` (substituindo o emoji), e exibir o mesmo cabeçalho institucional `"Meraki"` + subtítulo em `TelaLogin` e `TelaRedefinirSenha`.
- **Resultado esperado:** Coesão visual entre telas e vínculo afetivo consistente com o avatar escolhido pelo idoso.

---

### 12.12. Recomendações de redesign e melhorias

As propostas abaixo são **incrementais e proporcionais aos problemas encontrados**, preservando a identidade acolhedora do Meraki e aproveitando o padrão já acertado em `telas/ranking/` sem exigir reconstrução completa do design:

1. **Shell nativa em tela cheia + Tab Bar vetorial acessível**
   - *Problemas motivadores:* `UX-001`, `UX-013`, `UX-017`
   - *Elemento:* `FluxoTelas.tsx` (`phoneShell`, `tabBar`)
   - *Aparência e comportamento sugeridos:* Remover `height: 720`, `maxWidth: 390` e `borderRadius: 22` no mobile (`flex: 1` ocupando 100% da tela com `SafeAreaProvider` e insets); substituir emojis da Tab Bar por ícones `Feather`/`MaterialCommunityIcons` (`home`, `activity`/`dumbbell`, `award`, `user`) em `24dp` com pílula suave `#eef2ff` na aba ativa, texto `14px` com contraste ≥ 4,5:1 e `accessibilityRole="tab"` + `accessibilityState={{ selected }}`.
   - *Justificativa:* Elimina 25% de espaço desperdiçado em Android real, evita cortes em telas compactas e corrige o TalkBack e o destaque de aba ativa.
   - *Benefício esperado:* Ganho imediato de área útil de leitura, compatibilidade com Android 15+ e navegação inequívoca.

2. **Unificação da `TelaInstrucao` em cartão único pré-treino**
   - *Problemas motivadores:* `UX-016`, `UX-008`, `UX-014`, `UX-021`, `BUG-003`, `UX-005`
   - *Elemento:* `TelaInstrucao.tsx`
   - *Aparência e comportamento sugeridos:* Exibir em uma única tela rolável: cabeçalho com seta `←` funcional (retornando a `Início`), título limpo sem duplicação, `AvatarImagem` real (`modo="rosto"`), instrução curta de 1 frase, lista de materiais necessários e botão sólido verde acessível (`#137a3a`, contraste `5,3:1`) `"Iniciar treino"` (sem swipe horizontal para disparar e sem `statusPill`).
   - *Justificativa:* Remove uma etapa sem conteúdo útil e elimina gestos acidentais e contraste insuficiente (`2,31:1`).
   - *Benefício esperado:* Início de treino mais rápido (2 toques), claro e legível para idosos.

3. **Refinamento da `TelaTreinoExecucao`, `TelaDescanso` e `AcoesTreino`**
   - *Problemas motivadores:* `UX-003`, `UX-009`, `UX-010`, `UX-011`
   - *Elemento:* `TelaTreinoExecucao.tsx`, `TimerExecucao.tsx`, `TelaDescanso.tsx`, `AnelProgresso.tsx`, `StatsRow.tsx`, `AcoesTreino.tsx`, `ModalFinalizarTreino.tsx`
   - *Aparência e comportamento sugeridos:* Converter container para `ScrollView`; adicionar contagem numérica grande (`Restam 15s`) em `TimerExecucao`; mostrar `"Prepare-se!"` na contagem inicial de 3s e loading durante `POST /sessoes`; incluir trilha de fundo em `AnelProgresso` e badge `"Treino pausado"` quando pausado; integrar `InstrucoesExercicio`; corrigir `"Descanso: 0s"` para `"Intervalo: 10s"`; destacar `"Pausar / Retomar Treino"` como botão principal e rebaixar `"Finalizar Treino"` para botão secundário outline com espaçamento `16dp`; suavizar o copy do modal de interrupção.
   - *Justificativa:* O momento do exercício exige máxima clareza visual à distância e proteção contra toques acidentais.
   - *Benefício esperado:* Maior segurança física, previsibilidade do ritmo e redução de abandonos/encerramentos acidentais.

4. **Fluxo seguro de encerramento + Escala OMNI assistida + Celebração pós-treino**
   - *Problemas motivadores:* `UX-006`, `UX-012`
   - *Elemento:* `FluxoTelas.tsx` (`handleTreinoFinish`, `handleFeedbackSubmit`) e `TelaFeedback.tsx`
   - *Aparência e comportamento sugeridos:* Pular `TelaFeedback` quando a sessão encerrar com `< 50%` (voltando direto para `Início`); na `TelaFeedback`, envolver em `ScrollView`, exibir instrução `"Toque em um número ou deslize"`, aumentar altura mínima da escala/linhas ou adicionar controles `−` / `+` com card exibindo a nota escolhida em destaque, incluir rótulo na nota `4`, oferecer botão secundário de saída em erro e, após o envio bem-sucedido, apresentar um cartão celebratório com os pontos/medalhas ganhos antes de ir para `Ranking`.
   - *Justificativa:* Elimina o beco sem saída crítico e torna a escala OMNI mais acessível para quem tem tremor motor ou baixa visão.
   - *Benefício esperado:* Zero travamentos e aumento do engajamento emocional com a gamificação.

5. **Calendário autoexplicativo na `TelaInicio` + Clareza de colunas no Ranking**
   - *Problemas motivadores:* `UX-004`, `UX-015`, `UX-018`, `UX-019`
   - *Elemento:* `TelaInicio.tsx` (calendário e banner), `TelaEngajamento.tsx`, `TabelaRanking.tsx`, `CartaoSemana.tsx`, `GraficoEsforco.tsx`
   - *Aparência e comportamento sugeridos:* Ampliar áreas de toque do calendário para `44×44dp`, distinguir `"Hoje"` com anel azul sem ocultar o verde de treino concluído, adicionar legenda de 1 linha abaixo da grade, tornar `Seu Progresso` clicável levando ao `Ranking`, ampliar/dar botão `×` ao banner de boas-vindas; no Ranking, exibir rótulo `"Prêmios"` no botão `?`, micro-rótulos nas 4 colunas da tabela, progresso `"X de 3 semanas para estrela"` em `CartaoSemana` e legenda `0–10` no gráfico.
   - *Justificativa:* Aplica o princípio de reconhecimento em vez de memorização e remove ambiguidades visuais.
   - *Benefício esperado:* Leitura instantânea do histórico e da gamificação sem esforço cognitivo extra.

6. **Alinhamento completo dos formulários de autenticação e perfil**
   - *Problemas motivadores:* `UX-002`, `UX-007`, `UX-008`, `UX-020`, `UX-021`
   - *Elemento:* `TelaLogin.tsx`, `TelaRedefinirSenha.tsx`, `TelaEscolhaAvatar.tsx`, `TelaPerfil.tsx`
   - *Aparência e comportamento sugeridos:* Adicionar `Data de nascimento` em `TelaRedefinirSenha` + mensagem de sucesso pós-alteração; envolver os 3 formulários em `KeyboardAvoidingView` + `ScrollView`; padronizar `AppInput` (foco, `returnKeyType`, `autoComplete`) e `AppButton` (contraste AA e estado `pressed`); unificar cabeçalho `"Meraki"` + subtítulo; manter o campo `"Nome do avatar"` sempre visível (ou com dica clara) em `TelaEscolhaAvatar`; e adicionar `"Alterar senha"` e confirmação de logout na `TelaPerfil`.
   - *Justificativa:* Desbloqueia a recuperação de senha, evita sobreposição de teclado e traz previsibilidade de aplicativo nativo maduro.
   - *Benefício esperado:* Redução drástica de atritos na entrada e na gestão de conta.

---

### 12.13. Conclusão da auditoria de UX/UI

#### Principais pontos fortes
- **Propósito claro e comunicação acolhedora:** a proposta de valor é transparente e as mensagens motivacionais criam vínculo empático adequado ao programa TecnoAging.
- **Referência interna de qualidade em `telas/ranking/`:** o módulo de engajamento comprova que a equipe domina boas práticas para terceira idade (fontes `15–18px`, ótimo contraste `#5a6273`, botões ≥48dp, `ModalPremios` didático, `BackHandler` e ótima acessibilidade).
- **Cuidados de contexto domiciliar:** `useKeepAwake`, bipes sonoros de contagem regressiva, anonimização via nome do avatar no ranking e entradas grandes (`54–58dp`) na autenticação.

#### Principais limitações e riscos de experiência
- **Dois becos sem saída críticos confirmados ao vivo:** aprisionamento na `TelaFeedback` ao interromper treino com `< 50%` (`UX-006`) e fluxo `"Esqueceu sua senha?"` 100% quebrado por falta do campo `Data de nascimento` (`UX-007`).
- **Barreira visual e motora incompatível com público 60+:** 14 falhas de contraste WCAG 2.2 AA (`1,24:1` a `4,42:1`), textos `11–12px`, células `28×28dp` no calendário, TalkBack lendo emojis e ocultando o texto do banner, além da moldura fixa `390×720` confirmada em Android real.
- **Lacunas no núcleo do exercício físico:** ausência de segundos restantes na execução, ausência de instruções textuais (`InstrucoesExercicio` desligado), ausência de indicador visual de pausa e botão destrutivo vermelho proeminente colado ao botão de pausa.

#### Oportunidades de maior alavancagem
A boa notícia é que **não é necessário redesenhar o Meraki do zero**. Promover o padrão de qualidade já alcançado em `telas/ranking/` para o restante do aplicativo — eliminando os dois becos sem saída (`UX-006`/`UX-007`), removendo a moldura `390×720` (`UX-001`), corrigindo contraste e TalkBack (`UX-008`/`UX-013`), refinando a tela de execução de treino (`UX-009` a `UX-011`) e celebrando o progresso pós-treino (`UX-012`) — elevará rapidamente a experiência do patamar atual (**4,4 / 10,0 — Insatisfatório**) para um produto inclusivo, confiável e prazeroso para pessoas idosas se exercitarem em casa.
