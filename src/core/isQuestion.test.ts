import { describe, expect, it } from 'vitest'
import { isQuestion } from './isQuestion'

describe('isQuestion', () => {
  it.each(['You are coming?', 'Tu viens ? ', 'आप कैसे हैं?'])('sees the question mark: %s', (line) => {
    expect(isQuestion(line)).toBe(true)
  })

  it.each([
    'where is the station',
    'Would you like some water',
    'how are you',
    'how much is it',
    'what time does it start',
    'do you want tea',
    'who is that',
    'why not',
    'are the shops open',
    'which one is yours',
    'what’s your name',
    'Good morning. How are you',
    'okay, can you help me',
  ])('sees an English question without a question mark: %s', (line) => {
    expect(isQuestion(line)).toBe(true)
  })

  it.each([
    'The station is over there.',
    'However, it is closed.',
    'when I was young we lived here',
    'what a nice day',
    'have a seat',
    'do the dishes later',
    'I know where it is',
    'which is why I called',
    'How are you. I am fine.',
    'thank you',
    '',
  ])('leaves other English sentences alone: %s', (line) => {
    expect(isQuestion(line)).toBe(false)
  })

  it.each([
    'est-ce que tu viens',
    'où est la gare',
    'comment ça va',
    'voulez-vous un café',
    'quelle heure est-il',
    'viens-tu demain',
    'y a-t-il un problème',
    'quand est-ce que ça commence',
  ])('sees a French question: %s', (line) => {
    expect(isQuestion(line)).toBe(true)
  })

  it.each([
    'asseyez-vous',
    'j’ai un rendez-vous demain',
    'quand je suis arrivé il pleuvait',
    'quelle belle journée',
    'ouvrez la porte',
    'peut-être demain',
  ])('leaves other French sentences alone: %s', (line) => {
    expect(isQuestion(line)).toBe(false)
  })

  it('knows Hindi question words, wherever they stand', () => {
    expect(isQuestion('आप कहाँ जा रहे हैं')).toBe(true)
    expect(isQuestion('मैं घर जा रहा हूँ')).toBe(false)
    expect(isQuestion('मैं नहीं आया क्योंकि बारिश थी')).toBe(false) // "because" starts like "why"
  })
})
