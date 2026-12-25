"""Learns the layer of a language from all clips, and writes the language pack.

Usage: python make_pack.py <summaries> <sessions.json> <signs.json> <phone summaries> <pack> [report.json]

The method is called "linear discriminant analysis". It looks at the average summary of every sign,
and at how much people vary around that average. Then it finds the few directions in which signs
differ most and people least. It has no training steps, takes a second, and works well with only
a few examples per sign. `compare` is the same calculation as `applyLayer` in src/core/layer.ts.
"""
import json, os, struct, sys
import numpy as np
from clips import folds_of, load

SHRINK = 0.1  # with few clips, trust the measured variation only partly
SIZE = 200  # numbers in the small space
SHARPNESS = 12


def learn_layer(x, y, classes, shrink=SHRINK, size=SIZE):
    average = np.stack([x[y == c].mean(0) for c in range(classes)])
    around = x - average[y]
    variation = around.T @ around / len(x)
    n = len(variation)
    variation = (1 - shrink) * variation + shrink * np.trace(variation) / n * np.eye(n, dtype="f4")
    value, vector = np.linalg.eigh(variation)
    even = vector / np.sqrt(value)  # after this, people vary equally in every direction
    _, _, best = np.linalg.svd((average - average.mean(0)) @ even, full_matrices=False)
    squeeze = even @ best[:size].T
    signs = average @ squeeze
    middle = signs.mean(0)
    directions = signs - middle
    directions /= np.linalg.norm(directions, axis=1, keepdims=True)
    return squeeze.astype("f4"), middle.astype("f4"), directions.astype("f4")


def compare(x, layer):
    squeeze, middle, directions = layer
    movement = x @ squeeze - middle
    movement /= np.linalg.norm(movement, axis=1, keepdims=True)
    return SHARPNESS * movement @ directions.T


def softmax(z):
    z = np.exp(z - z.max(1, keepdims=True))
    return z / z.sum(1, keepdims=True)


def fair_scores(data, y, folds, classes, use=None):
    """Scores of every clip, from a layer that never saw that person. `use` hides some signs."""
    use = np.ones(classes, bool) if use is None else use
    scores = np.full((len(y), classes), -np.inf, "f4")
    for fold in np.unique(folds):
        inside, outside = (folds != fold) & use[y], folds == fold
        present = np.unique(y[inside])
        layer = learn_layer(data[inside], np.searchsorted(present, y[inside]), len(present))
        scores[np.ix_(outside, present)] = compare(data[outside], layer)
    return scores


def hidden_signs(data, y, folds, classes, parts=4):
    """Best score and chance of clips whose sign was hidden while learning."""
    part = np.random.default_rng(1).permutation(classes) % parts
    best, chance = np.zeros(len(y)), np.zeros(len(y))
    for p in range(parts):
        scores = fair_scores(data, y, folds, classes, part != p)
        rows = part[y] == p
        best[rows], chance[rows] = scores[rows].max(1), softmax(scores[rows]).max(1)
    return best, chance


def choose_limits(best, chance, right, unknown_best, unknown_chance, allowed=0.05):
    """The limits that speak most right words, while at most 5% of unknown signs are spoken."""
    options = []
    for score in np.quantile(best, np.linspace(0, 0.9, 46)):
        for least in np.arange(0, 0.96, 0.05):
            spoken = (best >= score) & (chance >= least)
            false = ((unknown_best >= score) & (unknown_chance >= least)).mean()
            if false <= allowed:
                options.append(((spoken & right).mean() - 3 * (spoken & ~right).mean(), score, least))
    _, score, least = max(options)
    return float(score), float(least)


def write_pack(output, language, signs, layer, limits, belongs_to):
    """The file that src/languages/pack.ts reads."""
    squeeze, middle, directions = layer
    description = {k: v for k, v in language.items() if k != "signs"}
    description |= {"limits": limits, "signs": signs, "size": len(middle), "belongsTo": [int(b) for b in belongs_to]}
    text = json.dumps(description, ensure_ascii=False).encode()
    text += b" " * (-len(text) % 4)
    with open(output, "wb") as file:
        file.write(b"MYSIGN01" + struct.pack("<I", len(text)) + text)
        for part in (squeeze.T, middle, directions):
            file.write(part.astype("<f4").tobytes())


def main():
    folder, sessions_file, signs_file, phone_folder, output = sys.argv[1:6]
    language = json.load(open(signs_file, encoding="utf8"))
    names, data, found, people = load(folder, sessions_file)
    folders = [f for f in language["signs"] if f in set(found)]  # signs without clips cannot be learned
    left_out = len(language["signs"]) - len(folders)
    if left_out:
        print(f"WARNING: {left_out} signs have no clips yet and are left out")
    y = np.array([folders.index(f) for f in found])
    signs = [language["signs"][f] for f in folders]
    folds = folds_of(people)
    classes = len(signs)

    scores = fair_scores(data, y, folds, classes)
    order = np.argsort(-scores, 1)
    chance, best = softmax(scores).max(1), scores.max(1)
    right = order[:, 0] == y
    top3 = (order[:, :3] == y[:, None]).any(1)
    ub, uc = hidden_signs(data, y, folds, classes)

    # Limits: chosen on half of the people and hidden signs, checked on the other half.
    half, other = folds % 2, y % 2
    total = np.zeros(5)
    for h in (0, 1):
        s, c = choose_limits(best[half == h], chance[half == h], right[half == h], ub[other == h], uc[other == h])
        sure, o = (best >= s) & (chance >= c), half != h
        total[:4] += [(sure & right)[o].sum(), (sure & ~right)[o].sum(), (~sure & top3)[o].sum(), (~sure & ~top3)[o].sum()]
        total[4] += ((ub >= s) & (uc >= c))[other != h].sum()
    n = len(y)
    result = {
        "clips": n, "signs": classes, "groups": len(set(people)),
        "bestRight": right.mean(), "top3": top3.mean(),
        "saysRight": total[0] / n, "saysWrong": total[1] / n, "asksWithRight": total[2] / n,
        "asksWithout": total[3] / n, "unknownSpoken": total[4] / n,
    }
    per_group = {}
    for p in sorted(set(people)):
        mask = np.array([q == p for q in people])
        per_group[p] = (float(right[mask].mean()), int(mask.sum()))
    big = {p: v for p, v in per_group.items() if v[1] >= 20}  # a few clips say little
    result["lowestGroup"], result["highestGroup"] = min(v[0] for v in big.values()), max(v[0] for v in big.values())
    for key, value in result.items():
        print(f"  {key}: {value:.3f}" if isinstance(value, float) else f"  {key}: {value}")
    groups_per_sign = [len({p for p, f in zip(people, found) if f == folder}) for folder in folders]
    result["rightByGroups"] = {}
    for few in sorted(set(groups_per_sign)):
        mask = np.array([groups_per_sign[i] == few for i in y])
        result["rightByGroups"][few] = [round(float(right[mask].mean()), 4), int(mask.sum())]
        print(f"  signs recorded in {few} groups: {mask.sum()} clips, right {100 * right[mask].mean():.1f}%")
    confused = {}
    for i in np.where(~right)[0]:
        key = f"{signs[y[i]]['text']} -> {signs[order[i, 0]]['text']}"
        confused[key] = confused.get(key, 0) + 1
    print("  mixed up most:", ", ".join(f"{k} ({v})" for k, v in sorted(confused.items(), key=lambda e: -e[1])[:20]))

    s, c = choose_limits(best, chance, right, ub, uc)
    layer = learn_layer(data, y, classes)
    phone = np.stack([np.fromfile(os.path.join(phone_folder, n), dtype="f4")
                      for n in sorted(os.listdir(phone_folder)) if n.endswith(".f32")])
    seen = compare(phone, layer)
    result["phoneSpoken"] = float(((seen.max(1) >= s) & (softmax(seen).max(1) >= c)).mean())
    print(f"  American signs filmed with a phone, spoken anyway: {100 * result['phoneSpoken']:.1f}% of {len(phone)}")

    limits = {"score": round(s, 2), "chance": round(c, 2)}
    print("  limits:", limits)
    language["tested"] = {"right": round(result["bestRight"], 3), "top3": round(result["top3"], 3)}
    write_pack(output, language, signs, layer, limits, range(classes))
    if len(sys.argv) > 6:
        json.dump(result | {"limits": limits}, open(sys.argv[6], "w"), indent=1)


if __name__ == "__main__":
    main()
