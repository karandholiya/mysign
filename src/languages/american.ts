import type { SignLanguage } from './types'

/**
 * American Sign Language.
 *
 * Model: winner of Google's 2023 "Isolated Sign Language Recognition" competition, by
 * hoyso48 (MIT licence). It learned from the PopSign recordings of Deaf signers by
 * Georgia Tech, Google and the Deaf Professional Arts Network (CC BY 4.0).
 */
export const american: SignLanguage = {
  id: 'american',
  name: { en: 'American Sign Language', fr: 'Langue des signes américaine' },
  credit: 'Model by hoyso48 (MIT). Recordings: PopSign ASL, Georgia Tech (CC BY 4.0).',
  tested: { right: 0.934, top3: 0.986 },
  layer: null,
  speech: 'en-US',
  limits: { score: 7.8, chance: 0.5 },
  // Found in the last layer of the model, with research/look_alikes.py.
  twins: {
    awake: 'wake', wake: 'awake', pencil: 'pen', pen: 'pencil', lips: 'mouth', mouth: 'lips',
    stay: 'that', that: 'stay', sleepy: 'sleep', sleep: 'sleepy', nap: 'sleep', goose: 'duck',
    duck: 'goose', gift: 'give', give: 'gift', dry: 'dryer', dryer: 'dry', listen: 'hear',
    hear: 'listen', ear: 'hear', cat: 'kitty', kitty: 'cat', animal: 'have', have: 'animal',
    cut: 'scissors', scissors: 'cut', yes: 'can', can: 'yes', 'my / mine': 'please',
    please: 'my / mine', chin: 'say', say: 'chin', tooth: 'glass window', 'glass window': 'tooth',
    bedroom: 'bed', bed: 'bedroom',
  },
  // In the order of the model's scores. Do not sort.
  signs: [
    'TV', 'after', 'airplane', 'all', 'alligator', 'animal', 'another', 'any', 'apple', 'arm',
    'aunt', 'awake', 'backyard', 'bad', 'balloon', 'bath', 'because', 'bed', 'bedroom', 'bee',
    'before', 'beside', 'better', 'bird', 'black', 'blow', 'blue', 'boat', 'book', 'boy',
    'brother', 'brown', 'bug', 'bye', 'call on phone', 'can', 'car', 'carrot', 'cat', 'cereal',
    'chair', 'cheek', 'child', 'chin', 'chocolate', 'clean', 'close', 'closet', 'cloud', 'clown',
    'cow', 'cowboy', 'cry', 'cut', 'cute', 'dad', 'dance', 'dirty', 'dog', 'doll', 'donkey',
    'down', 'drawer', 'drink', 'drop', 'dry', 'dryer', 'duck', 'ear', 'elephant', 'empty',
    'every', 'eye', 'face', 'fall', 'farm', 'fast', 'feet', 'find', 'fine', 'finger', 'finish',
    'fireman', 'first', 'fish', 'flag', 'flower', 'food', 'for', 'French fries', 'frog',
    'garbage', 'gift', 'giraffe', 'girl', 'give', 'glass window', 'go', 'goose', 'grandma',
    'grandpa', 'grass', 'green', 'gum', 'hair', 'happy', 'hat', 'hate', 'have', 'have to', 'head',
    'hear', 'helicopter', 'hello', 'hen', { text: 'he / she / it', say: 'he, she or it' }, 'hide',
    'high', 'home', 'horse', 'hot', 'hungry', 'ice cream', 'if', 'into', 'jacket', 'jeans',
    'jump', 'kiss', 'kitty', 'lamp', 'later', 'like', 'lion', 'lips', 'listen', 'look', 'loud',
    'mad', 'make', 'man', 'many', 'milk', { text: 'my / mine', say: 'mine' }, 'mitten', 'mom',
    'moon', 'morning', 'mouse', 'mouth', 'nap', 'napkin', 'night', 'no', 'noisy', 'nose', 'not',
    'now', 'nuts', 'old', 'on', 'open', 'orange', 'outside', 'owie', 'owl', 'pajamas', 'pen',
    'pencil', 'penny', 'person', 'pig', 'pizza', 'please', 'police', 'pool', 'potty', 'pretend',
    'pretty', 'puppy', 'puzzle', 'quiet', 'radio', 'rain', 'read', 'red', 'refrigerator', 'ride',
    'room', 'sad', 'same', 'say', 'scissors', 'see', 'shh', 'shirt', 'shoe', 'shower', 'sick',
    'sleep', 'sleepy', 'smile', 'snack', 'snow', 'stairs', 'stay', 'sticky', 'store', 'story',
    'stuck', 'sun', 'table', 'talk', 'taste', 'thank you', 'that', 'there', 'think', 'thirsty',
    'tiger', 'time', 'tomorrow', 'tongue', 'tooth', 'toothbrush', 'touch', 'toy', 'tree', 'uncle',
    'underwear', 'up', 'vacuum', 'wait', 'wake', 'water', 'wet', { text: 'we / us', say: 'us' },
    'where', 'white', 'who', 'why', 'will', 'wolf', 'yellow', 'yes', 'yesterday', 'yourself',
    'yucky', 'zebra', 'zipper',
  ].map((sign) => (typeof sign === 'string' ? { text: sign } : sign)),
}
