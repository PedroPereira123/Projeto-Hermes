# Handoff final da homologação independente do B1

O PR #13 foi avaliado em `aef7ca4`. A revisão aceita a política DA-V05-B1-01, o teste histórico imutável executado em subprocesso e a golden corrigida. O parecer é NÃO APTO para G1 parcial: núcleo, sem recomendação de integração neste SHA.

Prioridade para remediação: o `verify` deve respeitar o contrato de inspeção sem alterar os arquivos do banco. Reproduza com `node --test docs/evidence/independent-final-v05-b1/verificar-sqlite.test.mjs`. Cubra banco principal fechado em WAL, cópia SQLite consistente e banco em uso. Preserve auxiliares preexistentes e a visibilidade de dados confirmados. Para esquema incompleto, preserve uma recusa legível com identificação do arquivo e da estrutura ausente.

Valide o CI integral no SHA corrigido antes de encaminhar nova recomendação de integração. A retomada pode reutilizar os testes e mutações já verificados caso o delta preserve seus pontos de entrada. O relatório em `vault/06 - Audits/INDEPENDENT_FINAL_AUDIT_V05_B1.md` tem a classificação de cada ressalva. Identidade por credencial e API de agentes permanecem dependentes de B2/B3.
