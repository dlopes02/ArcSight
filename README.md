# ArcSight — FPS Sensitivity Converter & 3D Aim Arena

**ArcSight** é uma aplicação web full-stack criada para jogadores competitivos de FPS. Ela converte sensibilidades entre múltiplos jogos mantendo a distância física exata no mousepad (`cm/360°`) e integra um **Simulador 3D FPS em tempo real no navegador** (`Three.js` + `Pointer Lock API`) para testar a nova sensibilidade imediatamente antes mesmo de abrir o jogo.

---

## Principais Recursos

- **Conversor de Sensibilidade Multi-Jogos:** Valorant, Counter-Strike 2, Apex Legends, Overwatch 2, Fortnite, Call of Duty / Warzone e Rainbow Six Siege, usando os fatores reais de *yaw* de cada engine.
- **Métricas Competitivas:** `cm/360°`, `in/360°`, `eDPI` (origem e destino), `graus/count` e classificação de perfil (*Low / Medium / High / Ultra-High*).
- **Arena 3D FPS no Navegador (WebGL):**
  - Câmera em primeira pessoa com `Pointer Lock API` respeitando 1:1 o `cm/360°` convertido.
  - **3 modos de treino:** *Gridshot* (flicking), *Tracking* (rastreamento contínuo) e *Micro-Adjust* (alvos de precisão).
  - **Customizador de Mira (Crosshair)** em tempo real (cor, tamanho, espessura, gap e ponto central).
  - **Áudio tático sintetizado** via `Web Audio API` (sem arquivos externos).
- **Perfis de Setup & Ranking Persistente:** Salve setups favoritos com 1 clique e registre pontuações no Ranking Top 10 por modo usando SQLite (`node:sqlite`).

---

## Stack Tecnológica

- **Frontend:** React 19, TypeScript, Vite, Three.js (`WebGL`), Pointer Lock API, Web Audio API, Lucide Icons.
- **Backend:** Node.js 24 (`node:sqlite` nativo com migrações versionadas), Express 5, TypeScript, Zod, OpenAPI 3.0.
- **Testes:** Vitest + Supertest (unitários + integração).

---

## Como Executar Localmente

```bash
# 1. Instalar dependências (raiz, servidor e cliente)
npm install
npm --prefix server install
npm --prefix client install

# 2. Rodar Backend (porta 3001) + Frontend (porta 5173) juntos
npm run dev
```

Acesse:
- **Aplicação Web:** `http://localhost:5173`
- **API Health Check:** `http://localhost:3001/api/health`
- **Documentação OpenAPI:** `http://localhost:3001/api/docs`

---

## Testes e Build

```bash
# Rodar testes unitários e de integração
npm test

# Gerar build de produção (backend + frontend)
npm run build
```
