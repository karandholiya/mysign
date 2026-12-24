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
3. **Summaries.** `node research/summarise.mjs <points> <summaries>`
4. **Who signs.** Make a JSON file with the person of every clip: `{ "<clip id>": "<category> 1" }`.
   The number counts the people in that category. If the dataset does not say who signs, adapt
   `sessions.mjs`. Without this file, the test results mean little.
5. **Names.** Copy `indian.json` and change the id, names, credit, language of the words and the signs.
6. **The pack.**
   `python research/make_pack.py <summaries> <people.json> <signs.json> <phone summaries> <name>.mysign <report.json>`
   This needs Python with numpy. `<phone summaries>` are clips of another sign language, to check that the app
   does not speak for signs it does not know.
7. **Check.** `node research/check-pack.mjs <name>.mysign <summaries> <signs.json>`, and
   `node research/play-clips.mjs <zips> <id> <clip id>` to play a video as the camera of the real app.

## Measure

| Script | What it measures |
|---|---|
| `score-american.mjs` | American signs: accuracy per signer |
| `sureness.mjs`, `limits.mjs` | When the app should ask instead of speak |
| `make_pack.py` | A language pack: accuracy, limits, unknown signs |
| `nearest.py` | Time warping with the nearest example, to compare with |

## What makes the test fair

- Every clip is tested by a layer that learned that sign from other sessions only.
- Limits are chosen on half of the people and signs and checked on the other half.
- "Unknown" signs are real signs that were hidden while learning.
- The clips are cut by the app's own code, not by hand.
