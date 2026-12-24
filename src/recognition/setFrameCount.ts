/**
 * Writes the number of camera images into a sign model, before the model is loaded.
 *
 * The model takes clips of any length, but LiteRT.js 2.6 only runs models with a fixed
 * input size. A .tflite file is a FlatBuffer: tables that point to each other. We follow
 * the pointers to the first input and change its first size, which is the image count.
 * The field numbers come from TensorFlow's public schema (schema.fbs).
 */
export function setFrameCount(file: Uint8Array, frames: number): void {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength)
  const follow = (at: number) => at + view.getUint32(at, true)
  /** Where a table keeps one of its fields. */
  const field = (table: number, number: number): number => {
    const index = table - view.getInt32(table, true)
    const entry = 4 + number * 2
    const offset = entry < view.getUint16(index, true) ? view.getUint16(index + entry, true) : 0
    if (offset === 0) throw new Error('This sign model has an unexpected layout')
    return table + offset
  }
  /** Lists start with their length, then their items of 4 bytes each. */
  const item = (list: number, index: number) => list + 4 + index * 4

  const model = follow(0)
  const graph = follow(item(follow(field(model, 2)), 0)) // Model.subgraphs[0]
  const input = view.getInt32(item(follow(field(graph, 1)), 0), true) // SubGraph.inputs[0]
  const tensor = follow(item(follow(field(graph, 0)), input)) // SubGraph.tensors[input]

  const shape = follow(field(tensor, 0)) // Tensor.shape
  const signature = follow(field(tensor, 7)) // Tensor.shape_signature, where -1 means "any"
  if (view.getUint32(shape, true) !== 3 || view.getUint32(signature, true) !== 3) {
    throw new Error('This sign model has an unexpected layout')
  }
  view.setInt32(item(shape, 0), frames, true)
  view.setInt32(item(signature, 0), frames, true)
}
