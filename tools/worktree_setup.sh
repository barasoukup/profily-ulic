#!/bin/sh
# A fresh git worktree (an agent's copy, .claude/worktrees/…) gets what git does not hold, linked from the main checkout
# (Bára 1. 12. 2026: every agent searched for and linked these again): node_modules, the local keys (.env, config.local.js), the app's data, the
# evaluation data. Nothing is copied or changed in the main checkout; links only where the worktree has nothing yet.
#   sh tools/worktree_setup.sh            (in the worktree; the main checkout is found by git)
#   sh tools/worktree_setup.sh --remove   removes the links again (before deleting the worktree is not needed)
set -e
WT=$(git rev-parse --show-toplevel)
MAIN=$(dirname "$(git rev-parse --path-format=absolute --git-common-dir)")
[ "$WT" = "$MAIN" ] && { echo "this is the main checkout, nothing to link"; exit 0; }
LIST=".env node_modules app/public/config.local.js app/data app/cache evaluation/streetview/token.local"
for d in "$MAIN"/evaluation/*/data "$MAIN"/evaluation/*/*/data; do [ -d "$d" ] && LIST="$LIST ${d#"$MAIN"/}"; done
for p in $LIST; do
  if [ "$1" = "--remove" ]; then [ -L "$WT/$p" ] && rm "$WT/$p" && echo "odebráno $p"; continue; fi
  [ -e "$MAIN/$p" ] || continue
  [ -e "$WT/$p" ] || [ -L "$WT/$p" ] && continue
  mkdir -p "$(dirname "$WT/$p")" && ln -s "$MAIN/$p" "$WT/$p" && echo "propojeno $p"
done
# The replay's recordings and runs live in the main checkout's data/replay already (evaluation/replay/paths.mjs).
