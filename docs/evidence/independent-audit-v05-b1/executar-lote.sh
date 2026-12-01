#!/usr/bin/env bash
set -euo pipefail
dest=$1
manifest=$2
mkdir -p "$dest"
case_root=$(mktemp -d /tmp/hermes-b1-lote.XXXXXX)
git archive 727e36f | tar -x -C "$case_root"
ln -s "$PWD/node_modules" "$case_root/node_modules"
cp "$manifest" "$dest/planejados.ids"
ids=$(paste -sd, "$dest/planejados.ids")
rc=0
node "$case_root/scripts/meta-audit/table-mutations.mjs" "$dest" "$ids" > "$dest/execucao.log" 2>&1 || rc=$?
diff -qr "$case_root/server" server
diff -qr "$case_root/dist" dist
printf 'exit=%s\nserver e dist idênticos ao SHA 727e36f\n' "$rc" > "$dest/restaurado.txt"
