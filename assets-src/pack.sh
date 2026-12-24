#!/bin/sh
# Exports the open Baku scene and makes it small: no texture coordinates, merged points, fewer triangles, short numbers.
set -e
out="$PWD/public/models/planet.glb"
tool="bunx @gltf-transform/cli@4.5.1"
ba --session luz export.glb --path "$out" > /dev/null
$tool prune "$out" "$out" --keep-attributes false > /dev/null
$tool weld "$out" "$out" > /dev/null
$tool simplify "$out" "$out" --ratio 0.3 --error 0.004 > /dev/null
$tool quantize "$out" "$out" --quantize-position 12 --quantize-normal 8 > /dev/null
chmod 644 "$out"
echo "planet.glb: $(wc -c < "$out") bytes, $(gzip -c "$out" | wc -c) gzipped"
