#!/usr/bin/env bash
# Executa um lote de mutações numa CÓPIA ISOLADA de um commit (nunca na árvore de trabalho).
# Uso: executar-lote.sh <sha> <pasta-de-saida-absoluta> <arquivo-com-ids (um por linha)>
# O executor reescreve server/auth/permission-table.mjs e trechos do verificador; na cópia, isso não afeta o repositório.
set -euo pipefail
sha=$1; dest=$2; manifest=$3
mkdir -p "$dest"
case_root=$(mktemp -d /tmp/hermes-rem-lote.XXXXXX)
git archive "$sha" | tar -x -C "$case_root"
ln -s "$PWD/node_modules" "$case_root/node_modules"
cp "$manifest" "$dest/planejados.ids"
ids=$(paste -sd, "$dest/planejados.ids")
rc=0
node "$case_root/scripts/meta-audit/table-mutations.mjs" "$dest" "$ids" > "$dest/execucao.log" 2>&1 || rc=$?
# A cópia precisa terminar idêntica ao commit (restauração conferida).
mkdir -p "$case_root/.ref" && git archive "$sha" server dist | tar -x -C "$case_root/.ref"
diff -qr "$case_root/server" "$case_root/.ref/server" && diff -qr "$case_root/dist" "$case_root/.ref/dist"
printf 'exit=%s\nserver e dist da cópia idênticos ao commit %s\n' "$rc" "$sha" > "$dest/restaurado.txt"
rm -rf "$case_root"
