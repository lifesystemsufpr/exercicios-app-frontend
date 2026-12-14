# Meraki — aplicativo do participante

Aplicativo do participante no Meraki, plataforma de acompanhamento remoto de exercícios físicos para a terceira idade. O participante entra com CPF e senha, escolhe um avatar, faz o treino guiado e acompanha calendário, ranking e perfil.

**Plataformas:** Android em fase de teste na Google Play. Não há build nem validação registrada para iOS, embora o código não tenha restrição a essa plataforma.

**Stack:** Expo SDK 54, React Native 0.81, React 19 e TypeScript. O mesmo código abre no Expo Go e no navegador.

Repositórios relacionados: [API](https://github.com/lifesystemsufpr/exercicios-app-backend) e [área web](https://github.com/lifesystemsufpr/pesquisador-web-frontend).

## Como subir

O aplicativo sempre roda pelo Expo. O que muda é a API que ele chama, definida por `EXPO_PUBLIC_API_URL`.

| API usada | Configuração |
| --- | --- |
| Publicada | `.env` com `EXPO_PUBLIC_API_URL=https://meraki.lifesystems.dev/api`. Domínios de cada ambiente no [guia de implantação](https://github.com/lifesystemsufpr/lifesystems-infra/blob/main/docs/exercicios-pesquisador.md). |
| Local | Suba a [API](https://github.com/lifesystemsufpr/exercicios-app-backend) e crie `.env` com `EXPO_PUBLIC_API_URL=http://localhost:3000`. |

A variável deve terminar em `/api`. O endereço da API publicada é `https://meraki.lifesystems.dev/api`: na raiz do domínio responde o site da área web, não a API.

No celular físico, `localhost` aponta para o próprio aparelho. Use o IP da máquina na mesma rede (por exemplo `http://192.168.0.10:3000`) e defina o mesmo endereço em `PUBLIC_BASE_URL` da API, para os vídeos abrirem.

```bash
npm ci
npm start
```

Requisitos: Node.js 24, npm e o Expo Go (aparelho) ou um navegador.

| Script | Função |
| --- | --- |
| `npm start` | Abre o Metro (`expo start --offline`) |
| `npm run android` / `npm run ios` | Abre no emulador |
| `npm run web` | Abre no navegador, em `http://localhost:8081` |

Os scripts usam `--offline`: o aparelho precisa alcançar o Metro pela rede local. A versão web só funciona com origens liberadas no CORS da API (`localhost:8081` já está).

## Contas de demonstração

Criadas pelo seed da API: participantes com senha `teste123` e CPFs impressos no fim da execução. O seed apaga o banco, e o procedimento está no README da API.

## Funcionalidades

Fluxo: login → escolha de avatar (primeiro acesso) → abas Início, Treino, Ranking e Perfil.

- **Início:** calendário das sessões válidas, bloqueio do treino do dia e da meta semanal, pergunta de refazer um treino interrompido com 50% ou mais.
- **Treino:** instruções, execução com cronômetro e pausa, vídeo conforme o avatar e envio de cada série.
- **Feedback:** nota OMNI de 0 a 10 após uma sessão válida, seguida dos prêmios.
- **Ranking:** posição na fase, semana atual, regras de premiação e últimas notas de esforço.
- **Perfil:** dados, troca de avatar e saída da conta.

### Lembretes

Depois do login o app pede permissão de notificação. Se aceita, registra o token Expo em `PATCH /participantes/:id/push-token`. Se recusada, o app segue sem lembretes. A saída da conta remove o token (`expoPushToken: null`). Horários e condições de envio ficam no servidor.

O registro só acontece em aparelho físico e exige `extra.eas.projectId` no `app.json` (`eas init`). Sem ele, o app funciona normalmente, sem lembretes. No Expo Go, push remoto não funciona desde o SDK 53: é preciso um development build. Simuladores nunca recebem push remoto.

## Chamadas à API

Cliente em `services/treinoService.ts`, com JSON e timeout de 10 segundos.

| Uso | Chamada |
| --- | --- |
| Entrar | `POST /login` (devolve `token`; as demais rotas enviam `Authorization: Bearer`) |
| Pedir código | `POST /senha/solicitar-codigo` |
| Redefinir senha | `PATCH /senha` (código + senha + confirmação) |
| Sair | `POST /auth/logout` (depois de limpar o push-token) |
| Salvar avatar | `PATCH /participantes/:id/avatar` |
| Perfil | `GET /participantes/:id/perfil` |
| Início | `GET /participantes/:id/inicio` |
| Treino ativo | `GET /treinos/participante/:id/ativo` |
| Execução | `GET /treinos/:id/execucao` |
| Iniciar sessão | `POST /sessoes` |
| Gravar série | `PATCH /sessoes/:id/progresso` |
| Encerrar sessão | `PATCH /sessoes/:id/finalizar` |
| Refazer treino | `PATCH /sessoes/:id/pergunta-refazer` |
| Nota de esforço | `POST /avaliacoes` |
| Ranking | `GET /engajamento` |
| Token de push | `PATCH /participantes/:id/push-token` |
