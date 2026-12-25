/**
 * Follows a value that jumps around, and changes only after the new value has stayed for a while.
 * Without this, a message on the screen could flicker 30 times a second.
 */
export class Steady<Value> {
  private next: Value
  private since = -Infinity

  constructor(
    private value: Value,
    private readonly patienceMs: number,
  ) {
    this.next = value
  }

  add(time: number, value: Value): Value {
    if (value !== this.next) [this.next, this.since] = [value, time]
    if (time - this.since >= this.patienceMs) this.value = this.next
    return this.value
  }
}
