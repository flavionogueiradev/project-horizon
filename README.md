# Project Horizon — Guia do 2º Monitor (1º Período SI — UNIPAM)

App web interativo local para rodar no **2º monitor** enquanto você programa no **VS Code** / **Beecrowd** no **1º monitor**, com foco exclusivo no **1º Período de Sistemas de Informação (UNIPAM — Grade 2023)**.

- **29 micro-lições** em 4 Sprints (Base Matemática, Lógica Aplicada, Algoritmos I em C, Web I e Git/Comunicação)
- **44 problemas Beecrowd** (`20` Essenciais + `24` Reforço) com Dicas em 3 Camadas e Diagnóstico C Local (0 tokens)
- **4 Simulados Chefão** + **65 termos PT↔EN** + revisão espaçada **FSRS** offline em `IndexedDB`

---

## Como Iniciar

1. **Pelo script na raiz (PowerShell):**
   ```powershell
   .\scripts\start-guide.ps1
   ```
2. **Ou manualmente na pasta `app/`:**
   ```powershell
   Set-Location app
   npm install   # apenas na 1ª vez
   npm run dev -- --port 5173
   ```
   Abra `http://localhost:5173/` em meia-tela no **2º monitor** e deixe o **VS Code** no **1º monitor**.

---

## Documentação Ativa

| Arquivo | Função |
| :--- | :--- |
| [CONTEXTO.md](CONTEXTO.md) | Resumo técnico compacto da arquitetura e comandos para economizar tokens em novos chats |
| [PLANO-CORRECOES.md](PLANO-CORRECOES.md) | Roteiro de correções e melhorias organizado por fase (Fases 2 a 6) |

---

## Cola Rápida do 1º Período (C, PowerShell & Git)

### Compilar e testar C (Beecrowd)
```powershell
gcc -Wall -Wextra exercicio.c -o exercicio.exe
.\exercicio.exe
# Testando com arquivo de entrada sem redigitar:
cmd /c ".\exercicio.exe < entrada.txt"
```

### Ciclo diário no Git
```powershell
git status
git add arquivo.c
git commit -m "feat(algo): solve beecrowd 1001"
git push
```

### Atalhos essenciais do VS Code
`Ctrl+P` (abrir arquivo) • `Ctrl+Shift+P` (paleta) • `` Ctrl+` `` (terminal) • `Ctrl+B` (barra lateral) • `Ctrl+Shift+G` (Git) • `Shift+Alt+F` (formatar) • `F2` (renomear símbolo)

---

## Mapa Futuro (2º–4º Período — Referência)
*(Consulte apenas após consolidar o 1º período — não faz parte do escopo atual do app.)*
- **2º Período:** Algoritmos II (vetores/matrizes/funções/strings/structs em C), OAC, Cálculo.
- **3º Período:** Programação Orientada a Objetos (**Java**), Engenharia de Software I, SO I.
- **4º Período:** Estruturas de Dados, Banco de Dados (**SQL**), Engenharia de Software II.
