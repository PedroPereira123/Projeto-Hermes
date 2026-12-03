# Evidências da revisão do planejamento B3

## Revisão reproduzível

`BASELINE.txt` guarda o SHA do candidato, a base documental, o estado remoto consultado, o delta e a verificação de IDs. `git diff 96e80ec...e65a82e` contém apenas documentação. A revisão de funcionamento se refere ao código de `96e80ec`; a quarta reauditoria continua como prova independente de B2 em `163e75a`. Os contratos B3 ainda não existem no servidor.

Leituras do candidato: handoff de revisão, entrevista B3, plano §1–19, contratos C-B3-00–17, critérios AC-B3-01–64, matriz, registro de riscos e checkpoint. Bases confrontadas: entrevista Q01–66/DA-01–10, PRD e anexo de rastreabilidade, arquitetura, ADRs 001–005, aceite e plano global, plano e contratos B2 e R1–R7, encerramento B2, quarta reauditoria e condição RB2-R08.

```sh
git show -s --format='%H %P %T' e65a82e 96e80ec
git diff --name-status 96e80ec...e65a82e
git diff --exit-code 96e80ec e65a82e -- server dist tests scripts .github package.json package-lock.json
git diff --check 96e80ec...e65a82e
gh pr view 19 --json headRefOid,state,baseRefName,url
gh run view 47150318965 --json headSha,status,conclusion,url
```

A inspeção foi estática. Não houve implementação, serviço exposto, execução de campanha, homologação MCP real nem uso de dados, clientes autenticados ou credenciais reais. Propriedades de persistência física, Windows/DPAPI e compatibilidade efetiva de clientes precisam dos ensaios definidos para o B3. O CI do #19 diz respeito à base documental e não comprova o B3.

## Rastreio do código de 96e80ec

| Área | Evidência | Implicação para o plano |
| --- | --- | --- |
| Restauração | `server/cli.mjs:90–118`, `server/persistence/backup-crypto.mjs:119`, `server/persistence/repository.mjs:40–67` | Os dois formatos chegam ao instalador comum. Preservar precondição de cópia autocontida e a instalação da cópia validada, com barreira e restauração sob R1. |
| Substituição de domínio | `server/hermes/api.mjs:179–185`, `server/persistence/repository.mjs:389–401` | `/replace` repõe dados operacionais preservando autenticação e associações atuais conforme o contrato. Definir regressão para que saneamento não o confunda com instalação SQLite. |
| Autoridade restaurável | `server/auth/agent-credentials.mjs:56–77,84–105`, `server/auth/auth.mjs:91–117,132–160` | Emissão, revogação individual, sessão, papéis e desativação residem no banco. Sem fonte externa relevante, a igualdade de geração não prova atualidade. `verify` também grava telemetria. |
| Trava | `server/instance-lock.mjs:135–177,182–200`, `server/persistence/closing.mjs:7–23` | Recuperação de trava obsoleta tem escopo explícito; CLI libera ao fim do callback. A referência é fechamento confirmado, com retenção diante de estado incerto. |
| Pedido/decisão | `server/auth/permission-table.mjs:81–91,203–212`, `dist/domain/actions.mjs:50`, `dist/domain/ops.mjs:90–99` | Estado de revisão legada só A; `gate` afeta recomendações e o helper de aprovação de entrega altera nó. O novo pedido precisa forma própria sem efeito colateral. |
| Sessão e supervisão | `dist/domain/validate.mjs:19–56`, `dist/domain/ops.mjs:207`, `server/auth/permissions.mjs:39–48`, `server/auth/permission-table.mjs:136–149,188–199` | `predecessor` é linear e relacional; papel depende de `ownerAccount`, não de credencial específica. Registro de supervisor não edita alvo. `closure` requer guarda conjunta com a transição. |
| Transações | `server/persistence/repository.mjs:91–101,217–237,262–289,302–320` | `applyChanges` usa sua transação, verifica época e termina com gancho `after`. Conflitos são registrados depois do rollback. Provar atomicidade compatível com deduplicação, sem reutilizar cegamente o merge humano. |
| Esquema | `server/persistence/schema.mjs:4–40,60–68`, `dist/domain/store.mjs:12–25` | `recordTable` usa referências compartilhadas ao gerar migrações anteriores; o estado já tem retorno rápido para a versão atual. Mudança de forma exige prova para serialização, SQL e restauração de banco legado. |
| Dados externos | `dist/domain/context.mjs:43–68,90–110`, `dist/domain/redact.mjs:5–36`, `server/memory/api.mjs:17–30,100–132`, `server/hermes/sync.mjs:52`, `server/github/provider.mjs:119` | `canAccess` padrão não é a política de egress; strict/escopo Git não são classificação do conteúdo. Redação atual opera nos valores e não cobre explicitamente `hag_` isolado. Manifestos e metadados também são dados de saída. |
| Fronteira | `server/app.mjs:42–61,132–135,233–234,264–274`, ADR-V05-002 e S1 | Reaproveitar política loopback, nunca despachante humano. Host e qualquer Origin/Cookie precisam ser validados antes do corpo. A criação legada de estrutura do vault não pode aparecer como ato de agente. |
| CI | `.github/workflows/ci.yml:3–14,20–37`, `scripts/meta-audit/b2r01a-mutations.mjs:24–40,59–86` | Filtro atual para PR a main, checkout padrão e limites do executor tornam SHA e restauração da árvore obrigações explícitas da nova ferramenta. |

[Árvore da base e histórico](https://github.com/PedroPereira123/Projeto-Hermes/tree/96e80ec) · [Quarta reauditoria de B2](https://github.com/PedroPereira123/Projeto-Hermes/blob/163e75a43562095dd59756a869ffa7eea04be95a/vault/06%20-%20Audits/INDEPENDENT_REAUDIT4_V05_B2.md)

## Revisões independentes por eixo

- **Especificação.** A barreira deixa estados de rollback e falha parcial sem recusa definida. A aptidão depende também de provar decisão humana de escrita, isolamento, categorias, transações e reenvio com autoridade. As decisões de continuidade e aprendizagem podem ser preservadas com as adaptações indicadas no parecer.
- **Padrões e evidência.** Corrigir a prova de restauração, o checkout do SHA no CI empilhado, consistência de versão da serialização e a correspondência entre critérios e catálogo. Os documentos reconhecem os invariantes de migração e teste primeiro. As lacunas são verificáveis antes da implementação.

## Casos fixos para o comparador de autorização

Papéis da fixture em ordem: proprietário, administrador, colaborador, observador e agente. Os casos abaixo foram lidos de `tests/fixtures/v05-authorization-golden.json` da base. A significa permitido e N, negado. Uma extensão de B3 deve manter esses resultados e acrescentar casos com a nova forma, autoria e relação.

| Caso existente | Resultado |
| --- | --- |
| `approvals.criar@base` | AAANN |
| `approvals.criar:status=Revisão solicitada@base` | AANNN |
| `approvals.campo:kind@base` | AAANN |
| `docs.criar@base` | AAANN |
| `agentRuns.estado:state:finished>started@base` | AANNN |

Reuso viável: o modelo de handoff acrescenta relação de domínio sem duplicar AgentRun, e o adaptador mantém o núcleo como única autoridade. O spike S1 distingue `protocolVersion` negociado de `serverInfo.version` no próprio `initialize`. Usar essa separação para evitar que o identificador Hermes substitua a versão do protocolo MCP. O spike usa núcleo fictício, conforme seus arquivos de evidência, e não substitui os cenários dos dois clientes. [Adaptador de referência do S1](https://github.com/PedroPereira123/Projeto-Hermes/blob/96e80ec/docs/evidence/v05-spikes/s1/adapter.mjs#L96-L104)

## Atualização pela diretriz executiva

O candidato complementar `ca92aea04d231777b42ca40ce7139df03b1f4820` acrescenta a EOM-1, ajusta o backlog e atualiza índice e checkpoint. `git diff e65a82e ca92aea -- server dist tests scripts .github package.json package-lock.json` não mostra alterações. O delta foi examinado contra o parecer `16ab912`, com foco nos marcos e nos compromissos de segurança que o novo recorte deixava para depois.

- **DE-01 / PG-05:** invalidação total no restore oficial evita comparar hora de emissão, mas não sustenta proteção contra rollback só do banco na mesma geração. A EOM-1 condiciona a redução a decisão do proprietário. A revisão conserva P0 de G1.
- **DE-03 / PG-01 e PG-04:** falha honesta sem fila é utilizável em marco intermediário. G2 ainda exige D10 e G3 pressupõe G1 e G2, D08/D09/D12/D13 e os demais controles. A revisão mantém uso real depois desses gates.
- **PG-02 e PG-03:** preparar cifragem e infraestrutura cedo é compatível. A tecnologia definitiva continua condicionada à homologação DA-05/08. Revisão dirigida é compatível com as provas e obrigações de independência vigentes.

Consulta do PR #19 e run `47150318965` realizada no SHA `96e80ec`. O workflow ainda estava em andamento na consulta. Este documento registra somente revisão documental e conferência de base. [EOM-1](https://github.com/PedroPereira123/Projeto-Hermes/blob/ca92aea04d231777b42ca40ce7139df03b1f4820/vault/04%20-%20Development/V05_ENTREGA_OPERACIONAL_MINIMA.md) · [Workflow](https://github.com/PedroPereira123/Projeto-Hermes/actions/runs/47150318965)
