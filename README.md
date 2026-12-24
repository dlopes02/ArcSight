# ArcSight PRO — FPS Sensitivity Converter & 3D Aim Arena

**ArcSight** é uma aplicação web full-stack criada para jogadores competitivos de FPS. Converte sensibilidades entre 13 jogos mantendo a distância física exata no mousepad (`cm/360°`), inclui ferramentas de calibração e telemetria, e integra uma **Arena 3D FPS em tempo real no navegador** (`Three.js` + `Pointer Lock API`) para testar a nova sensibilidade imediatamente.

---

## Principais Funcionalidades

- **Conversor de Sensibilidade Multi-Jogos (13 títulos):**
  Valorant, Counter-Strike 2, Apex Legends, Overwatch 2, Fortnite, Call of Duty / Warzone, Rainbow Six Siege, Aimlabs, KovaaK's, Marvel Rivals, The Finals, PUBG: Battlegrounds e Quake Champions / Live — calculados com os fatores reais de *yaw* de cada engine.
- **Métricas Competitivas, ADS & Pro Presets:**
  - `cm/360°`, `in/360°`, `eDPI` (origem e destino), `graus/count` e classificação de perfil (*Low / Medium / High / Ultra-High*).
  - **Conversor ADS / Scope** (MDV 0% e MDV 133%) com presets de miras e notas de *aspect ratio* (`16:9`, `16:10`, `4:3 stretched`).
  - **Pro Player Presets** aplicáveis com 1 clique (CS2, Valorant, Apex Legends, R6 Siege e COD/Warzone).
- **Arena 3D FPS no Navegador (WebGL):**
  - Câmara em primeira pessoa com `Pointer Lock API` respeitando 1:1 o `cm/360°` convertido.
  - **9 modos de treino:** *Gridshot*, *Tracking*, *Micro-Adjust*, *Reflex Shot*, *Sixshot*, *Target Switching*, *Reactive Strafe Tracking*, *Angle Hold & Peek* e *Counter-Strafe (A/D)*.
  - **4 playlists guiadas:** *Valorant Radiant Warmup*, *CS2 Faceit Pre-Match*, *Apex / OW2 Tracking Mastery* e *Calibração Auto-Sens (60s)*.
  - **Customizador de Mira (Crosshair)** em tempo real (seletor de cor personalizado, tamanho, espessura, gap, contorno, estilo T, ponto central, presets e importação/exportação de códigos do Valorant).
  - **4 temas visuais de arena** (*Default*, *Cyber*, *Tactical*, *Crimson*) e **áudio tático + ambiente sintetizado** via `Web Audio API` (sem ficheiros de áudio externos).
- **Home Hub, VIP Lab & Analytics:**
  - **Home Hub** com acesso rápido a playlists, modos e setups recentes.
  - **VIP Lab** com deteção de taxa de atualização do monitor (Hz) e teste de tempo de reação puro (ms) com classificação por patamares.
  - **Analytics & Telemetria** com radar de desempenho, histórico de sessões, deteção de *overshoot/undershoot* por quadrante e recomendação **Auto-Sens**.
  - **Perfis Guardados & Ranking Top 10** persistidos em SQLite (`node:sqlite`), com modo *standalone/offline* automático quando servido de forma estática.
- **Interface Bilingue:** Português (`PT`) e Inglês (`EN`).

---

## Stack Tecnológica

- **Frontend:** React 19, TypeScript, Vite 6, Three.js (`WebGL`), Pointer Lock API, Web Audio API, Lucide Icons.
- **Backend:** Node.js (`>= 22.5.0`, recomendado Node 24) com `node:sqlite` nativo, Express 5, TypeScript, Zod, OpenAPI 3.0.
- **Testes:** Vitest + Supertest (unitários + integração).
- **Distribuição & Deploy:** Launcher Windows (`ArcSight.exe`), executável portátil standalone (`ArcSight_Pro.exe`), GitHub Pages e Render.

---

## Estrutura do Projeto

```text
ArcSight/
├── client/                  # Frontend React + Vite + Three.js (Arena 3D, i18n, domínio)
├── server/                  # Backend Express + SQLite + OpenAPI + testes Vitest
├── scripts/                 # Scripts PowerShell e launchers C# para Windows
├── assets/                  # Ícone da aplicação (arcsight.ico)
├── .github/workflows/       # CI/CD (GitHub Pages e Release do ArcSight_Pro.exe)
├── render.yaml              # Configuração de deploy no Render
└── package.json             # Scripts unificados do monorepo
```

---

## Como Executar Localmente

> **Requisito:** Node.js `>= 22.5.0` (para suporte nativo a `node:sqlite`).

```bash
# 1. Instalar dependências (raiz, servidor e cliente)
npm run install:all

# 2. Executar Backend (porta 3001) + Frontend (porta 5173) em paralelo
npm run dev
```

Endereços locais:
- **Aplicação Web:** `http://localhost:5173`
- **API Health Check:** `http://localhost:3001/api/health`
- **Documentação OpenAPI:** `http://localhost:3001/api/docs`

Em Windows, também é possível iniciar a versão compilada com duplo clique em `ArcSight.exe` (usa o Node.js local) ou descarregar o executável portátil **ArcSight_Pro.exe** em **GitHub Releases** (não requer instalação de Node.js).

---

## Testes, Build e Empacotamento

```bash
# Executar testes unitários e de integração (server)
npm test

# Gerar build de produção (backend + frontend)
npm run build

# Iniciar servidor em modo produção (serve API + build do cliente)
npm start

# Gerar executável portátil Windows em release/ArcSight_Pro.exe
npm run build:standalone
```

---

## Deploy

- **GitHub Pages:** workflow automático em `.github/workflows/deploy-pages.yml` (publica `client/dist` em modo estático/standalone).
- **GitHub Releases (Windows Standalone):** workflow em `.github/workflows/release-standalone.yml` (compila e publica `ArcSight_Pro.exe`).
- **Render:** pronto para deploy full-stack através de `render.yaml`.
