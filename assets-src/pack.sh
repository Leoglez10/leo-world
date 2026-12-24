#!/bin/sh
# Exports the open Baku scene and makes it small: no texture coordinates, merged points, fewer triangles, short numbers.
# Works on a copy: if a step fails, the published file stays as it was.
set -e
out="$PWD/public/models/planet.glb"
dir="$(mktemp -d)"
trap 'rm -rf "$dir"' EXIT
new="$dir/planet.glb"
tool="bunx @gltf-transform/cli@4.5.1"
ba --session luz export.glb --path "$new" > /dev/null
$tool prune "$new" "$new" --keep-attributes false > /dev/null
$tool weld "$new" "$new" > /dev/null
$tool simplify "$new" "$new" --ratio 0.3 --error 0.004 > /dev/null
$tool quantize "$new" "$new" --quantize-position 12 --quantize-normal 8 > /dev/null
chmod 644 "$new"
mv "$new" "$out"
echo "planet.glb: $(wc -c < "$out") bytes, $(gzip -c "$out" | wc -c) gzipped"
