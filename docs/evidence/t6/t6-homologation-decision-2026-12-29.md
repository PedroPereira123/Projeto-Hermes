# Decisão Formal de Homologação Humana — Hermes Code T6

- **Data da decisão:** `2026-12-29`
- **Autoridade:** Pedro — proprietário do Projeto Hermes
- **Estado registrado:** **`T6 = HOMOLOGADA`**, exclusivamente para uso pessoal com dados sintéticos
- **Branch:** `t6/hermes-operational-readiness`, em `PedroPereira123/hermes-code`
- **SHA vinculante:** [`d91066fa20a031a53e290e2101750c0c35d7e907`](https://github.com/PedroPereira123/hermes-code/commit/d91066fa20a031a53e290e2101750c0c35d7e907)
- **CI vinculante:** [`52520732612`](https://github.com/PedroPereira123/hermes-code/actions/runs/52520732612), 28 de 28 jobs verdes na segunda tentativa
- **Dossiê associado:** [DOSSIE_HOMOLOGACAO_T6.md](../../../vault/06%20-%20Audits/DOSSIE_HOMOLOGACAO_T6.md)

## 1. Teor vinculante

1. **Homologação.** Pedro homologou a T6 no SHA acima, só para uso pessoal com dados sintéticos, com as ressalvas, limitações e condições do dossiê.
2. **Roteiro.** Pedro reconheceu a conclusão técnica do roteiro T1–T6. Não há T7 autorizada.
3. **Instalação local.** Autorizada para a versão 0.1.17, com conferência do SHA-256, rastreabilidade até o candidato, verificação do artefato, preservação do T3 Code, atualização automática desligada e reversão disponível. Pedro considerou que o instalador não tem assinatura digital e que a CI testou um binário compilado à parte. Nenhum mecanismo de segurança do Windows pode ser desligado para instalar.
4. **VeraCrypt.** Autorizada só a preparação. A instalação do driver e qualquer intervenção privilegiada pedem confirmação específica.
5. **Ensaio sintético.** Autorizado, isolado e reversível, sem documentos reais, credenciais como dados de teste nem informação sensível.
6. **Piloto.** Autorizada só a preparação da proposta `T6-D4`. Começar depende de autorização específica.
7. **Limpeza.** Autorizada para os temporários produzidos só na T6, com preservação do instalador, dos hashes, das evidências, do material do ensaio, das correções guardadas e do que serve à recuperação e à rastreabilidade. Na dúvida, não apagar.
8. **Regime.** Validação operacional, não desenvolvimento contínuo. Mudanças cosméticas, como o nome na barra lateral, ficam adiadas.

## 2. Continuam não autorizados

Merge, PR, tag, release, distribuição pública, dados reais, piloto real e alterações fora do escopo aprovado. As demais proibições registradas nas etapas anteriores continuam.

## 3. Condições que a homologação não dispensa

- `T6-A8` continua `NOT_RUN` na máquina de Pedro até o ensaio com o volume cifrado. É obrigatório antes de dado real.
- `R99` continua pendência obrigatória antes de qualquer versão pública.
- Dado real exige as sete condições da [matriz](t6-readiness-and-acceptance-matrix.md), seção 5.1.

Cópia sanitizada redigida para publicação. A ordem integral fica no Notion privado.
