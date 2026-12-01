---
id: ADR-V05-005
title: "Portabilidade, segredos e cifragem"
type: architectural-decision
status: accepted
previous_status: proposed
accepted_at: 2026-12-01
accepted_by: proprietário (merge do PR #12, gate G0, commit 7d3bc86)
related_documents: [ADR-V04-006, ADR-V04-008, SPIKES-V05, PRD-V05]
authors: [claude]
created: 2026-12-01
---

# ADR-V05-005 · Portabilidade, segredos e cifragem

- **Estado:** proposto. A tecnologia **não** é consolidada antes da homologação de portabilidade em duas máquinas (DA-05, DA-08).
- **Origem:** Q03, Q08, Q57, DA-05. Auditoria A-13; teste S2.

**Problema.**
- O uso oficial alterna máquinas com um SSD.
- Hoje os dados vão para `~/.hermes` por padrão.
- As raízes de memória (`ATLAS_MEMORY_BINDINGS`) exigem caminho absoluto.
- As chaves da ponte e o banco ficam em claro (R-05, R-08).
- O piloto terá dados reais.

**Decisão.**
1. **Modo portátil.**
   - `ATLAS_DATA_DIR` e as raízes de memória ficam relativas ao SSD ou resolvidas por perfil de máquina.
   - Trava de instância escritora (arquivo de bloqueio com host e PID).
   - Desligamento completo antes da remoção.
   - Verificação de Node ≥ 22.13 e Git em cada máquina.
2. **Credencial de agente por máquina,** protegida pelo SO. No Windows, DPAPI CurrentUser: o arquivo protegido só decifra para o mesmo usuário na mesma máquina, por isso cada máquina recebe credencial própria (coerente com DA-04). Variável de ambiente só como alternativa homologada e documentada como menos segura.
3. **Cifragem obrigatória dos dados reais do piloto e dos backups (DA-05).**
   - Backups: cifragem na aplicação, AES-256-GCM com chave derivada por scrypt (`node:crypto`, sem dependência).
   - Dados em repouso: cifragem de volume ou contêiner no SSD.

   A tecnologia de volume é escolhida após a homologação. Candidatos sem custo: VeraCrypt. O BitLocker To Go não está entre as edições que o habilitam (inferência a confirmar na máquina-alvo; a máquina avaliada é Windows 10 Home).
4. **Chave do núcleo da ponte fora do banco e dos backups** (R-05), antes de qualquer uso da ponte por agentes.

**Alternativas.** Banco ligado a uma única máquina; tudo em texto claro; VPS imediata; SQLCipher (dependência nativa, não disponível no `node:sqlite`).

**Razão.** Continuidade real de uso, confidencialidade de dados empresariais e nenhuma dependência paga.

**Evidência S2** (Windows 10 Home, Node 26.13.1):
- O arquivo DPAPI (262 bytes) não contém o token.
- A leitura pelo mesmo usuário confere; a leitura com entropia errada falha.
- Custo de leitura via PowerShell: 0,8 a 1,1 s a frio, até 4,5 s na primeira chamada da sessão. Por isso a leitura é preguiçosa e em cache durante a vida do adaptador.
- Backup cifrado de 23,5 MB: chave em 186 ms, cifragem em 74 ms, decifragem em 237 ms; `integrity_check = ok`; adulteração e frase errada detectadas.
- Não testado: segunda máquina, letra de unidade diferente, contêiner de volume.

**Consequências.**
- Perder a frase de recuperação significa perder o backup. É necessário um procedimento de guarda definido pelo proprietário.
- O D09 exige duas máquinas e duas letras de unidade.
- A cifragem do backup não protege o banco vivo nem o WAL; isso depende da cifragem de volume.

**Substitui:** nenhum. Complementa o ADR-V04-008 (backup) e o ADR-V04-006 (implantação).

## Histórico de estado

| Data | Estado | Registro |
|---|---|---|
| 2026-12-01 | proposed | Registrado pelo B0 (PR #12) |
| 2026-12-01 | accepted | Aceito pelo proprietário com o merge do PR #12 (G0, `7d3bc86`); CI pós-merge 6/6. Texto da decisão inalterado. A tecnologia de cifragem de volume e o mecanismo de credencial continuam condicionados à homologação em duas máquinas (D09), como diz a própria decisão. |
