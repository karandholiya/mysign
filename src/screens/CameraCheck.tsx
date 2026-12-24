import { useCallback, useEffect, useRef, useState } from 'react'
import { isHandInFrame } from '../core/isHandInFrame'
import type { Point } from '../core/types'
import { useText } from '../i18n/LanguageContext'
import { CameraView, type TrackingInfo } from '../tracking/CameraView'
import { COLOURS } from '../tracking/draw'

/** Updating text 30 times a second would be unreadable. */
const REFRESH_MS = 250

export function CameraCheck() {
  const text = useText()
  const [info, setInfo] = useState<TrackingInfo | null>(null)
  const lastShown = useRef(0)

  const onTrack = useCallback((next: TrackingInfo) => {
    if (next.frame.time - lastShown.current < REFRESH_MS) return
    lastShown.current = next.frame.time
    setInfo(next)
  }, [])

  const handState = (hand: Point[] | null | undefined): PartState => {
    if (!hand) return 'notSeen'
    return isHandInFrame(hand) === false ? 'leaving' : 'seen'
  }
  const frame = info?.frame

  return (
    <main className="camera-check">
      <h1>{text.camera.title}</h1>
      <p className="lead">{text.camera.help}</p>
      <div className="camera-check__layout">
        <CameraView onTrack={onTrack} />
        <section className="panel">
          <ul className="parts">
            <Part name={text.camera.leftHand} colour={COLOURS.leftHand} state={handState(frame?.leftHand)} />
            <Part name={text.camera.rightHand} colour={COLOURS.rightHand} state={handState(frame?.rightHand)} />
            <Part name={text.camera.body} colour={COLOURS.body} state={frame?.body ? 'seen' : 'notSeen'} />
            <Part name={text.camera.face} colour={COLOURS.face} state={frame?.face ? 'seen' : 'notSeen'} />
          </ul>
          <p className="speed" data-testid="speed">
            <strong>{info ? Math.round(info.speed.fps) : '–'}</strong> {text.camera.perSecond}
            <br />
            <small>
              {info ? info.speed.workMs.toFixed(0) : '–'} {text.camera.work}
              {info && ` · ${info.processor}`}
            </small>
          </p>
          <OfflineStatus />
        </section>
      </div>
      <p className="note">{text.privacy}</p>
    </main>
  )
}

type PartState = 'seen' | 'notSeen' | 'leaving'

function Part({ name, colour, state }: { name: string; colour: string; state: PartState }) {
  const text = useText()
  const symbol = { seen: '✓', notSeen: '–', leaving: '!' }[state]
  return (
    <li className="part" data-state={state}>
      <span className="part__colour" style={{ background: colour }} aria-hidden="true" />
      <span className="part__name">{name}</span>
      <span className="part__state">
        <span aria-hidden="true">{symbol}</span> {text.camera[state]}
      </span>
    </li>
  )
}

function OfflineStatus() {
  const text = useText()
  const [ready, setReady] = useState(false)
  // The development server has no offline copy, only the built app does.
  const available = import.meta.env.PROD && 'serviceWorker' in navigator

  useEffect(() => {
    if (!available) return
    let current = true
    void navigator.serviceWorker.ready.then(() => current && setReady(true))
    return () => {
      current = false
    }
  }, [available])

  const message = !available
    ? text.camera.offlineUnavailable
    : ready
      ? text.camera.offlineReady
      : text.camera.offlineLoading
  return (
    <p className="offline" role="status">
      {message}
    </p>
  )
}
