#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
umask 077
dest="${1:-$HOME/Projetos/Limiar/v0.7}"
node -e 'process.exit(+process.versions.node.split(".")[0]>=24?0:1)' || { echo 'Use Node.js 24 ou superior. A opção Offline.html dispensa instalação.'; exit 1; }
sha256sum --quiet -c SHA256SUMS
node test.mjs
mkdir -p -- "$(dirname -- "$dest")"
mkdir -m 700 -- "$dest" || { echo 'Escolha outra pasta de destino vazia e ainda inexistente.'; exit 1; }
while read -r checksum arquivo; do
  cp --parents -- "$arquivo" "$dest/"
done < SHA256SUMS
cp -- SHA256SUMS "$dest/"
printf 'Instalado. Execute\nbash %q/iniciar.sh\n' "$dest"
