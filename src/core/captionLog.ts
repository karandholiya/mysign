/** What the browser's speech recognition reports. Results before `resultIndex` are old. */
export interface Results {
  resultIndex: number
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>
}

export interface Captions {
  /** Finished sentences, oldest first. */
  lines: string[]
  /** What is being said right now. It can still change. */
  current: string
}

export const NO_CAPTIONS: Captions = { lines: [], current: '' }

/** Long talks would slow the page down, so only the latest sentences are kept. */
const MOST_LINES = 100

/** Adds what the speech recognition has just heard. */
export function addResults({ lines }: Captions, { resultIndex, results }: Results): Captions {
  const fresh = Array.from(results).slice(resultIndex)
  const say = (result: Results['results'][number]) => result[0].transcript.trim()
  return {
    lines: [...lines, ...fresh.filter((result) => result.isFinal).map(say).filter(Boolean)].slice(
      -MOST_LINES,
    ),
    current: fresh
      .filter((result) => !result.isFinal)
      .map(say)
      .join(' '),
  }
}

/** When listening stops, the unfinished sentence is all we are going to get. */
export function finish({ lines, current }: Captions): Captions {
  return { lines: current ? [...lines, current] : lines, current: '' }
}
