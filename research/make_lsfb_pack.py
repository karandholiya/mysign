"""Learns the layer for Belgian French signs (LSFB) and writes the language pack.

Usage: python make_lsfb_pack.py choose <folder with .f32 files> <french.json>
       RAISED=1 node summarise-many.mjs <folder> 0 1 2 3 4 5 6 7 8 9
       python make_lsfb_pack.py make <folder> <french.json> <pack> <report.json>

These signs were cut out of real conversations, so they are short, quick and blended into each
other. That is much harder than the Indian videos, where people sign one word at a time.
Every number in the report comes from signers that the layer never saw:

  shards 3-9   the layer learns from these signers
  shards 1-2   used to choose the words and the limits
  shard 0      used once, at the end, for the report
"""
import json, os, sys, time
import numpy as np
from make_pack import SHARPNESS, choose_limits, compare, learn_layer, softmax, write_pack

WORDS = 150  # as many as the app can tell apart reasonably well
STRANGE = 1500  # clips of other words, to check that the app stays quiet
# People need these words every day, so they get in with a slightly lower quality.
EVERYDAY = """bonjour merci oui non aider eau manger boire maison famille papa maman ami enfant école
travail content triste fatigué besoin vouloir comprendre savoir pourquoi quoi qui où quand comment
combien aujourd’hui téléphone argent dormir désolé attendre finir venir aller parler sourd entendant
bien mauvais chaud froid encore attention problème jour matin homme femme bon""".split()
RATE, EPOCHS, BATCH, SMOOTH, DROP, DECAY = 1e-3, 9, 256, 0.1, 0.2, 1e-2


def train_further(x, y, layer, epochs=EPOCHS, seed=0):
    """Improves the layer step by step (gradient descent with Adam). Worth it with many clips.

    The calculation stays the same as `compare`, so the app does not notice the difference.
    """
    random = np.random.default_rng(seed)
    centre = x.mean(0)
    x = x - centre
    squeeze, middle, directions = (part.copy() for part in layer)
    middle -= centre @ squeeze
    parts = [squeeze, middle, directions]
    first, second = [np.zeros_like(p) for p in parts], [np.zeros_like(p) for p in parts]
    sizes = [np.abs(p).mean() for p in parts]
    steps, step, classes = epochs * (len(x) // BATCH), 0, len(directions)
    for _ in range(epochs):
        order = random.permutation(len(x))
        for start in range(0, len(x) // BATCH * BATCH, BATCH):
            rows = order[start:start + BATCH]
            # Hiding some numbers stops the layer from relying on only a few of them.
            some = x[rows] * (random.random((BATCH, x.shape[1]), "f4") > DROP) / (1 - DROP)
            place = some @ parts[0] - parts[1]
            length = np.linalg.norm(place, axis=1, keepdims=True) + 1e-6
            place = place / length
            size = np.linalg.norm(parts[2], axis=1, keepdims=True)
            sign = parts[2] / size
            wrong = softmax(SHARPNESS * place @ sign.T) - SMOOTH / classes
            wrong[np.arange(BATCH), y[rows]] -= 1 - SMOOTH
            wrong *= SHARPNESS / BATCH
            to_sign = wrong.T @ place
            to_sign = (to_sign - (to_sign * sign).sum(1, keepdims=True) * sign) / size
            to_place = wrong @ sign
            to_place = (to_place - (to_place * place).sum(1, keepdims=True) * place) / length
            step += 1
            speed = RATE * min(1, step / 50) * (0.5 + 0.5 * np.cos(np.pi * step / steps))
            for i, slope in enumerate((some.T @ to_place, -to_place.sum(0), to_sign)):
                first[i] = 0.9 * first[i] + 0.1 * slope
                second[i] = 0.999 * second[i] + 0.001 * slope**2
                move = first[i] / (1 - 0.9**step) / (np.sqrt(second[i] / (1 - 0.999**step)) + 1e-8)
                parts[i] = (parts[i] - speed * (sizes[i] / sizes[0] * move + DECAY * parts[i])).astype("f4")
    squeeze, middle, directions = parts
    return squeeze, middle + centre @ squeeze, directions / np.linalg.norm(directions, axis=1, keepdims=True)


PARTS = ("x", "name", "sign", "person", "word")


class Clips:
    def __init__(self, folder, shards, names, raised=None):
        """`raised` is the list of clips for which the hands come up first and go down again."""
        index = json.load(open(os.path.join(folder, "index.json"), encoding="utf8"))
        only, ending = (set(raised), ".raised.f32") if raised else (index.keys(), ".f32")
        rows, self.name, self.sign, self.person = [], [], [], []
        for shard in shards:
            clips = sorted(((n, c) for n, c in index.items() if c[0] == shard and n in only), key=lambda e: e[1][1])
            numbers = np.memmap(os.path.join(folder, f"{shard}{ending}"), "<f4", "r").reshape(len(clips), -1)
            keep = [i for i, (_, c) in enumerate(clips) if c[3] in names]
            rows.append(np.array(numbers[keep]))
            self.name += [clips[i][0] for i in keep]
            self.sign += [clips[i][1][3] for i in keep]
            self.person += [clips[i][1][4] for i in keep]
        self.x, self.sign, self.person = np.concatenate(rows), np.array(self.sign), np.array(self.person)
        self.name, self.word = np.array(self.name), np.array([names[s] for s in self.sign])

    def of(self, words):
        some = object.__new__(Clips)
        rows = np.isin(self.word, words)
        for part in PARTS:
            setattr(some, part, getattr(self, part)[rows])
        return some

    def __add__(self, other):
        both = object.__new__(Clips)
        for part in PARTS:
            setattr(both, part, np.concatenate([getattr(self, part), getattr(other, part)]))
        return both


def learn(clips, words, further=True):
    """One direction per sign. Several signs can belong to one word."""
    signs, y = np.unique(clips.sign, return_inverse=True)
    word_of = dict(zip(clips.sign, clips.word))
    belongs = np.array([words.index(word_of[s]) for s in signs])
    layer = learn_layer(clips.x, y, len(signs))
    return (train_further(clips.x, y, layer) if further else layer), belongs


def by_word(x, layer, belongs, count):
    """The score of a word is the score of its best sign, like `applyLayer` in the app."""
    scores = np.full((len(x), count), -SHARPNESS, "f4")
    every = compare(x, layer)
    for column, word in enumerate(belongs):
        scores[:, word] = np.maximum(scores[:, word], every[:, column])
    return scores


def measure(clips, words, layer, belongs):
    scores = by_word(clips.x, layer, belongs, len(words))
    y = np.array([words.index(w) for w in clips.word])
    order = np.argsort(-scores, 1)
    return scores, order[:, 0] == y, (order[:, :3] == y[:, None]).any(1)


def choose(folder, names):
    """The words that the app recognises best, seen on signers that it did not learn from."""
    learning, choosing, test = (Clips(folder, shards, names) for shards in (range(3, 10), (1, 2), (0,)))
    every = sorted(set(learning.word))
    layer, belongs = learn(learning, every, further=False)
    known = choosing.of(every)
    scores, right, top3 = measure(known, every, layer, belongs)
    guess = np.array(every)[scores.argmax(1)]
    quality = {}
    for word in every:
        hits = (right & (known.word == word)).sum()
        # Recall and precision in one number. The +2 keeps words with very few clips from the top.
        quality[word] = 2 * hits / ((known.word == word).sum() + (guess == word).sum() + 2)
        quality[word] += 0.15 * (word in EVERYDAY)
    words = sorted(sorted(every, key=lambda w: -quality[w])[:WORDS])
    print(f"all {len(every)} words: right {right.mean():.3f}, top 3 {top3.mean():.3f}. Kept {len(words)}: {', '.join(words)}")
    print("everyday words left out:", ", ".join(w for w in EVERYDAY if w not in words))
    clips = []
    for part in (learning, choosing, test):
        clips += part.of(words).name.tolist()
        if part is not learning:
            others = part.of([w for w in every if w not in words]).name
            clips += np.random.default_rng(1).permutation(others)[:STRANGE].tolist()
    allWords = {"count": len(every), "right": float(right.mean()), "top3": float(top3.mean())}
    json.dump({"words": words, "allWords": allWords, "clips": clips}, open(os.path.join(folder, "raised.json"), "w", encoding="utf8"), ensure_ascii=False)
    print(len(clips), "clips to raise")


def sureness(clips, words, layer, belongs):
    scores = by_word(clips.x, layer, belongs, len(words))
    return scores.max(1), softmax(scores).max(1)


def make(folder, names, language, output, report):
    begin = time.time()
    chosen = json.load(open(os.path.join(folder, "raised.json"), encoding="utf8"))
    words = chosen["words"]
    others = sorted(set(names.values()) - set(words))
    learning, choosing, test = (Clips(folder, s, names, chosen["clips"]) for s in (range(3, 10), (1, 2), (0,)))
    # The same clips without the added movement make the layer a little more flexible.
    plain = Clips(folder, range(3, 10), names).of(words)
    plain_choosing = Clips(folder, (1, 2), names).of(words)
    assert not set(test.person) & (set(learning.person) | set(choosing.person))
    assert not set(choosing.person) & set(learning.person)

    # Limits. "Unknown" are the signs of all other words, by signers the layer has not seen either.
    layer, belongs = learn(learning.of(words) + plain, words)
    scores, right, top3 = measure(choosing.of(words), words, layer, belongs)
    score, chance = choose_limits(scores.max(1), softmax(scores).max(1), right, *sureness(choosing.of(others), words, layer, belongs))
    print(f"choosing: right {right.mean():.3f} top3 {top3.mean():.3f} limits {score:.2f} {chance:.2f} ({time.time() - begin:.0f}s)")

    # The report: signers that were not used for anything else.
    everything = learning.of(words) + plain + choosing.of(words) + plain_choosing
    layer, belongs = learn(everything, words)
    known, strange = test.of(words), test.of(others)
    scores, right, top3 = measure(known, words, layer, belongs)
    sure = (scores.max(1) >= score) & (softmax(scores).max(1) >= chance)
    best, likely = sureness(strange, words, layer, belongs)
    people = {p: float(right[known.person == p].mean()) for p in sorted(set(known.person))}
    result = {
        "clips": len(right), "learnedClips": len(set(everything.name)), "learnedSigners": len(set(everything.person)),
        "words": len(words), "signs": len(belongs), "signers": len(people),
        "bestRight": float(right.mean()), "top3": float(top3.mean()),
        "saysRight": float((sure & right).mean()), "saysWrong": float((sure & ~right).mean()),
        "asksWithRight": float((~sure & top3).mean()), "asksWithout": float((~sure & ~top3).mean()),
        "unknownClips": len(strange.x), "unknownSpoken": float(((best >= score) & (likely >= chance)).mean()),
        "lowestSigner": min(people.values()), "highestSigner": max(people.values()),
        "allWords": chosen["allWords"],
    }
    for key, value in result.items():
        print(f"  {key}: {value:.3f}" if isinstance(value, float) else f"  {key}: {value}")
    limits = {"score": round(score, 2), "chance": round(chance, 2)}
    language["tested"] = {"right": round(result["bestRight"], 3), "top3": round(result["top3"], 3)}
    write_pack(output, language, [{"text": word} for word in words], layer, limits, belongs)
    json.dump(result | {"limits": limits}, open(report, "w", encoding="utf8"), indent=1, ensure_ascii=False)
    print(f"  limits: {limits} ({time.time() - begin:.0f}s)")


if __name__ == "__main__":
    step, folder, names_file = sys.argv[1:4]
    language = json.load(open(names_file, encoding="utf8"))
    names = {sign: value["text"] for sign, value in language["signs"].items()}
    if step == "choose":
        choose(folder, names)
    else:
        make(folder, names, language, *sys.argv[4:6])
