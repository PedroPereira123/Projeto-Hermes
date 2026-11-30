---
id: ATLAS-MEMORY-V03
title: Atlas Memory e Branch Intelligence
type: overview
summary: Instruções para associar e consultar o vault local do Hermes.
---

# Atlas Memory e Branch Intelligence

## Executar com o vault do Hermes

Requer Node.js 20.6 ou superior, Git no PATH e instalação da dependência YAML. Em PowerShell, na raiz do worktree da v0.3:

```powershell
npm ci
$env:ATLAS_MEMORY_BINDINGS = @{
  hermes = @{
    directory = (Get-Location).Path
    label = 'Projeto Hermes'
    repository = 'PedroPereira123/Projeto-Hermes'
    projects = @('atlas')
    roots = @('vault')
    exclude = @()
    includeUncommitted = $false
  }
} | ConvertTo-Json -Depth 5 -Compress
npm start
```

Abra http://127.0.0.1:8000 e selecione Atlas ERP. O identificador `atlas` pertence ao projeto demonstrativo. A fonte documental que você associa é local e aparece com o rótulo Projeto Hermes. Substitua `projects` pelo ID do projeto importado para vinculá-lo ali. O ID é o primeiro segmento da rota, após `#/`.

1. Abra **Atlas Memory** e informe a chave local impressa na saída do servidor. Uma chave fixa pode ser fornecida em `ATLAS_ACCESS_KEY` com pelo menos 16 caracteres.
2. Selecione as raízes autorizadas, revise a prévia e confirme a associação. Ela é salva no navegador por projeto. As autorizações existem apenas na configuração do servidor.
3. Abra esta nota, siga um link e confira os backlinks. Use HEAD, uma referência completa ou um commit para consultar documentação versionada.
4. Abra **Branch Intelligence**. Compare a base em `refs/heads/main` com `HEAD`, que representa o worktree da v0.3 neste exemplo.
5. Selecione a aba **Memory Diff**, abra uma alteração e alterne entre as versões. Exporte contexto na biblioteca após selecionar uma revisão e revisar os documentos escolhidos.

Use `initialize: 'vault'` apenas se quiser autorizar a criação explícita da estrutura inicial em uma pasta vazia. Desmonte a configuração removendo a variável de ambiente e reiniciando o servidor. A biblioteca demonstrativa continua disponível na área Documentação.

Veja [[SECURITY-V03]] para os limites das fontes e [[INTEGRATION-V03]] para a integração.
