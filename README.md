# MySign

Teach the computer your own signs, and it speaks them aloud. Free, open source, and everything
stays on your device.

**MySign is not a full translator, does not replace interpreters, and must not be used for
emergencies.**

> In development. Stage 1 of 9 (camera tracking) is built. It cannot learn or recognise signs yet.

## Run it

You need [Node.js](https://nodejs.org) 22.12 or newer.

```
npm install
npm run build
npm run preview
```

Then open http://localhost:4173 in Chrome or Edge. The first build downloads the MediaPipe models
(about 17 MB).

| Command | What it does |
|---|---|
| `npm run dev` | Development server, updates as you edit |
| `npm test` | Logic tests |
| `npm run test:e2e` | Tests in Chrome, with a photo as the camera (run `npm run build` first) |

See [LEARN.md](LEARN.md) for how it works and why.
