import { describe, expect, it } from 'vitest'
import { SpeedMeter } from './speedMeter'

describe('SpeedMeter', () => {
  it('measures frames per second and average work', () => {
    const meter = new SpeedMeter()
    let speed = meter.add(0, 10)
    expect(speed).toEqual({ fps: 0, workMs: 10, stuttered: false })
    for (let i = 1; i <= 30; i++) speed = meter.add(i * 40, 20)
    expect(speed.fps).toBeCloseTo(25)
    expect(speed.workMs).toBeCloseTo((10 + 30 * 20) / 31)
  })

  it('forgets old samples, so a slowdown shows up', () => {
    const meter = new SpeedMeter(1000)
    for (let time = 0; time <= 1000; time += 20) meter.add(time, 5)
    let speed = { fps: 0, workMs: 0, stuttered: false }
    for (let time = 1100; time <= 3000; time += 100) speed = meter.add(time, 80)
    expect(speed.fps).toBeCloseTo(10)
    expect(speed.workMs).toBeCloseTo(80)
  })

  it('remembers a long pause for some seconds, even when everything is fast again', () => {
    const meter = new SpeedMeter()
    const stutteredAt = (time: number) => meter.add(time, 5).stuttered
    for (let time = 0; time <= 3000; time += 40) expect(stutteredAt(time)).toBe(false)
    expect(stutteredAt(3900)).toBe(true) // nothing for 0.9 seconds
    for (let time = 3940; time < 8900; time += 40) expect(stutteredAt(time)).toBe(true)
    expect(stutteredAt(8900)).toBe(false)
  })
})
