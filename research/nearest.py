"""The simplest method, to compare with: dynamic time warping and the nearest example.

Usage: python nearest.py <folder with points> <sessions.json> [report.json]

Every clip is compared with all clips of other people. Time warping stretches both movements so
that they fit as well as possible, because nobody signs at exactly the same speed. The sign of the
most similar clip is the answer. Fair in the same way as make_pack.py: same clips, same folds.
"""
import json, os, sys
from multiprocessing import Pool
import numpy as np
from clips import folds_of

STEPS = 20  # images per clip, after making all clips equally long
MISSING = -32768


def read_clip(path):
    raw = open(path, "rb").read()
    count, aspect = np.frombuffer(raw, "<f4", 2)
    count = int(count)
    size = (len(raw) - 8 - count * 4) // 2 // max(count, 1)
    v = np.frombuffer(raw, "<i2", count * size, 8 + count * 4).reshape(count, size).astype("f4")
    v[v == MISSING] = np.nan
    v /= 8192
    hands = v[:, :126].reshape(count, 2, 21, 3)[..., :2] * [aspect, 1]
    body = v[:, 126:258].reshape(count, 33, 4)[..., :2] * [aspect, 1]
    return hands, body


def fill(values):
    """Fills gaps in time with a straight line. Never seen at all: zero."""
    out = values.reshape(len(values), -1).copy()
    t = np.arange(len(out))
    for column in out.T:
        good = np.isfinite(column)
        column[:] = np.interp(t, t[good], column[good]) if good.any() else 0
    return out


def describe(path):
    """Where the hands are (seen from the shoulders) and their shape (seen from the wrist)."""
    hands, body = read_clip(path)
    left, right = body[:, 11], body[:, 12]
    middle = np.nanmedian((left + right) / 2, 0)
    width = np.nanmedian(np.linalg.norm(left - right, axis=1))
    wrists = (body[:, 15:17] - middle) / width
    up = np.where((wrists[..., 1] < 1.4).any(1))[0]  # the same resting line as in the app
    cut = slice(up[0], up[-1] + 1) if len(up) > 3 else slice(None)
    wrists, hands = wrists[cut], hands[cut]
    shape = hands - hands[:, :, :1]
    shape /= np.linalg.norm(shape[:, :, 9:10], axis=-1, keepdims=True) + 1e-6
    place = fill(wrists)
    fingers = fill(shape[:, :, [4, 8, 12, 16, 20, 5, 17]])
    movement = np.concatenate([place * 2, fingers * 0.35], 1)
    at = np.linspace(0, len(movement) - 1, STEPS)
    low = np.floor(at).astype(int)
    high = np.minimum(low + 1, len(movement) - 1)
    part = (at - low)[:, None]
    return (movement[low] * (1 - part) + movement[high] * part).astype("f4")


def warp(one, many):
    """Distance from one movement to many others, with time warping."""
    n = len(many)
    cost = np.sqrt(np.maximum((one**2).sum(1)[None, :, None] + (many**2).sum(2)[:, None] - 2 * np.einsum("id,njd->nij", one, many), 0))
    total = np.full((STEPS + 1, STEPS + 1, n), np.inf, "f4")
    total[0, 0] = 0
    for i in range(1, STEPS + 1):
        for j in range(max(1, i - 6), min(STEPS, i + 6) + 1):  # do not stretch too much
            total[i, j] = cost[:, i - 1, j - 1] + np.minimum(np.minimum(total[i - 1, j], total[i, j - 1]), total[i - 1, j - 1])
    return total[STEPS, STEPS]


def answers_for(rows):
    """The three signs that fit best, for some of the clips."""
    result = []
    for i in rows:
        others = shared.folds != shared.folds[i]
        order = np.argsort(warp(shared.data[i], shared.data[others]))[:300]
        result.append(list(dict.fromkeys(shared.signs[others][order]))[:3])
    return result


class shared:
    """The clips, readable by every process."""


def prepare(data, signs, folds):
    shared.data, shared.signs, shared.folds = data, signs, folds


def main():
    folder, sessions_file = sys.argv[1:3]
    sessions = json.load(open(sessions_file, encoding="utf8"))
    names = sorted(n[:-5] for n in os.listdir(folder) if n[:-5] in sessions)
    data = np.stack([describe(os.path.join(folder, n + ".clip")) for n in names])
    keep = np.isfinite(data).all((1, 2))
    data, names = data[keep], [n for n, k in zip(names, keep) if k]
    signs = np.array(["~".join(n.split("~")[:2]) for n in names])
    folds = folds_of([sessions[n] for n in names])
    parts = np.array_split(np.arange(len(names)), 24)
    with Pool(int(os.environ.get("PROCESSES", 6)), prepare, (data, signs, folds)) as pool:
        answers = [three for part in pool.map(answers_for, parts, 1) for three in part]
    right = np.mean([three[0] == sign for three, sign in zip(answers, signs)])
    top3 = np.mean([sign in three for three, sign in zip(answers, signs)])
    if len(sys.argv) > 3:
        json.dump({"clips": len(names), "right": right, "top3": top3}, open(sys.argv[3], "w"))
    print(f"time warping + nearest example: {len(names)} clips, {len(set(signs))} signs | "
          f"right {100 * right:.1f}%, in top 3 {100 * top3:.1f}%")


if __name__ == "__main__":
    main()
