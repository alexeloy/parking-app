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

</div>

---

## O problema que resolvemos

Você ainda usa **papel e caneta** para controlar entrada e saída de veículos? Planilha do Excel que trava? Sistema de R$ 300/mês que faz mais do que você precisa?

O **Parking** foi construído para o operador de estacionamento que precisa de **agilidade real** no dia a dia — sem complicação, sem mensalidade, sem internet obrigatória. Aponte a câmera para a placa, o app lê sozinho, registra a entrada e no momento da saída gera o ticket com o valor calculado automaticamente. Em menos de 5 segundos.

---

## O que o app faz

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│   📷  Aponta câmera          🤖  IA lê a placa                  │
│       para o veículo   ───►      automaticamente                │
│                                                                 │
│   🎯  Confirma em 1 toque    📋  Ticket gerado                  │
│       se necessário    ───►      com tempo + valor              │
│                                                                 │
│   📤  Compartilha PDF        💰  Precificação                   │
│       ou imprime       ───►      configurável por faixas        │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Funcionalidades principais

- **OCR automático ao vivo** — a câmera escaneia frames continuamente. Assim que identifica uma placa, vibra e registra. Sem precisar apertar nada.
- **Suporte completo a placas brasileiras** — formato antigo `ABC-1234` e Mercosul `ABC1D23`, para carros e motos, com correção de ruído de OCR (confusão `0/O`, `1/I`, `8/B`).
- **Tabela de preços por faixas progressivas** — configure quantas faixas quiser: 1ª hora, hora adicional, acima de 3h, com diária máxima e tempo mínimo cobrado.
- **Ticket profissional** — detalhamento completo por faixa de cobrança, exportação em PDF, compartilhamento via WhatsApp/e-mail e impressão direta.
- **100% offline** — tudo salvo localmente no dispositivo. Nenhum dado sai do seu celular. Sem mensalidade, sem servidor, sem internet obrigatória.
- **Histórico completo** — todas as entradas e saídas, disponível para consulta a qualquer momento.

---

## Interface

<div align="center">

| Início | Veículos Ativos | Câmera |
|:---:|:---:|:---:|
| <img src="assets/screenshots/01-home-empty.png" width="200"/> | <img src="assets/screenshots/02-home-active.png" width="200"/> | <img src="assets/screenshots/03-camera.png" width="200"/> |

| Confirmar Placa | Ticket em Andamento | Ticket Finalizado |
|:---:|:---:|:---:|
| <img src="assets/screenshots/04-confirm-plate.png" width="200"/> | <img src="assets/screenshots/05-ticket-active.png" width="200"/> | <img src="assets/screenshots/06-ticket-done.png" width="200"/> |

</div>

---

## Stack tecnológico

```
┌──────────────────────────────────────────────────────────┐
│  CAMADA DE INTERFACE                                     │
│  React Native 0.81 + Expo SDK 54 + TypeScript 5.9        │
├──────────────────────────────────────────────────────────┤
│  VISÃO COMPUTACIONAL                                     │
│  expo-camera 17  ──►  @react-native-ml-kit/text-recognition │
│  Captura de frames     Google ML Kit OCR (on-device)     │
├──────────────────────────────────────────────────────────┤
│  NAVEGAÇÃO                                               │
│  @react-navigation/stack 7  +  react-native-screens      │
├──────────────────────────────────────────────────────────┤
│  PERSISTÊNCIA LOCAL                                      │
│  @react-native-async-storage/async-storage 2.2           │
├──────────────────────────────────────────────────────────┤
│  EXPORTAÇÃO                                              │
│  expo-print  ──►  PDF gerado localmente                  │
│  expo-sharing ──►  Compartilhamento nativo               │
└──────────────────────────────────────────────────────────┘
```

| Tecnologia | Versão | Função |
|---|---|---|
| React Native | 0.81.5 | Framework mobile cross-platform |
| Expo SDK | 54 | Build, câmera, print, sharing |
| TypeScript | 5.9 | Tipagem estática |
| Google ML Kit | 2.0 | OCR on-device para leitura de placas |
| expo-camera | 17.0 | Captura de frames em tempo real |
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
1. Ative a depuração USB no Android:
   Configurações → Sobre o telefone → toque 7x em "Número da versão"
   Depois: Configurações → Opções do desenvolvedor → Depuração USB ✓

2. Conecte o cabo USB e execute:
   npx expo run:android

3. No iOS, conecte o cabo e selecione o dispositivo no Xcode.
```

---

## Configurando a tabela de preços

Acesse **⚙ → Tabela de Preços** diretamente na tela inicial.

O sistema usa **faixas progressivas**, o modelo mais comum em estacionamentos brasileiros:

```
Exemplo de configuração:

  Faixa 1 │ 1ª hora          │ R$ 8,00 / hora
  Faixa 2 │ De 1h até 3h     │ R$ 5,00 / hora
  Faixa 3 │ Acima de 3h      │ R$ 3,00 / 30 min
           │ Diária máxima    │ R$ 40,00
           │ Tempo mínimo     │ 15 min
```

Você pode adicionar quantas faixas quiser, alterar frações de cobrança (15 min / 30 min / 1 hora) e definir um teto de diária. A simulação de preços atualiza em tempo real enquanto você edita.

---

## Estrutura do projeto

```
parking-app/
│
├── App.tsx                          # Entry point + navegação
│
└── src/
    ├── types/
    │   └── index.ts                 # ParkingEntry, PricingConfig, PricingBand, RouteParams
    │
    ├── services/
    │   ├── storage.ts               # CRUD AsyncStorage (entradas, histórico)
    │   └── pricing.ts               # Cálculo de preço por faixas + persistência da tabela
    │
    ├── utils/
    │   ├── plate.ts                 # Extração OCR, normalização de ruído, validação
    │   └── time.ts                  # Formatação de datas e cálculo de duração
    │
    └── screens/
        ├── HomeScreen.tsx           # Lista ativos + histórico + acesso às configurações
        ├── CameraScreen.tsx         # Câmera com detecção automática ao vivo (1.5s)
        ├── TicketScreen.tsx         # Ticket com detalhamento de faixas + PDF
        └── PricingScreen.tsx        # Editor de tabela de preços com simulação
```

---

## Como o OCR funciona

```
Frame capturado (1,5s)
        │
        ▼
Google ML Kit (on-device)
        │  extrai todos os blocos de texto
        ▼
Normalização de ruído
        │  0→O, 1→I, 8→B (por posição)
        ▼
Busca por padrão de placa
        │  regex em texto completo
        │  regex linha a linha
        │  janela deslizante de tokens
        ▼
Placa válida encontrada?
   ├── SIM → vibração + tela de confirmação
   └── NÃO → continua escaneando
```

---

## Como o cálculo de preço funciona

```
Tempo total: 2h 20min = 140 min
Tabela configurada:
  Faixa 1: até 60 min → R$ 8,00/hora
  Faixa 2: 60–180 min → R$ 5,00/hora
  Faixa 3: acima de 180 min → R$ 3,00/30min

Cálculo:
  60 min na Faixa 1 → 1 fração × R$ 8,00 = R$ 8,00
  80 min na Faixa 2 → 2 frações × R$ 5,00 = R$ 10,00 (ceil(80/60) = 2)
                                              ─────────
                                    TOTAL → R$ 18,00
```

---

<div align="center">

Construído com React Native + Expo · OCR powered by Google ML Kit

</div>
