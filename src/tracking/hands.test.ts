import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Hands } from './hands'
import { Model } from './model'

/** Pretend models: the test decides when they are ready, and what they answer. */
vi.mock('./model', () => ({ Model: { load: vi.fn() } }))

type Pretend = { detect: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> }
let loading: { processor: string; ready: (model: Pretend) => void; fail: (error: Error) => void }[]

const pretend = (name: string): Pretend => ({ detect: vi.fn(async () => [name]), stop: vi.fn() })
const waiting = (processor: string) => loading.findLast((one) => one.processor === processor)!
const image = {} as ImageBitmap
/** Lets everything that is ready happen. */
const moment = () => new Promise((done) => setTimeout(done))

beforeEach(() => {
  loading = []
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.mocked(Model.load).mockImplementation(
    (_name, processor) =>
      new Promise((ready, fail) => loading.push({ processor, ready: ready as never, fail })) as never,
  )
})

describe('Hands', () => {
  it('starts on the main processor, and moves when the graphics chip is ready', async () => {
    const [main, graphics] = [pretend('main'), pretend('graphics')]
    const start = Hands.load(true)
    waiting('CPU').ready(main)
    const hands = await start
    expect(await hands.detect(image)).toEqual(['main'])
    expect(hands.processor).toBe('CPU')
    expect(hands.settled).toBe(false)

    waiting('GPU').ready(graphics)
    await moment()
    expect(hands.settled).toBe(true)
    expect(await hands.detect(image)).toEqual(['graphics'])
    expect(hands.processor).toBe('GPU')
    expect(main.stop).toHaveBeenCalledOnce()
  })

  it('stays on the main processor when the graphics chip does not work', async () => {
    const start = Hands.load(true)
    waiting('GPU').fail(new Error('no graphics chip'))
    waiting('CPU').ready(pretend('main'))
    const hands = await start
    await moment()
    expect(hands.settled).toBe(true)
    expect(await hands.detect(image)).toEqual(['main'])
    expect(hands.processor).toBe('CPU')
  })

  it('does not wait forever for a graphics chip that never answers', async () => {
    const start = Hands.load(true)
    waiting('CPU').ready(pretend('main'))
    const hands = await start
    expect(hands.settled).toBe(false)
    const now = performance.now()
    vi.spyOn(performance, 'now').mockReturnValue(now + 15_001)
    expect(hands.settled).toBe(true)
    vi.mocked(performance.now).mockRestore()
  })

  it('needs only one of the two', async () => {
    const start = Hands.load(true)
    waiting('CPU').fail(new Error('out of memory'))
    waiting('GPU').ready(pretend('graphics'))
    expect((await start).processor).toBe('GPU')
  })

  it('goes back when the graphics chip stops later', async () => {
    const graphics = pretend('graphics')
    const start = Hands.load(true)
    waiting('GPU').ready(graphics)
    const hands = await start
    graphics.detect.mockRejectedValueOnce(new Error('does not answer'))
    const lost = hands.detect(image)
    await moment()
    waiting('CPU').ready(pretend('main'))
    expect(await lost).toEqual([])
    expect(await hands.detect(image)).toEqual(['main'])
    expect(hands.processor).toBe('CPU')
    expect(graphics.stop).toHaveBeenCalledOnce()
  })

  it('can leave the graphics chip alone', async () => {
    const start = Hands.load(false)
    waiting('CPU').ready(pretend('main'))
    await start
    expect(loading.map(({ processor }) => processor)).toEqual(['CPU'])
  })
})
