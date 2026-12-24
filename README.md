# MySign

Sign to the camera. MySign shows the word in large letters and says it out loud. Free, open
source, and everything stays on your device.

**MySign is not a full translator, does not replace interpreters, and must not be used for
emergencies.**

> In development. Built so far: camera tracking, 250 single signs of American Sign Language, a
> "not sure" mode, and captions for the other person. Indian Sign Language is being added.

## Results so far

American Sign Language, measured with the app's own code on 365 real videos from the PopSign test
set (all 250 signs, 8 signers, 24 December 2026):

| | Result |
|---|---|
| The model's best guess is right | 93.2% |
| The right word is in the top 3 | 98.6% |
| Lowest and highest signer | 80.3% and 100% |
| Signs missed or counted twice | 0 of 365 |
| Time to recognise one sign | 37 ms (median, Core Ultra 5 225H) |

The app does not always say its best guess. When it is not sure, it shows three words and waits.
Checked with limits that were chosen on other people and other signs:

| | Result |
|---|---|
| Says the right word by itself | 68.8% |
| Says a wrong word | 0.0% (0 of 365) |
| Asks, with the right word among the three | 29.9% |
| Speaks although the sign is unknown | 5.3% (303 clips of 187 Indian signs) |

These are short videos of one sign each, not a live conversation, so expect lower results in daily
use. [research/](research/README.md) explains how to repeat the measurement.

## Limits

- It knows 250 single signs, one at a time. It does not understand sentences or grammar.
- The signs come from people who signed with one hand while holding a phone. Two-handed signing
  may be recognised less well.
- We do not know whether the model was trained on some of the people in our test clips. A new
  person may get lower results.
- Captions need a recent Chrome on a computer. The browser downloads the language once.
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
