<div align="center">

```
██████╗  █████╗ ██████╗ ██╗  ██╗██╗███╗   ██╗ ██████╗
██╔══██╗██╔══██╗██╔══██╗██║ ██╔╝██║████╗  ██║██╔════╝
██████╔╝███████║██████╔╝█████╔╝ ██║██╔██╗ ██║██║  ███╗
██╔═══╝ ██╔══██║██╔══██╗██╔═██╗ ██║██║╚██╗██║██║   ██║
██║     ██║  ██║██║  ██║██║  ██╗██║██║ ╚████║╚██████╔╝
╚═╝     ╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═╝╚═╝╚═╝  ╚═══╝ ╚═════╝
```

### Sistema Inteligente de Gestão de Estacionamento

![React Native](https://img.shields.io/badge/React_Native-0.81.5-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Expo](https://img.shields.io/badge/Expo_SDK-54-000020?style=for-the-badge&logo=expo&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![ML Kit](https://img.shields.io/badge/Google_ML_Kit-OCR-4285F4?style=for-the-badge&logo=google&logoColor=white)
![PIX](https://img.shields.io/badge/PIX-QR_Code-32BCAD?style=for-the-badge&logo=data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI+PHBhdGggZmlsbD0id2hpdGUiIGQ9Ik0xMiAyQzYuNDggMiAyIDYuNDggMiAxMnM0LjQ4IDEwIDEwIDEwIDEwLTQuNDggMTAtMTBTMTcuNTIgMiAxMiAyeiIvPjwvc3ZnPg==&logoColor=white)

</div>

---

## O problema que resolvemos

Você ainda usa **papel e caneta** para controlar entrada e saída de veículos? Planilha do Excel que trava? Sistema de R$ 300/mês que faz mais do que você precisa?

O **Parking** foi construído para o operador de estacionamento que precisa de **agilidade real** no dia a dia — sem complicação, sem mensalidade, sem internet obrigatória. Aponte a câmera para a placa, o app lê sozinho, registra a entrada e no momento da saída gera o ticket com valor calculado automaticamente e QR Code PIX pronto para pagamento. Em menos de 5 segundos.

---

## O que o app faz

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│   📷  Aponta câmera          🤖  IA lê a placa ao vivo          │
│       para o veículo   ───►      sem apertar nada               │
│                                                                 │
│   🎯  Confirma em 1 toque    📋  Ticket gerado                  │
│       se necessário    ───►      com tempo + valor              │
│                                                                 │
│   PIX Gera QR Code PIX       📤  Compartilha PDF                │
│       com valor exato  ───►      ou imprime                     │
│                                                                 │
│   ⚙   Tabela de preços       📊  Histórico completo             │
│       por faixas       ───►      de entradas/saídas             │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Funcionalidades

- **OCR automático ao vivo** — frames capturados a cada 1,5s. Quando uma placa é identificada, o app vibra e avança automaticamente. Nenhum botão necessário.
- **Suporte a carros e motos** — placas no formato antigo `ABC-1234` e Mercosul `ABC1D23`, com correção inteligente de ruído OCR (`0/O`, `1/I`, `8/B`, `6/G`) por posição do caractere, busca linha a linha e janela deslizante de tokens.
- **QR Code PIX nativo** — gera o payload EMV/BCB diretamente no dispositivo com o valor exato do ticket. O cliente escaneia com qualquer app bancário. Sem API, sem mensalidade, sem internet.
- **Tabela de preços por faixas progressivas** — configure quantas faixas quiser com limites de tempo, valor por fração (15 min / 30 min / hora), diária máxima e tempo mínimo cobrado. Simulação de preços em tempo real.
- **Ticket profissional** — detalhamento completo por faixa de cobrança, exportação em PDF, compartilhamento via WhatsApp/e-mail e impressão direta.
- **100% offline** — tudo salvo localmente no dispositivo com AsyncStorage. Nenhum dado sai do celular. Sem servidor, sem mensalidade.
- **Histórico completo** — todas as entradas e saídas disponíveis para consulta.

---

## Interface

<div align="center">

| Início | Veículos Ativos | Câmera (ao vivo) |
|:---:|:---:|:---:|
| <img src="assets/screenshots/01-home-empty.png" width="200"/> | <img src="assets/screenshots/02-home-active.png" width="200"/> | <img src="assets/screenshots/03-camera.png" width="200"/> |

| Confirmar Placa | Ticket em Andamento | Ticket + Valor Final |
|:---:|:---:|:---:|
| <img src="assets/screenshots/04-confirm-plate.png" width="200"/> | <img src="assets/screenshots/05-ticket-active.png" width="200"/> | <img src="assets/screenshots/06-ticket-done.png" width="200"/> |

</div>

---

## Stack tecnológico

```
┌──────────────────────────────────────────────────────────────┐
│  CAMADA DE INTERFACE                                         │
│  React Native 0.81 + Expo SDK 54 + TypeScript 5.9            │
├──────────────────────────────────────────────────────────────┤
│  VISÃO COMPUTACIONAL                                         │
│  expo-camera 17  ──►  @react-native-ml-kit/text-recognition  │
│  Captura a cada 1.5s   Google ML Kit OCR (100% on-device)    │
├──────────────────────────────────────────────────────────────┤
│  PAGAMENTO PIX                                               │
│  Payload EMV/BCB gerado localmente  ──►  react-native-qrcode-svg │
│  Padrão oficial Banco Central            Renderização do QR  │
├──────────────────────────────────────────────────────────────┤
│  NAVEGAÇÃO                                                   │
│  @react-navigation/stack 7  +  react-native-screens          │
├──────────────────────────────────────────────────────────────┤
│  PERSISTÊNCIA LOCAL                                          │
│  @react-native-async-storage/async-storage 2.2               │
│  Entradas · Histórico · Tabela de preços · Config PIX        │
├──────────────────────────────────────────────────────────────┤
│  EXPORTAÇÃO                                                  │
│  expo-print  ──►  PDF gerado localmente                      │
│  expo-sharing ──►  Compartilhamento nativo                   │
└──────────────────────────────────────────────────────────────┘
```

| Tecnologia | Versão | Função |
|---|---|---|
| React Native | 0.81.5 | Framework mobile cross-platform |
| Expo SDK | 54 | Build, câmera, print, sharing |
| TypeScript | 5.9 | Tipagem estática |
| Google ML Kit | 2.0 | OCR on-device para leitura de placas |
| expo-camera | 17.0 | Captura de frames em tempo real |
| react-native-qrcode-svg | — | Renderização do QR Code PIX |
| react-native-svg | — | Engine de renderização vetorial |
| AsyncStorage | 2.2 | Persistência local sem backend |
| React Navigation | 7 | Navegação entre telas |
| expo-print | 15.0 | Geração de PDF do ticket |
| expo-sharing | 14.0 | Compartilhamento nativo (WhatsApp, e-mail…) |

---

## Como rodar

### Pré-requisitos

```
Node.js       >= 18
npm           >= 9
Xcode         >= 15  (para iOS)
Android Studio        (para Android)
```

> **Importante:** O app usa `@react-native-ml-kit/text-recognition` que roda o modelo de OCR diretamente no dispositivo. Por isso **não funciona no Expo Go** — é necessário um development build.

---

### Passo a passo

**1. Clone o repositório**

```bash
git clone <url-do-repositorio>
cd parking-app
```

**2. Instale as dependências**

```bash
npm install
```

**3. Configure as variáveis de ambiente Android (se ainda não fez)**

Adicione ao seu `~/.zshrc` ou `~/.bashrc`:

```bash
export ANDROID_HOME=$HOME/Library/Android/sdk
export PATH=$PATH:$ANDROID_HOME/emulator
export PATH=$PATH:$ANDROID_HOME/platform-tools
```

```bash
source ~/.zshrc
```

**4. Rode no dispositivo ou emulador**

```bash
# iOS — abre no simulador ou dispositivo conectado
npx expo run:ios

# Android — abre no emulador ou dispositivo conectado via USB
npx expo run:android
```

> Na primeira execução o build demora alguns minutos (compilação nativa). Nas seguintes é instantâneo.

---

### Testando no dispositivo físico

```
Android:
  1. Configurações → Sobre o telefone → toque 7x em "Número da versão"
  2. Configurações → Opções do desenvolvedor → Depuração USB ✓
  3. Conecte o cabo USB e execute: npx expo run:android

iOS:
  1. Conecte o cabo USB
  2. Selecione o dispositivo no Xcode e execute: npx expo run:ios
```

---

## Configurando a tabela de preços

Acesse **⚙ → Configurações → TABELA DE PREÇOS** na tela inicial.

O sistema usa **faixas progressivas**, o modelo padrão em estacionamentos brasileiros:

```
Exemplo de configuração:

  Faixa 1 │ 1ª hora          │ R$ 8,00 / hora
  Faixa 2 │ De 1h até 3h     │ R$ 5,00 / hora
  Faixa 3 │ Acima de 3h      │ R$ 3,00 / 30 min
           │ Diária máxima    │ R$ 40,00
           │ Tempo mínimo     │ 15 min
```

Você pode adicionar ou remover faixas, alterar frações (15 min / 30 min / 1 hora) e definir um teto de diária. A simulação de preços atualiza em tempo real.

---

## Configurando o PIX

Acesse **⚙ → Configurações → PAGAMENTO PIX** na tela inicial.

```
1. Habilite o toggle "QR Code PIX"
2. Selecione o tipo de chave:
      CPF · CNPJ · Telefone · E-mail · Chave Aleatória
3. Informe a chave PIX
4. Informe o nome do recebedor (ex: "Estacionamento Centro")
5. Informe a cidade (ex: "Sao Paulo")
6. Salve — pronto.
```

A partir daí, ao registrar a saída de qualquer veículo, o botão **"Gerar QR Code para pagamento"** ficará disponível no ticket com o valor exato já embutido no QR.

---

## Estrutura do projeto

```
parking-app/
│
├── App.tsx                          # Entry point + navegação
│
└── src/
    ├── types/
    │   └── index.ts                 # ParkingEntry, PricingConfig, PricingBand, PixConfig, RouteParams
    │
    ├── services/
    │   ├── storage.ts               # CRUD AsyncStorage (entradas, histórico)
    │   ├── pricing.ts               # Cálculo de preço por faixas + persistência da tabela
    │   └── pixConfig.ts             # Persistência da configuração PIX
    │
    ├── utils/
    │   ├── plate.ts                 # Extração OCR, normalização de ruído, validação
    │   ├── time.ts                  # Formatação de datas e cálculo de duração
    │   └── pix.ts                   # Gerador de payload EMV/BCB + CRC-16
    │
    └── screens/
        ├── HomeScreen.tsx           # Lista ativos + histórico + acesso às configurações
        ├── CameraScreen.tsx         # Câmera com detecção automática ao vivo (1.5s)
        ├── TicketScreen.tsx         # Ticket com detalhamento de faixas + PDF + QR PIX
        └── PricingScreen.tsx        # Editor de tabela de preços + configuração PIX
```

---

## Como o OCR funciona

```
Camera aberta
      │
      ▼  (a cada 1,5 segundos)
Captura de frame  ──►  Google ML Kit (on-device)
                             │  extrai blocos de texto
                             ▼
                  Normalização de ruído OCR
                     0→O, 1→I, 8→B, 6→G
                     (aplicado por posição)
                             │
                             ▼
                  Busca por padrão de placa
                     1. Texto completo
                     2. Linha a linha
                     3. Janela deslizante de tokens
                             │
                    Placa válida?
                   ├── SIM ──►  Vibração → tela de confirmação
                   └── NÃO ──►  Continua capturando frames
```

Suporte nativo a:
- `ABC-1234` — formato antigo (carros e motos)
- `ABC1D23` — formato Mercosul (carros e motos)

---

## Como o PIX funciona

```
Ticket finalizado
      │
      ▼
calcPrice(totalMinutes, pricingConfig)
      │  retorna: { total, breakdown }
      ▼
generatePixPayload(pixConfig, total, txid)
      │
      │  Monta o payload EMV seguindo spec BCB:
      │   [00] Payload Format Indicator
      │   [26] Merchant Account Info (GUI + chave PIX)
      │   [52] Merchant Category Code
      │   [53] Currency (986 = BRL)
      │   [54] Transaction Amount (valor exato)
      │   [58] Country Code (BR)
      │   [59] Merchant Name
      │   [60] Merchant City
      │   [62] Additional Data (txid)
      │   [63] CRC-16/CCITT-FALSE
      ▼
QRCode SVG renderizado na tela
      │
      ▼
Cliente escaneia com qualquer app bancário ──► Pagamento PIX
```

> Todo o processo ocorre **localmente no dispositivo**. Nenhuma API externa é chamada. Nenhum dado é enviado a terceiros.

---

## Como o cálculo de preço funciona

```
Tempo total: 2h 20min = 140 min
Tabela configurada:
  Faixa 1: até 60 min  → R$ 8,00 / hora
  Faixa 2: 60–180 min  → R$ 5,00 / hora
  Faixa 3: acima 180   → R$ 3,00 / 30min
  Diária máxima        → R$ 40,00

Cálculo progressivo:
  60 min na Faixa 1 → ceil(60/60) = 1 fração × R$ 8,00  =  R$  8,00
  80 min na Faixa 2 → ceil(80/60) = 2 frações × R$ 5,00 =  R$ 10,00
                                                            ─────────
                                               TOTAL  →    R$ 18,00

  (teto não atingido: R$ 18,00 < R$ 40,00)
```

O ticket exibe o detalhamento linha a linha por faixa, e quando a diária máxima é aplicada, um badge laranja indica o corte.

---

<div align="center">

Construído com React Native + Expo · OCR powered by Google ML Kit · PIX via spec BCB/EMV

</div>
