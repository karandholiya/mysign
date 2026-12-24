/** What happened when somebody made one sign, or one movement that is no sign. */
export interface Attempt {
  /** The sign that was asked for. Null for a movement that is no sign. */
  wanted: string | null
  /** True when the app spoke by itself. */
  spoke: boolean
  /** The word it said, or the words it offered. */
  answers: string[]
}

export interface Count {
  count: number
  total: number
}

export interface TestScore {
  /** The app said the right word by itself. */
  right: Count
  /** The app said a wrong word. */
  wrong: Count
  /** The app was not sure, and offered the right word. */
  offered: Count
  /** The app was not sure, and did not offer the right word. */
  missed: Count
  /** The app spoke although the movement was no sign. */
  spokeForNothing: Count
}

export function scoreTest(attempts: Attempt[]): TestScore {
  const signs = attempts.filter(({ wanted }) => wanted !== null)
  const others = attempts.filter(({ wanted }) => wanted === null)
  const knows = ({ wanted, answers }: Attempt) => answers.includes(wanted!)
  const count = (list: Attempt[], test: (attempt: Attempt) => boolean): Count => ({
    count: list.filter(test).length,
    total: list.length,
  })
  return {
    right: count(signs, (attempt) => attempt.spoke && knows(attempt)),
    wrong: count(signs, (attempt) => attempt.spoke && !knows(attempt)),
    offered: count(signs, (attempt) => !attempt.spoke && knows(attempt)),
    missed: count(signs, (attempt) => !attempt.spoke && !knows(attempt)),
    spokeForNothing: count(others, ({ spoke }) => spoke),
  }
}

/** Takes some signs at random, without taking one twice. */
export function pickSome<Item>(items: Item[], howMany: number, random = Math.random): Item[] {
  const rest = [...items]
  const picked: Item[] = []
  while (picked.length < howMany && rest.length > 0) {
    picked.push(...rest.splice(Math.floor(random() * rest.length), 1))
  }
  return picked
}
