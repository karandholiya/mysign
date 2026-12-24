# LEARN.md

What we built, why, and how to explain it in an interview. One section per stage.

## Stage 1: Tracking

### What we built

The camera image becomes numbers: 21 points per hand, 33 for the body and 478 for the face.
Later stages only ever see these points, never the image.

```
camera ─┬─> hands model (graphics chip) ─┐
        ├─> body model  (processor)     ─┼─> assignHands ─> TrackedFrame ─> drawing, status
        └─> face model  (every 100 ms)  ─┘
```

| File | Job |
|---|---|
| `src/core/` | Plain logic, no camera or browser needed, so it is easy to test |
| `src/tracking/modelWorker.ts` | Runs one MediaPipe model in a background thread |
| `src/tracking/tracker.ts` | Combines the three models into one `TrackedFrame` |
| `src/tracking/CameraView.tsx` | Camera, drawing and error messages |
| `scripts/get-assets.mjs` | Downloads the models and checks their SHA-256 |

### Why we did it this way

**One thread per model.** Running the three models one after another took about 65 ms per
image, or 15 images per second. That is too slow for quick signs. Side by side they take about
36 ms, or 28 images per second (Core Ultra 5 225H, Intel graphics, 640 x 480, a still test photo).

**Left and right come from the body.** The hand model guesses left or right from the shape of
the hand and can swap them. The body model knows which wrist belongs to which arm, so
`assignHands` uses that, and falls back to the guess when the wrists are close together.

**Privacy is enforced, not only promised.** MediaPipe's README says that it sends usage metrics
to Google. Our Content Security Policy tells the browser that the page may only contact its own
address. A worker loaded from a file would *not* follow that policy, so ours start from a blob,
which inherits it. A browser test tries to send data from the page and from each worker, and
passes only if all four attempts are blocked.

**Known limit.** In our photo checks the face model found a face looking at the camera, but not a small
face turned sideways, and it cannot see behind a mask.

**Offline.** A service worker saves the app, engine and models (about 31 MB) on the first visit.
A test shuts the server down, reloads, and checks that tracking still works.

### Your turn: `isHandInFrame`

Open `src/core/isHandInFrame.ts`. The camera check uses it to warn when a hand leaves the frame.

1. Look at one point first. It is inside if `x` is at least `margin` and at most `1 - margin`.
   The same goes for `y`.
2. The hand is inside only if *every* point is. Arrays have a method called `every`.
3. Rename `_hand` and `_margin` to `hand` and `margin`. The `_` only means "not used yet".
4. In `isHandInFrame.test.ts`, change `describe.skip` to `describe` and run `npm test`.

When it works, the camera screen shows "Leaving the frame" as your hand reaches the edge.

### Interview questions

**1. Why save landmarks instead of video?**
Landmarks are small, contain no picture of the person or their room, and are already the input
that recognition needs. The cost is that anything the tracker misses is lost for good. They are
still personal data, because movement can be characteristic of a person, so they stay on the device.

**2. How did you make tracking faster?**
I measured each model on its own first. Hands took 31 ms, body 19 ms and face 21 ms, one after
another. I moved each to its own worker, gave the graphics chip to hands, and refreshed the face
only every 100 ms. The time per image became roughly that of the slowest model instead of the sum.

**3. How can you prove that no data leaves the device?**
A Content Security Policy with `connect-src 'self'` makes the browser refuse other addresses,
even if a library tries. An automated test attempts to send data from the page and every worker
and expects a policy violation. The limit: it protects against our code and libraries, not
against a harmful browser extension or a compromised computer.

## Stage 2: American signs

### What we built

A finished model for 250 American signs now runs in the browser, on the points from stage 1.

```
TrackedFrame ─> SignDetector ─> evenOut ─> toModelInput ─> sign model ─> rankSigns ─> word, voice
               (start and end)  (30 per s)  (543 points)   (own thread)  (chances)
```

| File | Job |
|---|---|
| `src/core/signDetector.ts` | Finds where a sign starts and ends: hands up, then hands down |
| `src/core/evenOut.ts` | Turns uneven camera timing into exactly 30 images per second |
| `src/recognition/signWorker.ts` | Runs the sign model in a background thread |
| `src/recognition/modelFile.ts` | Writes the length of the clip into the model file |
| `src/speech/voices.ts` | Chooses a voice that works offline |
| `research/` | Measures the app on real videos, with the app's own code |

### Why we did it this way

**A ready model instead of our own training.** It won Google's competition on these 250 signs and
has an MIT licence. Training something equal would need far more data and computing power.

**Even timing.** The model compares each image with the next one. The test videos have 30 images
per second, but a webcam changes speed with the light, so `evenOut` blends images to 30 per second.

**Changing the model file in memory.** LiteRT.js could not run a model whose input length varies.
We write the real length into the file, then load it. That takes about 30 ms per sign.

**Only offline voices.** Some browser voices send the text to a server. We only use voices marked
`localService`. Without one, the word is still shown.

### What we measured

365 real videos, all 250 signs, 8 signers: **93.2% right, 98.6% in the top 3**. The weakest signer
got 80.3% and the best 100%, so the average hides a lot. Many mistakes are look-alikes: aunt and
not, stairs and jump, wake and awake. Some wrong answers were confident (cheek as smile, 0.84), so
a simple limit on the score will not catch every mistake.

### Your turn: `distanceAdvice`

Open `src/core/distanceAdvice.ts`. It tells the signer to move closer or further back.

1. Return `null` if there is no body, or if `body[11]` or `body[12]` is missing.
2. The width is the distance between their `x` values. `Math.abs` makes it positive.
3. Compare the width with 0.12 and 0.6.
4. In `distanceAdvice.test.ts`, change `describe.skip` to `describe` and run `npm test`.

### Interview questions

**1. How does the app know when a sign starts and ends?**
It measures how high the wrists are, in shoulder widths, so distance does not matter. Hands above
the resting line start a sign. Hands down for 400 ms end it. Very short movements are ignored.

**2. How did you test it honestly?**
On real videos of people signing, cut by the same code that runs in the app. I report the number of
clips next to the result. I also say what I cannot know: the model may have seen some of these
people in training, so a new person may get lower results.

**3. Why can a softmax score of 0.9 still be wrong?**
Softmax divides 100% over the 250 known signs, so something always wins, even when you scratch your
nose. The score compares known signs with each other. It does not say "this is a sign I know".
That is why stage 3 adds a "not sure" mode.

## Stage 3: "Not sure" mode

### What we built

The model always has a best guess, even for a cough. `judge` decides whether that guess is good
enough to say aloud. If not, the app shows the three most likely words, and speaks only after you
choose one with a click or the keys 1, 2, 3. Escape means "none of these".

| File | Job |
|---|---|
| `src/core/judge.ts` | Speak, or ask? |
| `research/sureness.mjs` | Collects how sure the model is on known and unknown signs |
| `research/limits.mjs` | Chooses the limits and checks them on other people and other signs |

### Why we did it this way

**Two limits, not one.** A low *raw score* means "this looks like none of my signs". A low *chance*
means "this looks like several of them". A guess must pass both.

**Real unknown movements.** Indian signs are perfect for this test: real signing that the American
model never learned. Nothing had to be invented.

**A question is better than a wrong word.** When choosing the limits, one wrong word costs as much
as three right ones.

### What we measured

365 American clips and 303 clips of 187 Indian signs. The limits were chosen on half of the people and signs and
checked on the other half, then the other way round:

| | Without limits | With limits |
|---|---|---|
| Right word spoken | 93.2% | 68.8% |
| Wrong word spoken | 6.8% | 0.0% |
| Asks, and the right word is one of the three | – | 29.9% |
| Unknown sign spoken anyway | 99.7% | 5.3% |

So the app asks more often, but it hardly ever says something you did not sign. The result differs
a lot per group: one half got 85.2% right words, the other half 48.1%. The app itself uses limits
chosen on all clips (score 7.6, chance 0.5).

### Your turn: `lookAlikes`

Open `src/core/lookAlikes.ts`. It tells whether the app is in doubt because two signs look alike.

1. Return `null` if there are fewer than two guesses.
2. Take the chances of the first two. `guesses[0]` may be missing, so check it first.
3. They look alike when the difference is below 0.15 *and* the sum is at least 0.5.
4. In `lookAlikes.test.ts`, change `describe.skip` to `describe` and run `npm test`.

When it works, the question changes to "These signs look alike. Which one is it?".

### Interview questions

**1. What is out-of-distribution input, and how do you handle it?**
Input that is unlike anything in the training data. A classifier must still pick one of its
classes, so its answer means nothing there. I use the raw score to notice it, and then ask.

**2. Why did you test the limits on other people than you chose them on?**
Limits fitted to a group always look good on that same group. Other people show what a new user
will get. In my case it revealed a big difference between the two halves.

**3. Precision or recall: which matters more here?**
Precision. The app speaks for a person, so a wrong word can embarrass or mislead. A missed word
only costs a click. That is why I accepted fewer automatic answers for almost no wrong ones.

## Stage 6: Conversation

(Stages 4 and 5, Indian and French signs, were still being prepared when this was built.)

### What we built

The Conversation screen works in both directions. You sign, and MySign speaks. The other person
speaks, and their words appear in large letters.

| File | Job |
|---|---|
| `src/captions/speechRecognition.ts` | Finds speech recognition that runs on this device |
| `src/captions/useCaptions.ts` | Installs, starts, pauses and restarts it |
| `src/core/captionLog.ts` | Turns its results into lines of text |
| `src/signer/Signer.tsx` | Camera and words, shared with the Talk screen |

### Why we did it this way

**The browser's own speech recognition.** Recent versions of Chrome can turn speech into text on
the device. It is free, needs no model from us, and speaks many languages. The browser downloads
the language once, after you press a button.

**Never by accident online.** Older browsers have the same feature, but send the sound to a
server. They would silently ignore our wish to stay local. So we first check that the browser
*knows* the `processLocally` setting. If not, captions are switched off.

**It must not hear itself.** While MySign speaks, listening pauses. Otherwise its own voice would
appear as if the other person had said it.

**A bug that a test found.** The screen went blank at the second caption. In React, whatever an
effect returns is called as a clean-up function. Our effect returned the result of
`scrollIntoView`, and in recent Chrome that is a promise, not a function.

### What is not tested

The tests use a pretend speech recognition, because a test has nobody who speaks. How well the
real one understands people must be tried by hand.

### Your turn: `isQuestion`

Open `src/core/isQuestion.ts`. It marks questions, so the reader knows an answer is expected.

1. Clean the line first: `trim()` removes spaces, `toLowerCase()` removes capital letters.
2. `endsWith('?')` answers the first rule.
3. For the second rule, split the line into words and look at the first one. A list has a method
   called `includes`.
4. Watch out for "however," and for a comma after a word.
5. In `isQuestion.test.ts`, change `describe.skip` to `describe` and run `npm test`.

### Interview questions

**1. What is feature detection, and why not check the browser's name?**
You ask whether a feature exists instead of guessing from the browser. Names change and lie. Here
it also protects privacy: only browsers that know `processLocally` can keep the sound local.

**2. How do you test something that needs a person speaking?**
I replace the browser's class with a pretend one that the test controls. That checks my logic:
installing, pausing, restarting, showing text. It does not check the quality of the recognition,
and I say so.

**3. Why split the caption logic from the React hook?**
`addResults` is a pure function: the same input gives the same output, without a browser. It can be
tested in a millisecond. The hook only deals with starting, stopping and errors.
