---
id: AUDIT-V03
title: Auditoria do acesso local da v0.3
type: audit
related_documents: [SECURITY-V03, TEST-V03]
---

# Auditoria do acesso local da v0.3

A revisão cobriu as fronteiras HTTP, a seleção das raízes, a resolução de caminhos, os argumentos Git, o parser YAML e o fluxo de exportação. A suíte inclui acesso sem sessão, Host externo, rejeição de opções Git como referência e caminho fora das raízes.

Os nomes de arquivo excluídos reduzem exposição acidental. Um caminho permitido pode conter material confidencial. Revise as raízes, as exclusões e os documentos selecionados. Operações Git externas continuam sujeitas às regras e credenciais do usuário. O Atlas não usa credenciais do GitHub para consultar a memória local.
