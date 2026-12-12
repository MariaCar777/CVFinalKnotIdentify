#!/usr/bin/env bash
# Downloads only the 10Knots images (1,444 photos, ~13 MB) from the dataset author's GitHub repository.
# Dataset: "10Knots" by Joseph Cameron, CC BY-SA 4.0 — https://www.kaggle.com/josephcameron/10knots
set -euo pipefail
DEST=${1:-/tmp/knotsrepo}
git clone --depth 1 --filter=blob:none --no-checkout https://github.com/JoeCameron1/IndividualProject "$DEST"
cd "$DEST" && git sparse-checkout set Datasets/dataResized && git checkout -q HEAD
echo "Images in $DEST/Datasets/dataResized/{train,validation}"
