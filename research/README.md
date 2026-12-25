# Research tools

These scripts make language packs and measure how well MySign recognises real signers. They are not
part of the app.

Videos are never stored in this repository. The scripts follow each video with the app's own
tracker, save only the movement points, and work from those.

## Make a language pack

You need videos of single signs, from several people. Three or more people per sign is much better
than two.

1. **Videos.** Put them in zip files, sorted like `category/1. sign name/any name.mp4`. A clip's id is
   its path, with `~` instead of `/`.
2. **Movement points.** `node research/track-clips.mjs <zips> <points>`
   Add `--shoulders 3.8` when people stand far from the camera. It can be stopped and started again.
   With 2 graphics and 5 processor windows, a Core Ultra 5 225H follows about 40 images per second.
3. **Descriptions.** `node research/summarise.mjs <points> <descriptions>`
   The app's own code cuts the sign and describes it with 1536 numbers. It uses one processor core. To go faster,
   start it several times with `PORT=4187 PART=1/3`, `PORT=4188 PART=2/3` and so on.
4. **Who signs.** Make a JSON file with the person of every clip: `{ "<clip id>": "<category> 1" }`.
   The number counts the people in that category. If the dataset does not say who signs, adapt
   `sessions.mjs`. Without this file, the test results mean little.
5. **Names.** Copy `indian.json` and change the id, names, credit, language of the words and the signs.
6. **The pack.**
   `python research/make_pack.py <descriptions> <people.json> <signs.json> <phone descriptions> <name>.mysign <report.json>`
   This needs Python with numpy. `<phone descriptions>` are clips of another sign language, to check that the app
   does not speak for signs it does not know.
7. **Check.** `node research/check-pack.mjs <name>.mysign <descriptions> <signs.json>`, and
   `node research/play-clips.mjs <zips> <id> <clips.json>` to play videos as the camera of the real app. Do not skip
   this one: it shows problems that tests on stored points cannot show.

## The Belgian French pack

LSFB-ISOL already contains movement points, so steps 1 and 2 are not needed. Download the ten files of the
500-sign version into one folder and make an index of their contents with `lsfb_index.py`. Then:

```
python research/lsfb.py <tar files> <clips> 120 <points of other clips>
node research/summarise-many.mjs <clips> 0 1 2 3 4 5 6 7 8 9
python research/make_lsfb_pack.py choose <clips> research/french.json
RAISED=1 node research/summarise-many.mjs <clips> 0 1 2 3 4 5 6 7 8 9
python research/make_lsfb_pack.py make <clips> research/french.json belgian-french.mysign <report.json>
```

The words in `french.json` are the labels of the dataset with proper spelling. No signer has checked them yet.

## Measure

| Script | What it measures |
|---|---|
| `score-american.mjs` | American signs: accuracy per signer |
| `slower.mjs` | American signs on devices that see fewer images per second |
| `track-clips.mjs` with `--every 3` | The same, more exact: the tracker gets only every third image. Then use `score-american.mjs` |
| `track-clips.mjs` with `--shoulders 5` | Signers further away: the shoulders are a fifth of the picture's width |
| `play-clips.mjs` | The finished app, with real videos as its camera |
| `sureness.mjs`, `limits.mjs` | When the app should ask instead of speak |
| `make_pack.py`, `make_lsfb_pack.py` | A language pack: accuracy, limits, unknown signs |
| `look_alikes.py` | Which American signs look alike to the model (also needs `ai-edge-litert`) |
| `nearest.py` | Time warping with the nearest example, to compare with |

## What makes the test fair

- Every clip is tested by a layer that learned that sign from other sessions only.
- Limits are chosen on half of the people and signs and checked on the other half. For Belgian French, 10 people
  are used for nothing but the final test.
- "Unknown" signs are real signs that were hidden while learning.
- The clips are cut by the app's own code, not by hand.
