/** One tracked point. x and y run from 0 to 1 across the camera image. */
export interface Point {
  x: number
  y: number
  z: number
}

/** A body point also says how sure the tracker is that it can be seen (0 to 1). */
export interface BodyPoint extends Point {
  visibility: number
}

/** Everything the app knows about one camera image. No pixels are kept. */
export interface TrackedFrame {
  /** Time in milliseconds. */
  time: number
  /** Image width divided by height, needed to compare x and y distances fairly. */
  aspect: number
  /** The signer's own left and right hand, 21 points each. */
  leftHand: Point[] | null
  rightHand: Point[] | null
  /** 33 body points. */
  body: BodyPoint[] | null
  /** 478 face points. */
  face: Point[] | null
}
