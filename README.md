# MySign

Sign to the camera. MySign shows the word in large letters and says it out loud. In a conversation,
it also shows what the other person says. Free, open source, and everything stays on your device.

**MySign is not a full translator, does not replace interpreters, and must not be used for
emergencies.**

| Talk | Not sure? It asks |
|---|---|
| ![A recognised word in large letters](docs/talk.png) | ![Three possible words to choose from](docs/not-sure.png) |

| Sign languages | Test |
|---|---|
| ![Choosing a sign language](docs/languages.png) | ![Test results](docs/test.png) |

| Show it large, for the person opposite you |
|---|
| ![The word on the whole screen](docs/large.png) |

The pictures show only the points that MySign follows, not the person.

## What it does

- **Talk:** recognises 250 signs of American Sign Language, 262 signs of Indian Sign Language and 150 words
  of French Belgian Sign Language (LSFB). It shows the word and speaks it. A wrong word can be changed with
  one tap, and the words can fill the screen for the person opposite you
- **Zoom:** when you sit far away, it follows only the part of the picture around you
- **Not sure:** shows the three most likely words and speaks only after you choose
- **Conversation:** the other person's speech becomes large captions, on the device
- **Sign languages:** choose, search the signs, and add other languages from a file
- **Test:** measure how well it works for you
- In English and French, with keyboard control, on computers and phones. It works offline after the
  first visit, which saves about 56 MB on your device

## Results

Measured from 24 to 26 December 2026 with the app's own code, on recordings of real signers. Indian was tested on
recording sessions that it had not learned from, and Belgian French on people that it had not learned from.

| | American | Indian | Belgian French |
|---|---|---|---|
| Clips, words | 365, 250 | 4,284, 262 | 2,554, 150 |
| People | 8 signers | 89 recording sessions | 10 signers |
| Best guess is right | 93.4% | 87.8% | 60.5% |
| Right word is in the top 3 | 98.6% | 95.9% | 80.2% |
| Lowest and highest person or session | 82.0% and 100% | 59.4% and 100% | 37.0% and 71.3% |

The app does not always say its best guess. When it is not sure, it asks:

| | American | Indian | Belgian French |
|---|---|---|---|
| Says the right word by itself | 71.8% | 46.7% | 24.4% |
| Says a wrong word | 0.5% | 0.8% | 1.7% |
| Asks, with the right word among the three | 26.3% | 48.6% | 54.4% |
| Asks, but the right word is missing | 1.4% | 3.8% | 19.4% |
| Speaks although the sign is unknown | 5.3% | 5.1% | 4.1% |

The finished app was also tested with videos as its camera, 24 for each language. For American signs, three videos of each
of the eight signers, it said the right word 11 times, offered it among the three 12 times, and once offered only wrong
words. It said no wrong word by itself. For Indian signs it was 18 and 6 times, but the app had learned from those 24
videos, so that only shows that everything works together.

Belgian French is harder because those signs were cut out of fast, natural conversations. See it as an experiment.

Slow devices see fewer images per second. With 15 instead of 30, the best guess for American signs is still right in
92.6%, and with 10 in 90.4%. Below 7, or after a pause of half a second, the app says that the device cannot keep up.
Recognising a sign takes 37 ms (median, Core Ultra 5 225H).

For Indian signs, the plan's first method, time warping with the nearest example, got 54.3% on the same videos.
[research/](research/README.md) explains how to repeat all this.

## Limits

- **Single words only.** It does not understand sentences or the grammar of a sign language.
- **Expect lower results in daily use.** These are clean videos of one sign each. Nobody has tested the app
  with deaf signers in real conversations yet.
- **Few people.** The Indian videos were made in one school in Chennai, and signs differ between
  regions. The dataset does not say who signs, so one person may appear in several sessions. A few settings were
  chosen on the same videos, so the Indian results can be slightly too good.
- **Belgian French is not the sign language of France (LSF).** The app adds the raising and lowering of the hands
  to these clips by calculation, so real use can differ from the test.
- **American:** learned from people who signed with one hand while holding a phone. It is not known
  whether the model was trained on some of the people in this test.
- **Some signs look the same** to the app, for example “cold” and “winter”, “dress” and “clothing”, “man” and “male”.
- **Captions** need a recent Chrome on a computer. The browser downloads the spoken language once. Their
  quality has not been measured.
- **Voice** needs a voice on the device that works offline. Otherwise words are only shown.
- **Phones:** the public link was tested in a phone-sized window on a computer, not on a real phone yet. A browser with only MySign open
  used about 1.3 GB of memory, so it may be too much for a small phone.
- **Distance.** With 60 Indian clips, 87% were right from very far away up to near the normal distance, where it was 92%.
  Those are clean videos, and a real webcam can do worse. Very close, only 68% were right, so the app then asks you to
  move back.

## Privacy

There is no account and no tracking. GitHub Pages only delivers the app's files, and like every website
it sees your internet address then. The camera and the microphone stay on your device: pictures become
points in memory and are thrown away at once. Nothing you sign or say is saved. The browser itself blocks
every connection to another address, and a test checks that.

## How it works

```
camera ─> MediaPipe: hands, body, face ─> start and end of a sign ─> sign model ─> sure? ─> word, voice
          (3 threads)                     (hands up, hands down)     (own thread)    │
                                                                          │          └─ no: ask
                                                                          └─> layer of a language pack
```

One model serves all languages. It turns a movement into 1152 numbers, and 384 more describe where the hands are
and which shape they have. A language pack is a small file (1.2 to 1.5 MB) that compares those numbers with the signs
of one language.

| Folder | What is in it |
|---|---|
| `src/core/` | Plain logic with tests, no browser needed |
| `src/tracking/`, `src/recognition/` | Camera, trackers and the sign model |
| `src/languages/` | Language packs |
| `src/screens/`, `src/signer/`, `src/captions/`, `src/speech/` | What you see and hear |
| `research/` | Learning new languages and measuring results |

Built with TypeScript, React, Vite, MediaPipe and LiteRT.js. [LEARN.md](LEARN.md) explains every step and why.

## Try it

Open **https://karandholiya.github.io/mysign/** in Chrome or Edge. The first visit loads about 56 MB. After
that it also works offline, and the browser menu can add it to the home screen of a phone.

## Run it yourself

You need [Node.js](https://nodejs.org) 22.12 or newer.

```
git clone https://github.com/karandholiya/mysign.git
cd mysign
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
| `npm run exercise isHandInFrame` | Checks one of the eight optional exercises, see [LEARN.md](LEARN.md) |
| `npm run test:e2e` | Tests in Chrome, with a photo and real signers as the camera (run `npm run build` first) |

## Add another sign language

You need videos of single signs from several people, and a licence that allows this use. Then follow
[research/README.md](research/README.md#make-a-language-pack). The result is one `.mysign` file, which anyone
can open on the Sign languages screen.

## Credits

- Sign model: hoyso48, first place in Google's Isolated Sign Language Recognition competition (MIT)
- Indian signs: INCLUDE by Sridhar, Ganesan, Kumar and Khapra, signed by deaf students of St. Louis
  School for the Deaf, Chennai ([CC BY 4.0](https://zenodo.org/records/4010759)). MySign contains what was learned from the
  videos, not the videos
- Belgian French signs: LSFB-ISOL by Fink, Frénay, Meurant and Cleve, University of Namur
  ([CC BY-NC-SA 4.0](https://huggingface.co/datasets/ppoitier/lsfb-isol)). **The file `belgian-french.mysign` has the same
  licence: no commercial use.** Everything else works without it
- American test videos: PopSign ASL v1.0, Georgia Tech (CC BY 4.0)
- Tracking: MediaPipe. Running the sign model: LiteRT.js. Both by Google (Apache 2.0)

The code of MySign is free to use under the [MIT licence](LICENSE). Licences of everything else:
[public/licences.txt](public/licences.txt).
