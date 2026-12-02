# Parecer de encerramento da auditoria B1

**Parecer técnico — APTO COM RESSALVAS para G1 parcial: núcleo. A homologação permanece pendente do CI integral. Não recomendo o merge do PR #13 enquanto o job de mutações do próprio SHA estiver pendente.** A recomendação técnica passa a ser favorável quando esse run concluir com sucesso no SHA avaliado. Os bloqueios de integridade F-01a e F-01b e a falha F-02a estão encerrados dentro da política DA-V05-B1-02.

## Identidade

PR #13 aberto em `e8ace839d6d6fd2589e6eeeb921b60212a9af96c`. A revisão compara o delta de `8bb1676`, já avaliado em `26d5d5f`. A árvore de autorização, o domínio e esquema declarado, o executor de mutações, a fixture golden, seus testes e a política DA-V05-B1-01 sobre evidências estão idênticos. O delta de persistência concentra-se na inspeção e na restauração. O blob dos contratos de `26d5d5f` é idêntico. Evidências em `docs/evidence/independent-b1-closure/`.

## Encerramento dos achados

| Achado | Resultado independente |
|---|---|
| F-01a — mistura de principal e WAL | **Encerrado dentro do contrato autorizado.** O código retira a promessa de consistência por tamanho e mtime. Copia um arquivo único e recusa WAL e journal com conteúdo, sem tocar na origem. A ausência de escritores é precondição operacional documentada. A exclusão entre processos e suporte a banco ativo ficam fora desta revisão. |
| F-01b — perda silenciosa de WAL e instalação de outro estado | **Encerrado.** Origem e destino dependentes de WAL ou journal são recusados. Um teste troca a fonte depois da cópia e confirma que o destino recebe os bytes validados. A inspeção retém sua cópia, e a instalação verifica o SHA-256 da cópia e do arquivo preparado ao lado do destino antes de renomear. O banco anterior é preservado byte a byte. Testei também auxiliares vazios e SHM preexistente, preservados. |
| F-02a — falta de diagnóstico de isolamento | **Encerrado.** Falha de criação do diretório temporário devolve `kind: isolamento` e sai 1 com relatório. A recusa mantém origem e destino. Fonte dependente e esquema incompleto têm diagnósticos distintos. |

A mudança de política substitui três premissas, preservando os arquivos e restringindo o filtro do runner aos títulos completos. A variante do contrato de restauração recusa a imagem dependente e verifica o destino. A de limpeza verifica a remoção após sucesso e recusa, sem depender de retentativas por mtime. A de gerações recusa o WAL antes da cópia. Os dois contratos F-02 originais continuam executados. Aceito a redução de escopo para o B1.

## Ressalvas e pendência

- **Não bloqueante, confirmado:** falha de renomeação com destino existente preserva banco e auxiliares, sem deixar arquivo preparado nem cópia anterior órfã. Se a pasta de destino ainda não existe, a mesma falha deixa uma pasta vazia. Isso não altera dados SQLite, mas diverge da leitura literal de “destino como estava”. A limpeza da pasta recém-criada ou a documentação explícita desse efeito pode ser feita depois.
- **Não bloqueante, diagnóstico:** a CLI mostra relatório estruturado para falhas de inspeção, inclusive F-02a. A recusa por auxiliar no destino tem o marcador `destinationDependent` na API e uma mensagem textual na CLI. Erros de instalação também seguem o formato textual da CLI. Uniformizar esses casos é melhoria de interface.
- **Dependente de B2:** exclusão operacional servidor × CLI. O operador precisa parar o servidor e usar banco parado ou backup autocontido. Recuperação de WAL e inspeção ativa permanecem fora do B1.
- **Bloqueio de homologação:** a última consulta ao run [46798201309](https://github.com/PedroPereira123/Projeto-Hermes/actions/runs/46798201309), no SHA exato, mostrou seis jobs aprovados e mutações em execução. Os dois Windows com Node 22.13.0 e 24 passaram, ao contrário do run 46796138330 no head anterior. A evidência de CI mais antiga não substitui o resultado final deste run.

## Testes

Linux com Node 24. Os **181 testes diretamente afetados** passaram, incluindo os dois contratos F-02 originais e as três variantes. Nos cinco contratos adicionais, quatro passaram e um reproduziu o diretório vazio descrito acima. O teste de falha usa EBUSY simulado e o CI comprova a execução das suítes Windows no runner. A campanha de autorização anterior não foi repetida localmente.
