# Project Horizon — Seu Lab de Estudos (SI UNIPAM)

Este repositório é o seu **caderno e laboratório limpo** de preparação para **Sistemas de Informação na UNIPAM**.

Ele começa **vazio de propósito**: nenhuma pasta de exercício ou resumo vem preenchida antes da hora. Conforme você for estudando cada assunto, você cria suas pastas, resolve suas questões do Beecrowd, escreve suas notas e sobe seus commits no GitHub.

---

## Por Onde Começar (Leia nesta ordem)

| Arquivo | O que tem dentro |
| :--- | :--- |
| [GUIA-ESTUDOS.md](GUIA-ESTUDOS.md) | **O seu "cursinho" completo:** grade real da UNIPAM, explicação simples de cada matéria (como se fosse pra criança de 5 anos), termos técnicos em PT/EN pra falar bonito, dicas de código e ordem exata do que pesquisar |
| [PROGRESS.md](PROGRESS.md) | **Seu checklist de avanço:** caixinhas pra marcar da Fase 0 à Fase 7 + tabela diária dos blocos de 40 min |
| [ATALHOS-E-TIPS.md](ATALHOS-E-TIPS.md) | **Manual de bolso do VS Code + Terminal + Git:** todos os atalhos úteis (inclusive onde ficam extensões/plugins), como compilar C e Java no terminal, comandos PowerShell e macetes pra não travar |

---

## Checklist do Dia 0 (Antes do Primeiro Bloco de Estudo)

1. **Crie seu Gmail novo** (limpo, com nome profissional, ex: `seunome.dev@gmail.com`).
2. **Crie contas essenciais com esse Gmail:**
   - **[GitHub](https://github.com/):** guarde seus códigos e crie um repositório público chamado `project-horizon` (ou `si-unipam`).
   - **[Beecrowd](https://judge.beecrowd.com/):** plataforma de exercícios de lógica em C e Java usada em maratonas e na faculdade.
   - *(Opcionais para salvar progresso de estudos: **[Khan Academy Brasil](https://pt.khanacademy.org/)** e **[The Odin Project](https://www.theodinproject.com/)**, além do **[LinkedIn](https://www.linkedin.com/)** quando quiser montar seu perfil profissional.)*
3. **Configure seu Git no computador** (só uma vez na vida, no terminal do VS Code):
   ```powershell
   git config --global user.name "Seu Nome"
   git config --global user.email "seu-gmail-novo@gmail.com"
   ```
4. **Abra este lab direto no seu Visual Studio Code principal:**
   - Pelo Menu Iniciar do Windows: **`VS Code - Estudos SI (Project Horizon)`**
   - Ou pelo terminal:
     ```powershell
     .\scripts\open-lab.ps1
     ```

---

## O Que Já Está Instalado e Pronto no Seu PC

| Ferramenta | Pra que serve aqui no Lab |
| :--- | :--- |
| **Visual Studio Code (principal)** | Seu editor padrão, agora limpo, com tema escuro e **sem IA** completando código por você neste workspace |
| **GCC / G++ / GDB (`gcc 15.2.0`)** | Compilar e debugar seus códigos em **C** (base de Algoritmos I e II) |
| **Java (`OpenJDK 25 LTS`)** | Compilar e rodar códigos em **Java** (Programação Orientada a Objetos e vagas de mercado) |
| **Node.js (`v24 LTS`) + Live Server** | Rodar páginas **HTML / CSS / JavaScript** e ver tudo atualizando ao vivo no navegador |
| **SQLite (`sqlite3`) + DB Browser** | Criar bancos de dados **SQL** em 1 arquivo só e testar consultas |
| **Git (`2.53`)** | Salvar seu histórico de evolução e construir portfólio no GitHub |

---

> **Regra de ouro:** não tenha pressa de criar tudo no primeiro dia. Abra o [GUIA-ESTUDOS.md](GUIA-ESTUDOS.md), escolha um bloco de **40 minutos**, pesquise só o tópico da vez e crie sua primeira pasta quando colocar a mão na massa.
