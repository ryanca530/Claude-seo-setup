#!/bin/sh
# Rebuilds the Blender assets, several Blenders side by side.   usage: sh assets/blender/build.sh test | game [samples]
cd "$(dirname "$0")/../.." || exit 1
B="${BLENDER:-blender} -b --factory-startup -P assets/blender/scripts/build.py --"; N=${3:-4}; LOG=assets/renders/.frames; mkdir -p $LOG
if [ "$1" = game ]; then
  i=0; while [ $i -lt "$N" ]; do $B game --part $i/$N --samples "${2:-32}" --threads 1 > $LOG/game$i.log 2>&1 & i=$((i + 1)); done; wait
  $B game --pack 2>&1 | grep -E "SHEET|TRIANGLES|Error|error"
else
  i=0; for g in hut,pine_tree,panther timber_house,palm_tree,monument stone_house,jungle_tree,fishing_boat temple,harbor_pier; do $B test --only $g --samples "${2:-32}" --threads 1 > $LOG/test$i.log 2>&1 & i=$((i + 1)); done; wait
  $B sheets 2>&1 | grep -E "SHEETS|Error|error"
fi
grep -hE "Error|Traceback" $LOG/*.log; true
