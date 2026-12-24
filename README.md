# MySign

Sign to the camera. MySign shows the word in large letters and says it out loud. Free, open
source, and everything stays on your device.

**MySign is not a full translator, does not replace interpreters, and must not be used for
emergencies.**

> In development. Stages 1 and 2 of 9 are built: camera tracking, and 250 single signs of
> American Sign Language. It always shows its best guess, even for a movement that is not a sign;
> a "not sure" mode comes next. Indian and French sign languages are planned.

## Results so far

American Sign Language, measured with the app's own code on 365 real videos from the PopSign test
set (all 250 signs, 8 signers, 24 December 2026):

| | Result |
|---|---|
| Right word | 93.2% |
| Right word in the top 3 | 98.6% |
| Signs missed or counted twice | 0 of 365 |
| Lowest and highest signer | 80.3% and 100% |
| Time to recognise one sign | 37 ms (median, Core Ultra 5 225H) |

These are short videos of one sign each, not a live conversation, so expect lower results in daily
use. [research/](research/README.md) explains how to repeat the measurement.

## Limits

- It knows 250 single signs, one at a time. It does not understand sentences or grammar.
- The signs come from people who signed with one hand while holding a phone. Two-handed signing
  may be recognised less well.
- We do not know whether the model was trained on some of the people in our test clips. A new
  person may get lower results.
- Words are only spoken when the device has an English voice that works offline.

## Run it

You need [Node.js](https://nodejs.org) 22.12 or newer.

```
npm install
npm run build
npm run preview
```

Then open http://localhost:4173 in Chrome or Edge. The first build downloads the MediaPipe models
(about 17 MB) and the American sign model (11 MB).

| Command | What it does |
|---|---|
| `npm run dev` | Development server, updates as you edit |
| `npm test` | Logic tests |
| `npm run test:e2e` | Tests in Chrome, with a photo and a real signer as the camera (run `npm run build` first) |

See [LEARN.md](LEARN.md) for how it works and why.

## Credits

- Sign model: hoyso48, first place in Google's Isolated Sign Language Recognition competition (MIT)
- Test clips: PopSign ASL v1.0, Georgia Tech (CC BY 4.0). They are not part of this repository
- Tracking: MediaPipe. Running the sign model: LiteRT.js. Both by Google (Apache 2.0)

Full texts: [public/licences.txt](public/licences.txt).
