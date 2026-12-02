# Project Horizon — Guia Interativo do 2º Monitor (1º Período SI — UNIPAM)

Este repositório reúne **seu aplicativo interativo local de estudos** (rodando no **2º monitor** enquanto você programa no **VS Code** / **Beecrowd** no **1º monitor**) e o seu **laboratório limpo de código** para o **1º Período de Sistemas de Informação (UNIPAM — Grade 2023)**.

> **Foco cirúrgico no 1º Período:** **29 micro-lições** em 4 Sprints intercalados (Base Matemática, Lógica Aplicada, Algoritmos I em C, Web I e Git/Comunicação), **44 problemas curados do Beecrowd** (`20` Essenciais + `24` Reforço), **4 Simulados Chefão de Sprint**, **Diagnóstico C Local (0-tokens)** e **revisão espaçada FSRS offline** em `IndexedDB`. Conteúdos do 2º–4º período ficam registrados apenas como mapa futuro de expansão.

---

## Como Iniciar o App Interativo no 2º Monitor

1. **Pelo script automático (PowerShell na raiz):**
   ```powershell
   .\scripts\start-guide.ps1
   ```
2. **Ou diretamente pela pasta `app/`:**
   ```powershell
   cd app
   npm install   # apenas na 1ª vez
   npm run dev -- --port 5173
   ```
   Abra `http://localhost:5173/` em meia-tela no seu **2º monitor** e deixe o **VS Code** / **Beecrowd** no **1º monitor**.

---

## Documentação e Referências do Repositório

| Arquivo | O que tem dentro |
| :--- | :--- |
| [GUIA-ESTUDOS.md](GUIA-ESTUDOS.md) | **Mapa completo em texto:** resumo direto das matérias do 1º período + mapa futuro do 2º ao 4º período e fontes gratuitas |
| [PROGRESS.md](PROGRESS.md) | **Checklist macro de avanço** e diário dos blocos práticos (o progresso detalhado diário e FSRS já rodam ao vivo dentro do app!) |
| [ATALHOS-E-TIPS.md](ATALHOS-E-TIPS.md) | **Manual de bolso do VS Code + Terminal + Git:** atalhos, `gcc -Wall -Wextra` e macetes de produtividade |
| [pesquisa-curso/CONTEXTO-MESTRE.md](pesquisa-curso/CONTEXTO-MESTRE.md) | **Resumo executivo da arquitetura:** 7 motores, 3 widgets SVG, Dexie v2, validação estrita e zero tokens no uso diário |

---

## Checklist do Dia 0 (Antes do Primeiro Bloco de Estudo)

1. **Crie seu e-mail exclusivo de estudos/tech** e ative contas no **[GitHub](https://github.com/)** e **[Beecrowd](https://judge.beecrowd.com/)**.
2. **Configure o Git local** (uma vez no terminal do VS Code):
   ```powershell
   git config --global user.name "Seu Nome"
   git config --global user.email "seu-email-estudos@gmail.com"
   ```
3. **Verifique o app rodando localmente** (`.\scripts\start-guide.ps1`) e execute o fluxo inicial pela tela **Home** começando em `M0.1`.

---

## Ambiente Técnico Pronto no PC

| Ferramenta | Papel no Fluxo dos 2 Monitores |
| :--- | :--- |
| **App Project Horizon (`app/`)** | 2º monitor: micro-lições, 7 motores + 3 widgets, FSRS local (`ts-fsrs` + `Dexie`), Dicas 3 Camadas e Diagnóstico C Local |
| **VS Code (principal)** | 1º monitor: edição limpa sem IA escrevendo código por você |
| **GCC (`gcc -Wall -Wextra`)** | Compilação de exercícios em C com avisos ligados para o Beecrowd |
| **Node.js LTS (`npm`)** | Execução local do app React/Vite e validações estáticas (`npm run check`) |
| **Git** | Versionamento contínuo e publicação no GitHub Pages (`Painel Pessoal SI`) |
