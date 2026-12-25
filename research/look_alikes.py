"""Which American signs look alike to the model? Prints them for src/languages/american.ts.

The last layer of the model has one direction per sign, just like our language packs. Signs with
almost the same direction are easily mixed up. The model is three networks side by side, so their
last layers are put side by side too.

Usage: python research/look_alikes.py public/signs/american.tflite src/languages/american.ts
Needs Python with numpy and ai-edge-litert.
"""
import re
import sys

import numpy as np
from ai_edge_litert.interpreter import Interpreter

TOO_SIMILAR = 0.6  # the same limit as in src/core/lookAlikeSigns.ts

model = Interpreter(sys.argv[1])
source = open(sys.argv[2], encoding="utf8").read()
listed = source[source.index("signs: [") :]
words = [a or b for a, b in re.findall(r"text: '([^']+)', say: '[^']+'|'([^']+)'", listed[: listed.index("].map")])]
assert len(words) == 250

last_layers = [
    model.get_tensor(tensor["index"]).astype(float)
    for tensor in model.get_tensor_details()
    if tensor["name"].endswith("classifier/MatMul") and tuple(tensor["shape"]) == (250, 384)
]
assert len(last_layers) == 3
directions = np.concatenate(last_layers, 1)
directions -= directions.mean(0)
directions /= np.linalg.norm(directions, axis=1, keepdims=True)
similar = directions @ directions.T
np.fill_diagonal(similar, -1)

for sign in np.argsort(-similar.max(1)):
    twin = similar[sign].argmax()
    if similar[sign, twin] > TOO_SIMILAR:
        print(f"{words[sign]!r}: {words[twin]!r},  // {similar[sign, twin]:.2f}")
