---
id: MEMORY-ARCH
title: Arquitetura da memória local
type: architecture
related_documents: [ADR-MEMORY-001, SECURITY-V03]
---

# Arquitetura da memória local

O arquivo Markdown é a fonte primária. O servidor relaciona arquivos de raízes autorizadas. A interface usa IDs de configuração e caminhos relativos. O vínculo por projeto vive em uma chave própria do navegador. A configuração do operador limita quais vínculos são possíveis.

O índice guarda metadados, texto, hash SHA-256, tags, títulos, relações explícitas, Issues e referências estratégicas. A atualização compara tamanho, datas, identidade do arquivo, revisão e estado do Git. A reconciliação manual força a releitura. Revisões imutáveis usam um cache limitado por commit. Arquivos grandes e fontes indisponíveis aparecem como tais.

A resolução favorece caminhos relativos. Mais de uma correspondência global produz uma indicação de ambiguidade. IDs duplicados geram avisos. Datas do sistema são marcadas como datas de modificação. O conteúdo versionado é lido de objetos Git.
