#!/bin/zsh
# shoot.sh <scene> [name a z e] ... -> astra/shots/<scene>-<name>.png (headless Chrome, WebGL via SwiftShader)
K=$1; shift; OUT=/private/tmp/claude-501/s/104617870132/scratchpad/astra/shots; mkdir -p $OUT
CH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
while [ $# -ge 4 ]; do
  N=$1 A=$2 Z=$3 E=$4; shift 4
  "$CH" --headless=new --disable-gpu-sandbox --use-angle=swiftshader --enable-unsafe-swiftshader --hide-scrollbars --window-size=1600,1000 \
    --virtual-time-budget=60000 --user-data-dir=/private/tmp/claude-501/s/104617870132/scratchpad/chrome-shot \
    --screenshot=$OUT/$K-$N.png "http://localhost:8616/shot.html?k=$K&a=$A&z=$Z&e=$E" >/dev/null 2>&1
  ls -la $OUT/$K-$N.png 2>/dev/null | awk '{print $5, $NF}'
done
