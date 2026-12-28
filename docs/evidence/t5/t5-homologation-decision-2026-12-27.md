# Decisão Formal de Homologação Humana — Hermes Code T5

- **Data da decisão:** `2026-12-27`
- **Autoridade:** Pedro — proprietário do Projeto Hermes
- **Estado registrado:** **`T5 = HOMOLOGADA`**
- **Branch:** `t5/hermes-memory-sources`, em `PedroPereira123/hermes-code`
- **SHA vinculante:** `881f7225e6b7374a3c8d0df272fb0c024be5a6ad`
- **CI vinculante:** [`52176799717`](https://github.com/PedroPereira123/hermes-code/actions/runs/52176799717), todos os jobs ativos com sucesso
- **Mutações:** `140/140` (T2 `22`, T3 `49`, T4 `14`, T5 `55`)
- **Parecer final de correção técnica:** Codex `gpt-6.3-astra`, **`APTO`**, `0` bloqueantes e `0` não bloqueantes
- **Parecer final de segurança e aceite:** Grok 4.7, **`APTO`**, `0` bloqueantes e `0` não bloqueantes
- **Dossiê associado:** [DOSSIE_HOMOLOGACAO_T5.md](../../../vault/06%20-%20Audits/DOSSIE_HOMOLOGACAO_T5.md)
- **Transição associada:** [DOSSIE_TRANSICAO_T6.md](../../../vault/06%20-%20Audits/DOSSIE_TRANSICAO_T6.md)

## 1. Teor vinculante

1. **Homologação.** Pedro homologou integralmente a T5, dentro do escopo autorizado em `T5-D1`, no SHA e no run acima.
2. **Escopos das auditorias.** Pedro reconheceu que os dois pareceres finais têm escopos diferentes: o Codex avaliou correção técnica, e o Grok avaliou segurança e aceite.
3. **Limites e decisões técnicas.** Pedro reconheceu os limites residuais (seção F) e as decisões técnicas (seção H) do relatório final, **sem dispensar as obrigações futuras**. Os limites estão na seção 6 do dossiê.
4. **Não autorizados.** `R8`, sync e escrita externa continuam não autorizados.
5. **Publicação documental.** Pedro autorizou publicar, em versão sanitizada, os 53 documentos principais T1–T5 e ADRs em `PedroPereira123/Projeto-Hermes`, numa branch limpa a partir de `origin/main`. A autorização cobre criar a branch, os commits documentais e o push dessa branch. Capturas, CSVs, logs brutos e evidências sensíveis ficam de fora.
6. **Transição T6.** Pedro autorizou a preparação documental e técnica da T6. A **implementação** da T6 e a criação de branch de implementação continuam não autorizadas.
7. **Proibições mantidas.** Merge, PR, tag, release, deploy, dados ou credenciais reais, `D4`, mudança no standalone, mudança de permissões de compartilhamento e push de branches históricas proibidas.

## 2. Decisões técnicas reconhecidas

| Decisão | Consequência se estiver errada |
| --- | --- |
| Cofre inteiro e pastas ocultas recusados; raiz só por variável de ambiente; marca sintética obrigatória | Configuração mais trabalhosa |
| Fonte revogada nunca volta | É preciso autorizar uma nova |
| Arquivo com credencial é omitido, sem hash | O motivo aparece, mas mudanças no arquivo não são acompanhadas |
| Cada leitura é um registro imutável; restaurar só acrescenta leituras | O banco cresce mais |
| `D-01` recusado: apagar um projeto apaga as leituras dele | As leituras do projeto se perdem |
| Pastas acima da raiz são confiáveis | Quem controla essas pastas pode redirecionar a raiz |
| Catálogo de mutações da T4 roda na V6 por cópia derivada | Dois arquivos para manter, com teste de igualdade |
| Prova `BY-11` da T4 sincronizada, sem afrouxar asserções | O teste herdado difere do homologado |
| Evento de autorização registra caminhos e cofre por extenso | Os nomes ficam visíveis no histórico |
| Segurança passou ao Grok após o filtro da OpenAI | Menos diversidade de auditores |
| Painel sem versão própria para mobile | Paridade fica para decisão futura |

## 3. Preservação verificada

- `github/t5/hermes-memory-sources` em `881f7225e6b7374a3c8d0df272fb0c024be5a6ad`, igual ao local.
- `github/t4/hermes-evidence-governance` em `be798a869033c54d82ea5be300889685d2bb7332`, sem mudança.
- Dossiês congelados T1–T4 sem alteração.
- `t1-gov/transition-readiness` continua só local.

---

> **Cópia publicada e sanitizada.** 0 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
