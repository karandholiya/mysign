export const en = {
  tagline: 'Sign it. MySign says it.',
  intro:
    'MySign watches your signs through the camera, shows the word in large letters and says it out loud. Everything stays on this device.',
  back: 'Home',
  home: {
    talk: 'Start talking',
    signs: '{count} signs',
    next: 'Indian and French sign languages are next.',
    checkCamera: 'Check my camera',
  },
  languages: {
    american: 'American Sign Language',
  },
  talk: {
    empty: 'Make a sign. The word appears here.',
    status: {
      loading: 'Loading the signs…',
      waiting: 'Ready. Raise your hands and sign.',
      closer: 'Come a little closer to the camera.',
      back: 'Move a little further back.',
      signing: 'Watching your sign…',
      thinking: 'Finding the word…',
      'too-long': 'One sign at a time. Lower your hands after each sign.',
    },
    speaking: 'Speaking',
    repeat: 'Say it again',
    undo: 'Undo',
    clear: 'Clear',
    turnVoiceOn: 'Turn the voice on',
    turnVoiceOff: 'Turn the voice off',
    voiceBlocked: 'Press “Say it again” to hear it.',
    voiceMissing:
      'This device has no English voice that works offline, so the words are shown but not spoken.',
    failed: 'The signs could not be loaded.',
    tips: 'Make one sign, then lower your hands. MySign learned from people who signed with one hand while holding a phone, so one-handed signing works best.',
    known: 'See the {count} signs it knows',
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
  licences: 'Credits and licences',
  limits:
    'MySign is not a full translator, does not replace interpreters, and must not be used for emergencies.',
}

export type Text = typeof en
