# LEARN.md

What we built, why, and how to explain it in an interview. One section per stage.

Most stages have a small exercise in `exercises/`. They are optional: the app has its own finished version in
`src/core/`. Try yours first, then compare.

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

Open `exercises/isHandInFrame.ts`. The camera check uses it to warn when a hand leaves the frame.

1. Look at one point first. It is inside if `x` is at least `margin` and at most `1 - margin`.
   The same goes for `y`.
2. The hand is inside only if *every* point is. Arrays have a method called `every`.
3. Rename `_hand` and `_margin` to `hand` and `margin`. The `_` only means "not used yet".
4. Run `npm run exercise isHandInFrame` to check your work.

In the app, the camera screen shows "Leaving the frame" as your hand reaches the edge.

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

Open `exercises/distanceAdvice.ts`. It tells the signer to move closer or further back.

1. Return `null` if there is no body, or if `body[11]` or `body[12]` is missing.
2. The width is the distance between their `x` values. `Math.abs` makes it positive.
3. Compare the width with 0.12 and 0.6.
4. Run `npm run exercise distanceAdvice` to check your work.

The app itself uses limits that we measured later, see stage 10.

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

Open `exercises/lookAlikes.ts`. It tells whether the app is in doubt because two signs look alike.

1. Return `null` if there are fewer than two guesses.
2. Take the chances of the first two. `guesses[0]` may be missing, so check it first.
3. They look alike when the difference is below 0.15 *and* the sum is at least 0.5.
4. Run `npm run exercise lookAlikes` to check your work.

In the app, the question changes to "These signs look alike. Which one is it?".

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

## Stage 4: Indian signs

### What we built

262 Indian signs, on top of the same model that knows American signs.

```
real videos ─> tracking ─> American model ─> summary (1152 numbers) ─> Indian layer ─> word
4,284, once  (stage 1)   (not changed)    of the movement           (0.7 MB)
```

This section describes the first version. Stage 10 improved it.

| File | Job |
|---|---|
| `src/core/layer.ts` | Compares a movement with every sign of the language |
| `research/track-clips.mjs` | Turns videos into movement points |
| `research/sessions.mjs` | Finds out which clips were recorded together |
| `research/make_pack.py` | Learns the layer, tests it fairly and writes the pack |
| `research/nearest.py` | The simple method, to compare with |

### Why we did it this way

**Transfer learning.** 4,284 videos for 262 signs is about 16 per sign, far too few to train a
large model. But a model that can tell American signs apart has already learned what matters in a
movement: hand shape, place, direction. Just before its last step it describes every movement with
1152 numbers. We keep all of that and learn only a new last step.

**A layer without training steps.** The method is called linear discriminant analysis. It looks at
the average of every sign, and at how much people vary around that average. Then it keeps the 128
directions in which signs differ most and people least. It takes a second and has little to tune.

**It had to beat the simple method.** Our plan was to start with dynamic time warping and the
nearest example, and to use something else only if a test shows it is better. On the same clips,
tested in the same way:

| | Right | In the top 3 |
|---|---|---|
| Time warping + nearest example | 54.3% | 71.9% |
| American model + Indian layer | 84.2% | 94.3% |

**A fair test needs other people.** The dataset does not say who signs in which video. The camera
numbered its files, so clips that were filmed one after another belong to one session. Every clip is
tested by a layer that never saw that session. Without this, the test would mostly measure whether
the app knows the same person in the same shirt.

### What we measured

4,284 videos in 89 sessions. The best guess is right in 84.2% and the right word is in the top 3
in 94.3%. The lowest session got 54.2%, the highest 100.0%. More people help a lot: signs that
the layer could learn from only one other session got 77.4%.

Some mistakes cannot be solved by a better model: “cold” and “winter”, “dress” and “clothing”, “man” and “male” look the same
in these videos.

With the "not sure" mode, limits chosen on half of the people and signs, and checked on the other half:

| | Result |
|---|---|
| Says the right word by itself | 43.9% |
| Says a wrong word | 0.9% |
| Asks, with the right word among the three | 49.8% |
| Asks, but the right word is missing | 5.4% |
| Speaks although the sign is unknown | 5.1% |

For the last row we hid a quarter of the signs from the layer and then showed them to it.

### Your turn: `similarity`

Open `exercises/similarity.ts`. The Languages screen uses it to warn about signs that look alike.

1. Go through both lists at once with a `for` loop. Keep three sums: `a` times `b`, `a` times `a`,
   and `b` times `b`.
2. If the second or third sum is 0, return 0.
3. Otherwise return the first sum divided by `Math.sqrt` of the second and of the third.
4. Run `npm run exercise similarity` to check your work.

To see it in the app, choose Indian Sign Language on the Languages screen. Some signs show which other
sign they look like.

### Interview questions

**1. What is transfer learning, and why did it work here?**
You reuse what a model learned from one task for another. Hands, faces and movement are the same in
every sign language; only the meaning differs. So the general part of the American model could stay,
and only the last step had to be learned again from a few videos per sign.

**2. How can a test result be too good to be true?**
When the test contains what the model has already seen. If one person signs "hello" four times and
three of them are used for learning, the fourth is easy. I tested only on sessions that were left out.
One weakness remains and I say so: the same person may have come back in other clothes.

**3. You did not use a neural network for the last step. Why?**
With 16 examples per sign, a large new network would mostly learn them by heart. This method has few
choices to get wrong. In stage 5, with 15,000 clips, further training did help: 3 points more.

## Stage 5: Belgian French signs

### What we built

150 French words from LSFB, the sign language of French-speaking Belgium. **This is not LSF, the sign
language of France.** They are related, but many signs differ. For LSF, we found no free dataset with enough people.

| File | Job |
|---|---|
| `research/lsfb.py` | Reads the dataset and brings its points into our format |
| `research/raise.ts` | Adds hands that come up before a sign and go down after it |
| `research/make_lsfb_pack.py` | Chooses the words, learns the layer and tests it |
| `src/core/layer.ts` | Now allows several signs for one word |

### Why we did it this way

**No video needed.** The dataset already contains MediaPipe points. Only the nose was missing, and it can be
calculated from the eyes and lips.

**Real conversations are hard.** The Indian videos show one clear sign at a time. These signs were cut out of
conversations: they last about a quarter of a second, and each one blends into the next. With all 416 words, the
best guess was right in only 37.4%. So the app gets the 150 words that it knows best. Everyday words had a small
advantage, but "merci" was still left out: the app would have recognised it only once in five times.

**Learn from what the app will see.** In a conversation the hands stay up. In our app they come up before every sign
and go down after it. So we added that movement to the clips, with a different speed each time. Tested on
clips with this movement, that raised the right answers from 52.8% to 64.0%.

**One word, several signs.** People sign some words in different ways. Each way has its own place in the
layer, and the word gets the score of the best one.

### What we measured

Three groups of people, and nobody is in two of them: 69 to learn from, 20 to choose words and limits, and
10 for the final test. The final version also learned from the second group. I ran the final test three times, because
the app got new rules in stage 10, for very short signs and for low hands. I chose nothing with the results. The first
time, 61.2% were right.

| 2,554 clips of 10 new people | Result |
|---|---|
| Best guess is right | 60.5% |
| Right word is in the top 3 | 80.2% |
| Lowest and highest person | 37.0% and 71.3% |
| Says the right word by itself | 24.4% |
| Says a wrong word | 1.7% |
| Asks, with the right word among the three | 54.4% |
| Asks, but the right word is missing | 19.4% |
| Speaks although the word is unknown | 4.1% |

The raising and lowering of the hands was calculated, not filmed. So these numbers are a good sign, but not yet proof.

### Your turn: `waysToSign`

Open `exercises/waysToSign.ts`. The Languages screen uses it to show "2 ways to sign it".

1. Make an empty list: `const ways: number[] = []`.
2. Go through `belongsTo` with a `for (const word of ...)` loop.
3. Add 1 to `ways[word]`. The first time it is still empty, so use `(ways[word] ?? 0) + 1`.
4. Return `ways`. Run `npm run exercise waysToSign` to check your work.

### Interview questions

**1. Why three groups of people, and not two?**
If I choose the words and limits with the same people that I report on, I choose what happens to work for
them. The third group was not used for any choice, so its result is honest.

**2. Your test data was good, but the app would have failed. Why?**
The clips did not look like what the app sees. The hands were already up. This is called a domain gap. I found it by
comparing how the clips and the app cut a sign, and closed it by changing the clips, not the test result.

**3. What does the licence of a dataset mean for the app?**
LSFB is CC BY-NC-SA 4.0: give credit, no commercial use, and share under the same licence. So this language pack has
that licence too, while the code stays MIT. Because every language is a separate file, someone who wants to
sell the app can simply leave this one out.

## Stage 6: Conversation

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

Open `exercises/isQuestion.ts`. It marks questions, so the reader knows an answer is expected.

1. Clean the line first: `trim()` removes spaces, `toLowerCase()` removes capital letters.
2. `endsWith('?')` answers the first rule.
3. For the second rule, split the line into words and look at the first one. A list has a method
   called `includes`.
4. Watch out for "however," and for a comma after a word.
5. Run `npm run exercise isQuestion` to check your work.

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

## Stage 7: Language packs

### What we built

A language is now one small file, `indian.mysign`, with the names of the signs, the limits, the
credits and the layer. On the Languages screen you can choose a language, search its signs, save it
as a file and add a file that somebody else made.

| File | Job |
|---|---|
| `src/languages/pack.ts` | Writes and reads the file, and checks everything in it |
| `src/languages/savedPacks.ts` | Keeps added packs in IndexedDB |
| `src/languages/SignLanguages.tsx` | Tells every screen which language is in use |
| `src/screens/Languages.tsx` | Choose, search, save, add, remove |

### Why we did it this way

**A new language without new code.** The large model stays the same for every language. That is why a
pack is about 1.4 MB instead of 11 MB, and why a school or a deaf association could make its own.

**Text and numbers in one file.** The description is JSON, easy to read and extend. The layer is
360,000 numbers. As text they would be about four times larger and slower to read.

**Never trust a file.** A pack can come from anyone. We check the first bytes, the sizes, every
number and every text before we use it. A pack contains data only, never code.

### Your turn: `simplify`

Open `exercises/simplify.ts`. The search uses it, so that "ete" finds "Été".

1. `toLowerCase()` makes the letters small.
2. `normalize('NFD')` splits "é" into "e" and a loose accent. Remove the loose accents with
   `replace(/\p{Diacritic}/gu, '')`.
3. `trim()` removes the spaces around the text. `replace(/\s+/g, ' ')` turns many spaces into one.
4. Run `npm run exercise simplify` to check your work.

### Interview questions

**1. Why IndexedDB and not localStorage?**
localStorage holds only text, about 5 MB, and stops the page while it reads. IndexedDB stores
binary files of any reasonable size and works in the background. The chosen language is one short
word, so that one does live in localStorage.

**2. How do you read a file from an unknown source safely?**
Assume it is wrong until every check has passed: is it our format, do the sizes fit, are all numbers
finite, are texts short and really text? React shows texts as text, so a sign named `<script>` does
nothing. The tests include damaged and made-up files.

**3. What happens when the shared model changes?**
Old packs would no longer fit, because the numbers would mean something else. The file starts
with `MYSIGN01`. With a new model that becomes 02, and the app can refuse an old pack with a clear message
instead of giving wrong answers.

## Stage 8: Test page

### What we built

You sign ten words, then make five movements that are not signs. The app counts what it would have
said. You can save the result as a file. Only words and counts are saved, no movement and no video.

| File | Job |
|---|---|
| `src/core/testScore.ts` | Puts every attempt in one of five groups |
| `src/screens/TestPage.tsx` | The test itself |
| `src/signer/SignCamera.tsx` | Camera and recognition, shared with Talk and Conversation |

### Why we did it this way

**Not one number.** "80% accurate" hides what matters. Saying a wrong word is worse than asking, so
the page counts both separately. It also counts how often the app speaks when you did not sign.

**The same code as the real screens.** Test, Talk and Conversation share one camera component and the
same `judge`. A test with its own copy could pass while the real screen fails.

### Your turn: `marginOfError`

Open `exercises/marginOfError.ts`. It shows how much a small test can be off.

1. If `total` is 0, return `null`.
2. `p` is `count / total`.
3. Return `1.96 * Math.sqrt((p * (1 - p)) / total)`.
4. Run `npm run exercise marginOfError` to check your work.

The app itself uses a better formula, the "Wilson interval" (`src/core/likelyRange.ts`). For 10 of 10, the simple
one would say "± 0%", as if we were certain.

### Interview questions

**1. Your app gets 7 of 10 right. What can you say about it?**
Little. The real share is probably somewhere between 40% and 90%. For ± 5% you need more than 300
attempts, and they should come from different people.

**2. Why test movements that are not signs?**
People scratch their nose between signs. If the app speaks then, it is useless, whatever its accuracy
on real signs. Tests with only valid input miss this kind of mistake.

**3. How would you test it with real users?**
Ask fluent deaf signers, in their own room with their own camera, and pay them for their time. Compare per person,
not only the average. And ask what bothers them: numbers do not show that.

## Stage 9: Design and accessibility

### What we built

One calm design for all screens, checked automatically: every screen, in both languages, on a phone and
on a laptop, against the accessibility rules of axe-core.

### Why we did it this way

**Every sound can be seen.** While the voice speaks, waves move on the screen. If no voice works
offline, the app says so instead of staying silent.

**Colour is never the only signal.** A right answer in the test has a tick and a wrong one a cross.

**Everything works with the keyboard.** The three words of a question are the keys 1, 2 and 3.

### Interview questions

**1. What can an automatic accessibility test find, and what not?**
Missing labels, low contrast, a wrong order of headings. It cannot tell whether a text is clear or
whether the app is useful to a deaf person. For that you need people.

**2. How did you support two languages?**
All texts live in one file per language, and TypeScript refuses to build if a text is missing. Words
that are spoken or signed carry a `lang` attribute, so a screen reader pronounces them correctly.

**3. What would you do next?**
Test with deaf signers before anything else. Then more languages from datasets with a clear licence, and whole
sentences, which need a different kind of model, because sign languages have their own grammar.

## Stage 10: Better recognition and everyday use

### What we built

The app now also looks at where the hands are and which shape they have. On the same 4,284 Indian
videos, tested in the same way:

| Indian signs | Stage 4 | Now |
|---|---|---|
| Best guess is right | 84.2% | 87.8% |
| Right word is in the top 3 | 94.3% | 95.9% |
| Says the right word by itself | 43.9% | 46.7% |
| Says a wrong word | 0.9% | 0.8% |
| Speaks for an American sign, which it should not know | 7.4% | 4.1% |

On the Talk screen, **Wrong word?** shows the next best words, and **Show it large** fills the screen
for the person opposite you. The words can be turned around when the phone lies on a table.

| File | Job |
|---|---|
| `src/core/movement.ts` | Describes places and shapes of both hands with 384 numbers |
| `src/core/mirror.ts` | Turns a sign around, as if the other hand had made it |
| `src/core/assignHands.ts` | Now leaves out faces that were taken for hands |
| `src/core/zoom.ts` | Chooses the part of the picture for the hand and face models |
| `src/core/lowHands.ts` | Leaves out hands that are lower than a webcam on a desk would show |
| `src/core/distanceAdvice.ts`, `leftThePicture.ts` | Notice when you are too far away, too close, or partly outside |
| `src/tracking/hands.ts` | Starts the hands on the main processor and moves them to the graphics chip |
| `src/signer/LargePhrase.tsx` | The full-screen words |

### Why we did it this way

**The model has blind spots.** It learned from people who signed with one hand while holding a phone.
Many Indian signs need two hands. So we add our own description: at 12 moments, for both hands, the place of the wrist
seen from the shoulders, and the place of seven finger points seen from the wrist. Distances count in shoulder widths,
so it does not matter where you stand.

**Turning instead of learning twice.** First we showed the layer every sign twice, the second time mirrored.
With places of the hands that made it worse: the right hand was sometimes left, and the layer had to
allow for both. Now the app turns a sign around when the left hand does most of the work. In the test, clips
where the left hand did more got 86.8%, the others 88.2%. But only 20 clips were clearly left-handed. That is too few to
promise that it works as well for left-handed signers.

**A face is not a hand.** One browser test failed only sometimes. I did not just run it again, but wrote down
what the tracker saw in every image. It had taken the man's face for a hand! That "hand" never went down, so the app
waited, and then asked about words like "arm" or "police". Now a hand must belong to an arm: something that lies
completely in the face, while both wrists are somewhere else, is left out. After that, the app found every
repetition of the sign, and the right word was among the three each time.

In the 365 American videos the false hand appeared 279 times. 89% of them came from only two of the eight signers,
both men with a beard. The average had hidden that.

**Silence is the worst answer.** The stored test found a sign in all 365 American videos. Then I played some of them
into the finished app as its camera, and a quick signer got no answer at all. Two reasons:

- His hand was visible for only 0.2 seconds, and the app ignored everything below 0.3. A busy laptop made it worse: it saw
  the hand in only two images, 0.125 seconds apart. The hand really came up somewhere between the last image without it and
  the first image with it. So now we count from the last image without it, and the limit is 0.18 seconds.
- My rule for faces was too strict. In "sleep", a real hand covers the face, and the rule removed most of it. Now a
  hand in the face counts as real when the body model sees a raised arm nearby that has no other hand.

And why had the test not noticed? When the app found no sign in a video, my test quietly used the whole video instead. For
French, that hid 95 of 21,022 clips. With the new rules, 4 are left. A test must count a missing answer as wrong, and somebody must try the real app.

Then I looked for other places where the app could be silent. When a model stopped, the picture froze, or the app said
"Finding the word…" forever. Now every question to a model has a time limit of 15 seconds. After that, the app says what is
wrong, and **Try again** starts fresh models. Two browser tests break a model on purpose to check this.

**Test the test.** At the end I played 48 videos into the finished app, 24 American and 24 Indian. One American sign got no
answer, although the stored test was 92% sure of it. This time the app was right. Before and after every sign, my test shows
a picture of the person at rest. In this video, that picture had a blurred raised hand, so for the app the sign never ended.
Now the test looks at five images instead of one. Then I played all 48 again, not only the one that had failed. Repeating
only the failures makes every result look better than it is.

After the zoom (see below), I played all of them once more:

| 24 videos each | American, before the zoom | American, final | Indian, before the zoom | Indian, final |
|---|---|---|---|---|
| Says the right word | 14 | 11 | 17 | 18 |
| Asks, with the right word among the three | 9 | 12 | 7 | 6 |
| Asks, but the right word is missing | 0 | 1 | 0 | 0 |
| Says a wrong word | 1 | 0 | 0 | 0 |

The final version asks a little more often for American signs. With 24 videos, I cannot tell if that is the zoom or chance:
the same video does not always get the same answer, probably because the app never catches exactly the same images twice.
"Food" was asked about in the first round, became "kiss" in the second, and was asked about again in the third. The Indian
videos are among those that the app learned from, so those columns say little about new signers.

**0.0% was too good to be true.** In stage 3, the test found no wrong American word at all. I repeated it with 700
unknown signs instead of 303, and then it said a wrong word in 1.1%. When something did not happen in 365 clips, it can
still happen in the next 365. The limits for American signs changed a little too (score 7.8, chance 0.5).

**Say it when the device is too slow.** Below 7 images per second, whole signs get lost. Before, the app was simply
silent, and you could not know why. In our test, 93.4% of the American signs were right with 30 images per second,
92.6% with 15, 90.4% with 10 and 88.2% with 7.5. For this we left images out after the tracking. But a tracker also
follows a hand worse when it sees fewer images. So we checked with 120 clips that were really tracked with fewer images:
95.0% with 30, 94.2% with 15, 90.8% with 10 and 90.0% with 7.5. That is about the same loss.

The average can hide a problem here too. One pause of a second swallows a whole sign, although the average speed stays
fine. So the message now also appears for 5 seconds after any pause of half a second or more.

**Never wait forever.** In 2 of 30 test starts with several browsers at once, the hand model on the graphics chip
never answered, without an error. We do not know why. Now the hands start on the main processor and move over when the
graphics chip is ready. If the chip stops later, they move back.

**"Ready" must be true.** That change made the camera appear after about 3 seconds instead of 7, and I was happy with it.
Then one video failed in the real app, although the stored test was 92% sure of it. A log of every image showed why: while
the graphics chip gets ready, the browser stops all work with images, for up to 1.65 seconds at a time. The app already said
"Ready", and signs made in those moments were lost. Now it says "Almost ready…" until this is over. After "Ready", the
longest pause in four starts was 0.17 seconds.

**Watch the memory.** A camera app can collect memory without anybody noticing in short tests. We left it open for 8
minutes, with a person signing all the time. It stayed between 1.2 and 1.35 GB for the whole browser.

**Distance matters more than we thought.** We showed the app 60 Indian clips at other sizes. The size is the width of
the shoulders, as a share of the picture's width:

| Shoulders | 0.07 | 0.10 | 0.14 | 0.20 | 0.23 | 0.26 | 0.33 | 0.40 | 0.45 | 0.60 |
|---|---|---|---|---|---|---|---|---|---|---|
| Best guess is right | 2% | 8% | 32% | 42% | 77% | 87% | 85% | 80% | 68% | 35% |

So the app asked you to come closer below 0.23, and to move back above 0.40. Our first limits were guesses, and they were
wrong twice. The second one, 0.20, came from tests at 0.14 and 0.26 only. A test at the limit itself showed that it
was still too low. One good thing: in none of these tests was the app sure of a wrong word. It just became less sure.

**Solve the problem instead of warning about it.** Why was far away so bad? I was sure that I knew: the hand model shrinks
every picture to about 200 pixels, so the hand of somebody far away is only a few pixels wide. So I built a zoom. The body
model finds people at any distance, and the hand and face models now get only the part of the picture around the person.
With a wide cut-out, like the picture of a webcam, the results jumped up at once.

Then a browser test failed. In its photo, a man holds one hand next to his hip, and my cut-out ended above it. I made the
cut-out square, "which loses nothing". But I measured again, and most of the improvement was gone! Now the app saw hands
that rest in the lap or hang down, and took them for a part of the sign. The Indian signs were learned from pictures that
end above them. So small hands were only half of the problem. The other half was seeing too much. Now hands that are lower
than a webcam would show do not count. The same 60 clips:

| Best guess is right | 0.07 | 0.10 | 0.14 | 0.20 | 0.23 | 0.26 |
|---|---|---|---|---|---|---|
| Before | 2% | 8% | 32% | 42% | 77% | 87% |
| Only the rule for low hands | – | 10% | – | 58% | 80% | – |
| Only the square zoom | 43% | 45% | 50% | 47% | 78% | 90% |
| Both | 87% | 87% | 87% | 87% | 87% | 92% |

One clip more or less changes these numbers by almost 2, so small differences mean nothing. The big tests stayed about the
same: Indian 87.8% instead of 88.0%, American 93.4% as before. The rule should also help people at a normal distance whose lap
is in the picture, but I have not measured that. The message "Come a little closer" now appears only below 0.10.

**One mistake should cost one click.** Even a good model is wrong sometimes. Before, you had to undo and sign
again. Now the right word is usually one tap away.

### Interview questions

**1. Tell me about a difficult bug.**
A test failed only sometimes. The easy answer was "the computer is slow". But the logs showed a hand where there was
none: the face. First I measured on 4,649 videos how far real hands are from the wrists. A simple distance limit
would have removed real hands too, so I combined two signs: far from both wrists, and inside the face. My first
version was still too strict: it also removed real hands in front of the face. The second one looks at the arms too. It
removes 279 of 17,480 hands in the phone videos, and only 5 of 167,080 in the Indian ones.

**2. Tell me about a time when your explanation was wrong.**
Signers far away were not recognised, and I blamed the small hands. My zoom helped, which seemed to prove it. But a small
change to the zoom, for another reason, destroyed the gain. Comparing the same clips showed the difference: the app saw a
hand in 35 images per sign instead of 27, and the extra ones were resting hands. Without measuring again after that
"harmless" change, I would have published a feature that hardly worked.

**3. You tried many settings on the same videos. What is the danger?**
Then I choose what fits these videos, not what works best in general, and the result looks a little too good.
I tried about 20 settings. The best one got 88.3%, but it trusted the few videos more. I took a more
careful one. For French, I went further: one group of people for choosing, and another for the final test.

**4. Research and app both describe movements. How do you keep them the same?**
There is only one version of that code, in TypeScript. The research opens the app's own code in a browser and saves
what it calculates. A second version in Python would slowly become different, and nobody would notice
why the app is worse than the test.

## Stage 11: Putting it online

### What we built

The app is online at https://karandholiya.github.io/mysign/. After every change on `main`, GitHub installs the project on
a fresh computer, builds it, runs the logic tests, and publishes the result. If one step fails, the old version stays online.

| File | Job |
|---|---|
| `.github/workflows/publish.yml` | The steps that GitHub follows |

### Why it works this way

**There is nothing to run on a server.** The models work in the browser, so the app is only a folder of files. GitHub Pages
delivers such a folder for free. A server that received video would cost money, and people would have to trust it.

**The privacy text had to change.** Before, it said "There is no server". Now GitHub delivers the files, and like every website
it sees the visitor's internet address. The camera still stays on the device. A promise that is almost true is not good
enough here.

**The camera needs a safe address.** Browsers allow the camera only on `https` pages and on `localhost`. So the app could not
simply be opened on a phone over the home network.

**Test the public version too.** I opened the public link in a phone-sized Chrome, with a video of a signer as the camera. It
recognised "girl", then again without internet, and only GitHub's address was contacted. This is still not a real phone.

### Interview questions

**1. What happens between your change and the user?**
GitHub starts from an empty computer: it installs exactly the versions in `package-lock.json`, downloads the models and checks
their SHA-256, builds, tests and publishes. The user's browser finds the new version in the background and uses it after the app
is closed, so a conversation is never interrupted. The browser tests are not a part of this yet. I run them before a change.

**2. How does a website work without internet?**
At the first visit, a service worker saves all files, about 56 MB. After that it answers every request from the saved
files. The price is a large first visit, so the README says that openly.

**3. Which rights does your publishing job have?**
It can read the code, write to Pages, and prove to GitHub who it is. It cannot change the code. So if one of its building
blocks were attacked, it could still publish a bad version, but not change the repository.
