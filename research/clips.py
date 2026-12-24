"""Reads the summaries of the clips, and splits them into fair parts for a test."""
import json, os
import numpy as np


def load(folder, sessions_file):
    """Names, summaries (clip x as made or mirrored x 1152), signs and people."""
    sessions = json.load(open(sessions_file, encoding="utf8"))
    names = sorted(n[:-4] for n in os.listdir(folder) if n.endswith(".f32") and n[:-4] in sessions)
    data = [np.fromfile(os.path.join(folder, n + ".f32"), dtype="f4").reshape(2, -1) for n in names]
    keep = [i for i, d in enumerate(data) if np.isfinite(d).all()]
    names, data = [names[i] for i in keep], np.stack([data[i] for i in keep])
    signs = ["~".join(n.split("~")[:2]) for n in names]
    people = [sessions[n] for n in names]
    return names, data, signs, people


def folds_of(people):
    """Fold 0 tests the first person of every category, fold 1 the second one, and so on."""
    order = {}
    for person in sorted(set(people), key=lambda p: (p.rsplit(" ", 1)[0], int(p.rsplit(" ", 1)[1]))):
        order.setdefault(person.rsplit(" ", 1)[0], []).append(person)
    return np.array([order[p.rsplit(" ", 1)[0]].index(p) for p in people])
