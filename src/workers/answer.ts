export type Question<Message> = { id: number; message: Message }
export type Reply = { id: number; result: unknown } | { id: number; error: string }

/** Worker side: answers every message with a result or an error, one at a time and in order. */
export function answerMessages<Message>(answer: (message: Message) => unknown): void {
  let previous: Promise<void> = Promise.resolve()
  self.onmessage = ({ data }: MessageEvent<Question<Message>>) => {
    previous = previous.then(async () => {
      let reply: Reply
      try {
        reply = { id: data.id, result: await answer(data.message) }
      } catch (error) {
        reply = { id: data.id, error: String(error) }
      }
      self.postMessage(reply)
    })
  }
}
