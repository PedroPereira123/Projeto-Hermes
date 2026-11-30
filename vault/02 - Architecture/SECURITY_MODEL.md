---
id: SECURITY-V03
title: Proteção do modo local
type: architecture
---

# Proteção do modo local

A configuração nasce no processo do servidor. O navegador seleciona apenas IDs, raízes registradas e caminhos relativos. As rotas exigem loopback, Host local, origem coerente, cabeçalho do Atlas e cookie de sessão. O aplicativo estático oferece o modo demonstrativo.

A leitura do worktree verifica caminhos reais, recusa links e junctions que redirecionem a leitura e verifica o arquivo aberto. Políticas por nome e exclusões de caminhos são aplicadas antes da leitura. O modo padrão lê o conteúdo commitado. A opção de alterações locais é explícita e as exportações requerem revisão e documentos commitados.

O operador deve autorizar somente repositórios e pastas apropriados. Bloqueios por nome não detectam todo segredo inserido em um arquivo permitido. Há limites de quantidade e tamanho. Markdown e resultados Git são dados de fonte e são escapados antes da exibição. Mermaid aparece como código-fonte e anexos aparecem como referências.

## Registro da consolidação 0.3.1

As consultas Git neutralizam `log.showSignature`, diff externo e textconv. Os filtros do repositório são relidos antes de cada `git status`. Nomes de material de chave e `*.env` são bloqueados em todos os caminhos, e a comparação informa quantos itens ocultou. As exclusões não diferenciam caixa. Não há redaction de conteúdo, inclusive nas exportações do Atlas Memory.
