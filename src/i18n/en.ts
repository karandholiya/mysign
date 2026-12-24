export const en = {
  tagline: 'Your signs, spoken aloud.',
  intro:
    'Teach MySign your own signs in any sign language. It learns from you, on this device.',
  back: 'Home',
  home: {
    teach: 'Teach a sign',
    talk: 'Start talking',
    soon: 'Coming soon',
    checkCamera: 'Check my camera',
  },
  camera: {
    title: 'Camera check',
    help: 'Sit so your head, shoulders and both hands are visible, with light in front of you.',
    videoLabel: 'Your camera, mirrored',
    starting: 'Starting the camera and loading the models…',
    retry: 'Try again',
    problems: {
      blocked:
        'The camera is blocked. Allow it with the camera icon in the address bar, then try again.',
      missing: 'No camera was found. Connect one, then try again.',
      busy: 'The camera is not responding. Close other apps that use it, then try again.',
      insecure: 'The browser only allows the camera on a secure (https) address.',
      unknown: 'The camera could not start. Try again, or restart the browser.',
      'model-failed': 'The tracking models could not start. Try again, or use Chrome or Edge.',
    },
    leftHand: 'Left hand',
    rightHand: 'Right hand',
    body: 'Upper body',
    face: 'Face',
    seen: 'Seen',
    notSeen: 'Not seen',
    leaving: 'Leaving the frame',
    speed: 'Speed',
    perSecond: 'images per second',
    work: 'ms per image',
    offlineReady: 'Ready to work offline',
    offlineLoading: 'Saving for offline use…',
    offlineUnavailable: 'Offline use is only available in the installed version',
  },
  privacy: 'The camera image never leaves this device and is never saved.',
  limits:
    'MySign is not a full translator, does not replace interpreters, and must not be used for emergencies.',
}

export type Text = typeof en
