# Parecer de encerramento da auditoria B1

**Parecer conclusivo — APTO COM RESSALVAS para G1 parcial: núcleo. Recomendo a integração do PR #13 no SHA auditado.** O CI integral passou com 7/7 jobs e o proprietário aceitou a ressalva não bloqueante sobre a pasta vazia. F-01a, F-01b e F-02a estão encerrados no escopo da DA-V05-B1-02.

## Identidade

PR #13 aberto em `e8ace839d6d6fd2589e6eeeb921b60212a9af96c`. A revisão compara o delta de `8bb1676`, já avaliado em `26d5d5f`. A árvore de autorização, o domínio e esquema declarado, o executor de mutações, a fixture golden, seus testes e a política DA-V05-B1-01 sobre evidências estão idênticos. O delta de persistência concentra-se na inspeção e na restauração. O blob dos contratos de `26d5d5f` é idêntico. Evidências em `docs/evidence/independent-b1-closure/`.

## Encerramento dos achados

| Achado | Resultado independente |
|---|---|
| F-01a — mistura de principal e WAL | **Encerrado dentro do contrato autorizado.** O código retira a promessa de consistência por tamanho e mtime. Copia um arquivo único e recusa WAL e journal com conteúdo, sem tocar na origem. A ausência de escritores é precondição operacional documentada. A exclusão entre processos e suporte a banco ativo ficam fora desta revisão. |
| F-01b — perda silenciosa de WAL e instalação de outro estado | **Encerrado.** Origem e destino dependentes de WAL ou journal são recusados. Um teste troca a fonte depois da cópia e confirma que o destino recebe os bytes validados. A inspeção retém sua cópia, e a instalação verifica o SHA-256 da cópia e do arquivo preparado ao lado do destino antes de renomear. O banco anterior é preservado byte a byte. Testei também auxiliares vazios e SHM preexistente, preservados. |
| F-02a — falta de diagnóstico de isolamento | **Encerrado.** Falha de criação do diretório temporário devolve `kind: isolamento` e sai 1 com relatório. A recusa mantém origem e destino. Fonte dependente e esquema incompleto têm diagnósticos distintos. |

A mudança de política substitui três premissas, preservando os arquivos e restringindo o filtro do runner aos títulos completos. A variante do contrato de restauração recusa a imagem dependente e verifica o destino. A de limpeza verifica a remoção após sucesso e recusa, sem depender de retentativas por mtime. A de gerações recusa o WAL antes da cópia. Os dois contratos F-02 originais continuam executados. Aceito a redução de escopo para o B1.

## Ressalvas aceitas e condição operacional

- **Não bloqueante, confirmado:** falha de renomeação com destino existente preserva banco e auxiliares, sem deixar arquivo preparado nem cópia anterior órfã. Se a pasta de destino ainda não existe, a mesma falha deixa uma pasta vazia. Isso não altera dados SQLite, mas diverge da leitura literal de “destino como estava”. A limpeza da pasta recém-criada ou a documentação explícita desse efeito pode ser feita depois. O proprietário aceitou expressamente esse efeito residual em 2026-12-02.
- **Não bloqueante, diagnóstico:** a CLI mostra relatório estruturado para falhas de inspeção, inclusive F-02a. A recusa por auxiliar no destino tem o marcador `destinationDependent` na API e uma mensagem textual na CLI. Erros de instalação também seguem o formato textual da CLI. Uniformizar esses casos é melhoria de interface.
- **Dependente de B2:** exclusão operacional servidor × CLI. O operador precisa parar o servidor e usar banco parado ou backup autocontido. Recuperação de WAL e inspeção ativa permanecem fora do B1.
- **CI integral aprovado:** confirmei o run [46798201309](https://github.com/PedroPereira123/Projeto-Hermes/actions/runs/46798201309) no SHA exato, com 7/7 jobs aprovados, incluindo os dois Windows, navegador e smoke e a campanha completa de mutações. O resultado final está em `ci-46798201309-final.json`. O registro anterior foi preservado como evidência da consulta em andamento.

## Testes

Linux com Node 24. Os **181 testes diretamente afetados** passaram, incluindo os dois contratos F-02 originais e as três variantes. Nos cinco contratos adicionais, quatro passaram e um reproduziu o diretório vazio descrito acima. O teste de falha usa EBUSY simulado e o CI comprova a execução das suítes Windows no runner. A campanha de autorização anterior não foi repetida localmente.
