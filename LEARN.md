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

Open `src/core/isHandInFrame.ts`. Stage 2 needs it to warn when a hand leaves the frame.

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
