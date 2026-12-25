"""Turns the points of LSFB-ISOL (Belgian French signs) into the clip format of this folder.

Usage: python lsfb.py <folder with shard_*.tar> <output folder> <clips per sign> <points of other clips>

The dataset already contains MediaPipe points, so no video is needed. All clips of a shard go into
one file, because a hundred thousand small files are slow. An index says where each clip starts.
The nose is not in the dataset. It is calculated from the eyes and lips, see `nose_rule`.
"""
import hashlib, io, json, os, sys, tarfile
from multiprocessing import Pool
import numpy as np

LIPS = [0, 61, 185, 40, 39, 37, 267, 269, 270, 409, 291, 146, 91, 181, 84, 17, 314, 405, 321, 375, 78,
        191, 80, 81, 82, 13, 312, 311, 310, 415, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308]
RIGHT_EYE = [33, 7, 163, 144, 145, 153, 154, 155, 133, 246, 161, 160, 159, 158, 157, 173]
LEFT_EYE = [263, 249, 390, 373, 374, 380, 381, 382, 362, 466, 388, 387, 386, 385, 384, 398]
PARTS = ["left_hand", "right_hand", "upper_pose", "lips", "right_eye", "left_eye"]
SCALE, MISSING = 8192, -32768
IMAGES_PER_SECOND, ASPECT = 50, 853.33 / 480


def wanted_order(theirs):
    """The dataset sorts the points by number. We keep the order that the model reads."""
    return [sorted(theirs).index(point) for point in theirs]


def read(tar, entry):
    offset, size = entry
    tar.fileobj.seek(offset)
    return np.load(io.BytesIO(tar.fileobj.read(size)), allow_pickle=False).astype("f4")


def pack(parts, nose):
    """The same layout as clipFile.ts: hands, body with visibility, then lips, nose and eyes."""
    left, right, body, lips, right_eye, left_eye = parts
    count = len(body)
    lips, right_eye, left_eye = lips[:, wanted_order(LIPS)], right_eye[:, wanted_order(RIGHT_EYE)], left_eye[:, wanted_order(LEFT_EYE)]
    face = np.concatenate([lips, right_eye, left_eye], 1).reshape(count, -1)
    noses = (np.concatenate([face, np.ones((count, 1), "f4")], 1) @ nose).reshape(count, 4, 3)
    for hand in (left, right):
        hand[np.all(hand[..., :2] == 0, axis=(1, 2))] = np.nan
    whole = np.full((count, 33, 4), np.nan, "f4")
    whole[:, : body.shape[1], :3], whole[:, : body.shape[1], 3] = body, 1
    values = np.concatenate([part.reshape(count, -1) for part in (left, right, whole, lips, noses, right_eye, left_eye)], 1)
    numbers = np.where(np.isfinite(values), np.clip(np.round(values * SCALE), -32767, 32767), MISSING).astype("<i2")
    head = np.concatenate([[count, ASPECT], np.arange(count) * 1000 / IMAGES_PER_SECOND]).astype("<f4")
    return head.tobytes() + numbers.tobytes()


def nose_rule(points_folder, clips=150):
    """Learns from other clips where the nose is, given the eyes and lips. A face is stiff enough."""
    x, y = [], []
    for name in sorted(os.listdir(points_folder), key=lambda n: hashlib.md5(n.encode()).hexdigest())[:clips]:
        raw = open(os.path.join(points_folder, name), "rb").read()
        count = int(np.frombuffer(raw[:4], "<f4")[0])
        face = np.frombuffer(raw, "<i2", -1, 8 + count * 4).reshape(count, -1)[:, 258:].astype("f4") / SCALE
        face = face[(face > -3.9).all(1)]
        x.append(np.concatenate([face[:, :120], face[:, 132:]], 1))
        y.append(face[:, 120:132])
    x, y = np.concatenate(x), np.concatenate(y)
    x = np.concatenate([x, np.ones((len(x), 1), "f4")], 1)
    rule = np.linalg.solve(x.T @ x + 1e-3 * np.eye(x.shape[1]), x.T @ y)
    print(f"nose: wrong by {np.abs(x @ rule - y).mean():.4f} of the picture on average")
    return rule.astype("f4")


def convert(job):
    folder, output, shard, clips, nose = job
    index, at = {}, 0
    with open(os.path.join(output, f"{shard}.bin"), "wb") as file, tarfile.open(os.path.join(folder, f"shard_{shard:06d}.tar")) as tar:
        for name, clip in clips:
            data = pack([read(tar, clip[part]) for part in PARTS], nose)
            file.write(data)
            index[name] = [shard, at, len(data), clip["label"], clip["signer"]]
            at += len(data)
    return index


def main():
    folder, output, most, other_points = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]
    os.makedirs(output, exist_ok=True)
    clips = json.load(open(os.path.join(folder, "index.json"), encoding="utf8"))
    nose = nose_rule(other_points)
    chosen, seen = {}, {}
    # A fixed but mixed order, so that every sign comes from many people.
    for name in sorted(clips, key=lambda n: hashlib.md5(n.encode()).hexdigest()):
        clip = clips[name]
        group = (clip["label"], "test" if clip["shard"] == 0 else "learn")
        if seen.get(group, 0) >= (most if group[1] == "learn" else most // 3):
            continue
        seen[group] = seen.get(group, 0) + 1
        chosen.setdefault(clip["shard"], []).append((name, clip))
    index = {}
    with Pool(3) as pool:
        for part in pool.imap_unordered(convert, [(folder, output, s, sorted(c, key=lambda e: e[1]["left_hand"][0]), nose) for s, c in chosen.items()]):
            index.update(part)
    json.dump(index, open(os.path.join(output, "index.json"), "w", encoding="utf8"))
    print(len(index), "clips of", len({i[3] for i in index.values()}), "signs")


if __name__ == "__main__":
    main()
