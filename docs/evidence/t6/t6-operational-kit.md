# T6 — Kit de instalação pessoal

- **Data:** 29/12/2026
- **Versão:** `hermes-code` @ `d91066fa20a031a53e290e2101750c0c35d7e907`
- **Situação:** T6 homologada. **Aplicativo instalado em 29/12/2026**, com autorização de Pedro ([registro](t6-local-installation-and-rehearsal-2026-12-29.md)). **VeraCrypt baixado e conferido, não instalado:** exige confirmação específica.
- **Dados:** somente sintéticos.

O uso diário, as cópias e a recuperação estão no [manual pessoal](https://github.com/PedroPereira123/hermes-code/blob/d91066fa20a031a53e290e2101750c0c35d7e907/docs/internals/22_hermes-manual-pessoal.md). Aqui fica o que é próprio desta instalação.

## 1. Instalador

| Campo | Valor |
| --- | --- |
| Arquivo | Hermes-Code-0.1.17-x64.exe |
| Tamanho | 240.034.579 bytes |
| SHA-256 | `5a5781caf2187e5272493bada56136447257b3dc443de6647a9ecda47ef4873c` |
| Origem | compilado na máquina de Pedro, a partir do SHA acima, sem mudanças locais |
| Assinatura | nenhuma (`RR-04` aceito por escrito) |
| Publicado | não. O binário fica só nesta máquina |

O binário da CI é outro: duas compilações do mesmo código não geram os mesmos bytes. As provas da CI valem para o código deste SHA, não para este arquivo. A primeira abertura deste arquivo foi o próprio ensaio, em 29/12/2026.

Antes de instalar, confira:

```powershell
(Get-FileHash "Hermes-Code-0.1.17-x64.exe" -Algorithm SHA256).Hash -eq "5A5781CAF2187E5272493BADA56136447257B3DC443DE6647A9ECDA47EF4873C"
```

Se não responder `True`, não abra o arquivo.

## 2. Ensaio sem volume cifrado (etapa A)

Não pede administrador e não instala driver. Os backups ficam recusados, porque não há frase.

1. Feche o Hermes Code, se houver outro aberto. O T3 Code pode continuar aberto.
2. Abra o instalador. O Windows pode avisar que o editor é desconhecido. Não desligue o SmartScreen nem o antivírus.
3. Se o instalador abrir o aplicativo sozinho, feche-o. Depois abra pelo PowerShell, com pastas só do ensaio:

   ```powershell
   $env:HERMES_CODE_HOME = "$env:USERPROFILE\hermes-ensaio\dados"
   $env:HERMES_SYNTHETIC_SOURCES_ROOT = "$env:USERPROFILE\hermes-ensaio\cofres"
   Start-Process (Get-ChildItem "$env:LOCALAPPDATA\Programs" -Recurse -Depth 1 -Filter "Hermes Code.exe").FullName
   ```

4. Confirme na tela o nome Hermes Code e o aviso de produto não oficial.

As variáveis valem só para essa janela do PowerShell. Não as grave no Windows.

## 3. Isolamento

| O que | Onde fica | Contato com o T3 Code |
| --- | --- | --- |
| Programa | `%LOCALAPPDATA%\Programs`, pasta própria | Nenhum |
| Dados do ensaio | `hermes-ensaio\dados` | Nenhum. O aplicativo recusa uma pasta do T3 Code |
| Cofres de leitura | `hermes-ensaio\cofres`, só os marcados como sintéticos | Nenhum |
| Links do sistema | protocolo próprio | O do T3 Code não muda |
| Rede | só a janela do próprio aplicativo usa o Hermes | Acesso pela rede desligado |

Os agentes continuam usando as contas já conectadas nos programas deles, como Codex e Claude Code. O roteiro não precisa abrir nenhuma conversa com agente. Se abrir, use só a pasta do laboratório.

## 4. VeraCrypt (etapa B)

Instala um **driver** e pede administrador. Exige confirmação separada.

1. Baixe `VeraCrypt_Setup_x64_1.26.31.msi` da [página oficial de versões](https://github.com/veracrypt/VeraCrypt/releases/tag/VeraCrypt_1.26.31). É a versão ensaiada na CI.
2. Confira o SHA-256 e a assinatura. O hash precisa ser este, e o estado da assinatura, `Valid`:

   ```powershell
   (Get-FileHash .\VeraCrypt_Setup_x64_1.26.31.msi).Hash -eq "6B0DBCC1D6910EC9F045689DD29172B4AE825B5FDCDAE1A2D5F1E5B692782265"
   (Get-AuthenticodeSignature .\VeraCrypt_Setup_x64_1.26.31.msi).Status
   ```

3. Instale com as opções padrão. Recuse qualquer oferta de cifrar o sistema.
4. Crie um **contêiner de arquivo** de 2 GB, NTFS, com letra fixa. Nunca escolha partição, disco inteiro ou unidade do sistema.
5. Abra o aplicativo pela seção "Primeira abertura protegida" do manual, **com senha e frase criadas só para o ensaio**.
6. Faça a lista "Ensaio obrigatório nesta máquina" do manual.

Senha e frase nunca vão para o chat, um agente, o Notion ou o GitHub.

Depois da primeira abertura protegida, o aplicativo passa a exigir aquele volume. Para voltar à etapa A, desfaça a etapa B primeiro.

## 5. Desfazer

| Desfazer | Como |
| --- | --- |
| Aplicativo | Configurações do Windows, Aplicativos, Hermes Code, Desinstalar |
| Dados do ensaio | Feche o aplicativo e apague a pasta `hermes-ensaio` |
| Vínculo com o volume | Apague `.hermes-code-volume.json` da pasta do usuário. Só com volume de ensaio |
| Volume | Desmonte no VeraCrypt e apague o arquivo do contêiner do ensaio |
| VeraCrypt | Desmonte tudo, desinstale pelas Configurações e reinicie |

Se algo falhar no meio, feche o aplicativo e desinstale. O T3 Code e os projetos existentes ficam fora desse caminho.

## 6. Pare e avise se

- o SHA-256 ou a assinatura não conferir;
- o antivírus bloquear um dos dois instaladores;
- o T3 Code mudar de comportamento, pedir login de novo ou perder uma conversa;
- o Windows oferecer formatar uma unidade;
- o Windows desta máquina não receber mais correções de segurança. Isso não impede o ensaio sintético, mas **impede dado real**.
