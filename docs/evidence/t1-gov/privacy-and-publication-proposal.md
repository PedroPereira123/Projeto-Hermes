# T1-GOV: privacidade das evidências e proposta de publicação segura

Data: 2026-12-25. Situação: **proposta**. Nada foi enviado, mesclado, publicado nem reescrito. Publicar exige autorização explícita de Pedro.

Este documento não contém o nome de usuário local nem o nome da máquina. `<HERMES_T13_ROOT>` designa a pasta local de artefatos T1, fora do Git.

## 1. Resumo

- Há nome de usuário local e nome da máquina nas capturas, e nome de usuário nos textos do intervalo T1.
- Um pacote sanitizado foi gerado fora do Git. Os originais não foram alterados.
- `origin/main` (referência local, sem `fetch` nesta execução) **já contém o nome de usuário** em 6 documentos V0.5 do vault. É uma exposição anterior a esta missão, que nenhuma das opções abaixo resolve.
- A branch `t1-gov/transition-readiness`, onde este documento está, **descende dos commits sensíveis** e também não deve ser enviada.

## 2. Inventário

### 2.1 Capturas (28 PNGs, 1280x800)

| Conjunto | Origem | Versionado | PNGs | Com tarja | Caixas |
| --- | --- | --- | ---: | ---: | ---: |
| `t1-3` | `docs/evidence/t1-3/screenshots/` | sim | 7 | 6 | 23 |
| `t1-terminal` | `docs/evidence/t1-terminal/screenshots/` | sim | 7 | 6 | 18 |
| `t1-exec` | `<HERMES_T13_ROOT>/artifacts/t1-exec/screenshots/` | não | 7 | 6 | 18 |
| `t1-closeout` | `<HERMES_T13_ROOT>/artifacts/t1-closeout/screenshots/` | não | 7 | 6 | 18 |
| **Total** | | | **28** | **24** | **77** |

A captura `01` de cada conjunto não mostra identificador local. Os PNGs originais só têm os blocos `IHDR`, `IDAT` e `IEND`: não há EXIF nem blocos de texto.

Nenhuma captura mostra e-mail, token ou ID de organização. A `01` de `t1-3` mostra o nome de um plano de assinatura, que não identifica a pessoa e foi mantido.

### 2.2 Textos do intervalo `2c7aa63..38a5eff`

| Medida | Quantidade |
| --- | ---: |
| Arquivos de texto (MD e CSV) | 31 |
| Arquivos com o nome de usuário local | 21 |
| Ocorrências do nome de usuário, todas em caminho de perfil do Windows | 141 |
| Ocorrências do nome da máquina | 0 |
| Ocorrências do identificador de ambiente T3 em links `t3-thread://` | 52 |
| Arquivos alterados pela sanitização | 24 |
| E-mails, tokens ou valores de ID de organização | 0 |

O briefing citava 23 arquivos com o nome de usuário. A medição no intervalo encontrou 21. Na árvore inteira de `38a5eff` são 27: esses 21 e os 6 da `main`.

### 2.3 Histórico afetado

- O intervalo `2c7aa63..38a5eff` tem 16 commits. O primeiro a introduzir o nome de usuário é `a81010c`, anterior a `b52df4b`. Portanto, o trecho afetado é `a81010c..38a5eff`, e não `b52df4b..38a5eff`.
- Os PNGs versionados entraram em `50d041c` (`t1-3`) e `590f0ae` (`t1-terminal`).
- Branches locais que contêm `a81010c`: `t1/overnight-homologation`, `t1/remediation/t1-3-homologation`, `t1/remediation/t1-4-homologation`, `t1/remediation/t1-homologation-dossier` e `t1-gov/transition-readiness`.
- Nenhuma referência remota nem tag local contém `a81010c`.

## 3. Sanitização executada

Script: `scripts/t1-gov/sanitize-t1-evidence.ps1` (não publicado) (PowerShell 5.1). Usuário e máquina vêm de parâmetros, com padrão obtido do ambiente.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/t1-gov/sanitize-t1-evidence.ps1
```

Destino: `<HERMES_T13_ROOT>/artifacts/t1-gov/sanitized-t1-publication/`

- 28 PNGs em `<conjunto>/screenshots/`, redesenhados em um bitmap novo, com tarja preta opaca sem rótulo.
- 31 textos, com os mesmos caminhos relativos do repositório, lidos dos blobs de `38a5eff`.
- `redaction-manifest.json`, com contagens, coordenadas, regras e hashes antes e depois.
- `SHA256SUMS-sanitized.txt`, com 60 entradas.

Regras de texto: caminho do perfil vira `<USER_HOME>`; `Users/<nome>` vira `Users/<USER>`; o nome isolado vira `<USER>`; a máquina vira `<LOCAL_HOST>`; o identificador de ambiente T3 vira `<ENV_ID>`.

O script para com erro se uma captura diferir da que foi medida, se o destino se sobrepuser a uma origem, se sobrar resíduo de identificador ou se houver arquivo estranho no destino.

### 3.1 Coordenadas das tarjas (`x, y, largura, altura`)

| Região | Caixa |
| --- | --- |
| Máquina no painel direito | `1026, 68, 130, 18` |
| Máquina no primeiro cartão lateral | `36, 143, 119, 17` |
| Máquina no segundo cartão lateral (`t1-3`) | `36, 226, 119, 17` |
| Perfil no prompt do terminal | `280, c-9, 103, 18` |
| Perfil no caminho citado pelo erro | `266, c-9, 103, 18` |
| Perfil em `CategoryInfo` | `595, c-9, 103, 18` |

`c` é o centro vertical da linha do terminal:

| Captura | `t1-3` | Demais conjuntos |
| --- | --- | --- |
| `05`, prompts | 533, 569 | 533, 587 |
| `07`, prompts | 533, 569, 731, 767 | 533, 587, 749, 785 |
| `07`, caminho citado | 605 | 623 |
| `07`, `CategoryInfo` | 677 | 695 |

Regiões por captura:

| Captura | `t1-3` | Demais conjuntos |
| --- | --- | --- |
| `02` | painel | painel |
| `03` | painel, 1 cartão | painel |
| `04`, `06` | painel, 2 cartões | painel, 1 cartão |
| `05` | painel, 2 cartões, 2 linhas | painel, 1 cartão, 2 linhas |
| `07` | painel, 2 cartões, 6 linhas | painel, 1 cartão, 6 linhas |

## 4. Verificação

- **Visual:** as versões sanitizadas de `02` a `07` dos quatro conjuntos foram reabertas. Arquivos com bytes idênticos entre conjuntos foram vistos uma vez. A primeira geração deixava a última letra do nome visível em `CategoryInfo` na `07`; a caixa foi alargada, o pacote regerado e as quatro capturas `07` reabertas. Nenhum identificador ficou visível. Continuam legíveis `PS=5.1.x`, `Done`, `hermes-demo-project`, `Not set up` e as mensagens de erro.
- **Pixels:** 0 pixels alterados fora das caixas e 0 pixels não pretos dentro delas.
- **Metadados:** nenhum PNG gerado tem `tEXt`, `iTXt`, `zTXt`, `eXIf` ou `tIME`.
- **Varredura textual** (33 arquivos de texto do pacote, sem diferenciar maiúsculas): 0 ocorrências de nome de usuário, nome da máquina, e-mail, `ghp_`, `github_pat_`, `sk-`, `AKIA`, `Bearer` e valor de ID de organização. Há 3 menções à palavra `orgId`, todas em linhas que declaram 0 ocorrências. O padrão de prefixo de máquina Windows acusou 6 falsos positivos em nomes de scripts de teste e de empacotamento do aplicativo; com diferenciação de maiúsculas, 0.
- **Reprodutibilidade:** uma segunda execução produziu `SHA256SUMS-sanitized.txt` idêntico.
- **Originais:** os SHA-256 dos 28 PNGs são os mesmos antes e depois. O diff dos textos e PNGs T1 contra `38a5eff` está vazio.

A varredura não lê pixels. A garantia sobre as imagens vem da inspeção visual e das coordenadas presas ao hash de cada captura.

## 5. Opções de publicação (nenhuma executada)

### Opção A (recomendada): branch limpa a partir da `main`

Manter `t1/remediation/t1-homologation-dossier` (`38a5eff`) só local e, **com autorização explícita de Pedro**, publicar a branch `docs/t1-homologation-sanitized`, criada de `origin/main`, contendo apenas o conteúdo sanitizado. Não há reescrita de histórico, e os commits antigos não acompanham o envio.

Limites a aceitar:

- Os hashes e SHAs citados dentro dos documentos referem-se aos originais, que não serão públicos.
- A branch publicada não preserva a cadeia de commits da homologação.
- O script e esta proposta, se forem publicados, entram como arquivos copiados, nunca por `merge` ou `cherry-pick` de intervalo.

Comandos, em PowerShell, a partir de um clone do repositório:

```powershell
$pkg = '<HERMES_T13_ROOT>\artifacts\t1-gov\sanitized-t1-publication'
$dst = '..\t1-publicacao'

git fetch origin
git worktree add -b docs/t1-homologation-sanitized $dst origin/main

# Conferir a integridade do pacote antes de copiar
Get-Content "$pkg\SHA256SUMS-sanitized.txt" | ForEach-Object {
    $hash, $name = $_ -split '  ', 2
    if ((Get-FileHash (Join-Path $pkg $name)).Hash -ne $hash) { throw "Divergente: $name" }
}

# Textos
Copy-Item "$pkg\docs", "$pkg\vault" -Destination $dst -Recurse -Force
Copy-Item "$pkg\T1_OVERNIGHT_HANDOFF.md" -Destination $dst

# Capturas (t1-exec e t1-closeout são novas no Git; incluir só se autorizado)
foreach ($set in 't1-3', 't1-terminal', 't1-exec', 't1-closeout') {
    $folder = "$dst\docs\evidence\$set\screenshots"
    New-Item -ItemType Directory -Force $folder | Out-Null
    Copy-Item "$pkg\$set\screenshots\*.png" -Destination $folder
}

git -C $dst add -- docs vault T1_OVERNIGHT_HANDOFF.md
git -C $dst status --short
# Passar pelo checklist da seção 6 e só então:
git -C $dst commit -m "docs(t1): publica evidencias sanitizadas da homologacao T1"
git -C $dst push -u origin docs/t1-homologation-sanitized
```

### Opção B (não recomendada): reescrever o histórico antes do envio

Usar `git filter-repo` para trocar textos e PNGs em `a81010c..38a5eff`. **Não foi executada.** Exigiria autorização explícita, cópia de segurança, trabalho em um clone separado e auditoria de todos os blobs, mensagens e metadados depois da reescrita. Ela muda os SHAs citados nos pareceres e no sign-off, e uma falha em um único blob expõe o dado.

```powershell
# Somente referência; não executar sem autorização.
git clone --no-local <repositorio> t1-reescrita
git -C t1-reescrita filter-repo --replace-text <regras-locais-nao-versionadas> --refs <base>..<branch>
# --replace-text não altera PNGs: cada captura exigiria substituição de blob à parte.
```

## 6. Checklist antes de qualquer envio

- [ ] Pedro autorizou por escrito o envio, o remoto e o conjunto de arquivos (inclusive se `t1-exec` e `t1-closeout` entram).
- [ ] Pedro decidiu o que fazer com os 6 documentos V0.5 que já expõem o nome de usuário na `main`.
- [ ] `git log --format=%h origin/main..HEAD` mostra apenas os commits novos da branch limpa.
- [ ] `git merge-base --is-ancestor a81010c HEAD` termina com código 1.
- [ ] A identidade de autor e de committer não usa e-mail pessoal.
- [ ] Varredura do diff e das mensagens de commit por usuário, máquina, e-mail e tokens com 0 ocorrências.
- [ ] Todos os PNGs adicionados têm o hash listado em `SHA256SUMS-sanitized.txt`, e foram reabertos visualmente.
- [ ] `node scripts/meta-audit/vault-links.mjs vault` sem links quebrados na branch limpa.
- [ ] O envio nomeia a branch; nada de `git push --all`, `--mirror` ou `--tags`.
- [ ] Nenhuma das cinco branches da seção 2.3 é enviada.

---

> **Cópia publicada e sanitizada.** 1 identificador(es) mascarado(s) e 1 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
