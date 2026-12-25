import type { Text } from './en'

/** "250 signs", but "1 sign". */
export const howManySigns = ({ home }: Text, count: number): string =>
  count === 1 ? home.oneSign : home.signs.replace('{count}', String(count))
