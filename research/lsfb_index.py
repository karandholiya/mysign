"""Lists what is in the files of LSFB-ISOL: for every clip its sign, its signer, and where its points are.

Usage: python lsfb_index.py <folder with shard_*.tar>     (writes index.json into that folder)
"""
import json, os, sys, tarfile
from multiprocessing import Pool


def read(path):
    clips = {}
    shard = int(os.path.basename(path)[6:12])
    with tarfile.open(path) as tar:
        for member in tar:
            name, kind = member.name.split(".", 1)
            clip = clips.setdefault(name, {"shard": shard})
            if kind in ("label.txt", "signer.txt"):
                clip[kind.split(".")[0]] = tar.extractfile(member).read().decode("utf8")
            elif kind.startswith("pose.") and kind.endswith(".npy"):
                clip[kind[5:-4]] = (member.offset_data, member.size)
    return clips


if __name__ == "__main__":
    folder = sys.argv[1]
    files = sorted(os.path.join(folder, f) for f in os.listdir(folder) if f.startswith("shard_") and f.endswith(".tar"))
    index = {}
    with Pool(3) as pool:
        for part in pool.imap(read, files):
            index.update(part)
    json.dump(index, open(os.path.join(folder, "index.json"), "w", encoding="utf8"))
    print(len(index), "clips of", len({c["label"] for c in index.values()}), "signs by", len({c["signer"] for c in index.values()}), "signers")
