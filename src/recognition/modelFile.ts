/**
 * Small changes to a sign model file, made in memory before the model is loaded.
 *
 * A .tflite file is a FlatBuffer: tables that point to each other. The numbers of the
 * fields come from TensorFlow's public schema (schema.fbs).
 */
const MODEL = { graphs: 2, signatures: 7 }
const GRAPH = { tensors: 0, inputs: 1, outputs: 2 }
const TENSOR = { shape: 0, name: 3, flexibleShape: 7 }
/** The last layer of each network before the 250 American signs. */
const SUMMARY = /^model(_\d+)?\/global_average_pooling1d(_\d+)?\/Mean$/

class ModelFile {
  private readonly view: DataView

  constructor(private readonly file: Uint8Array) {
    this.view = new DataView(file.buffer, file.byteOffset, file.byteLength)
  }

  /** The entry in a table's index that says where a field is kept. */
  private entry(table: number, field: number): number | null {
    const index = table - this.view.getInt32(table, true)
    const place = 4 + field * 2
    return place < this.view.getUint16(index, true) ? index + place : null
  }

  field(table: number, field: number): number {
    const entry = this.entry(table, field)
    const offset = entry === null ? 0 : this.view.getUint16(entry, true)
    if (offset === 0) throw new Error('This sign model has an unexpected layout')
    return table + offset
  }

  /** Makes a table look as if it never had this field. */
  removeField(table: number, field: number): void {
    const entry = this.entry(table, field)
    if (entry !== null) this.view.setUint16(entry, 0, true)
  }

  follow(at: number): number {
    return at + this.view.getUint32(at, true)
  }

  point(from: number, to: number): void {
    this.view.setUint32(from, to - from, true)
  }

  /** Lists start with their length, then their items of 4 bytes each. */
  list(at: number): number[] {
    const start = this.follow(at)
    return Array.from({ length: this.view.getUint32(start, true) }, (_, i) => start + 4 + i * 4)
  }

  text(at: number): string {
    const start = this.follow(at)
    const length = this.view.getUint32(start, true)
    return new TextDecoder().decode(this.file.subarray(start + 4, start + 4 + length))
  }

  read(at: number): number {
    return this.view.getInt32(at, true)
  }

  write(at: number, value: number): void {
    this.view.setInt32(at, value, true)
  }

  get root(): number {
    return this.follow(0)
  }

  get graph(): number {
    return this.follow(this.list(this.field(this.root, MODEL.graphs))[0]!)
  }

  get tensors(): number[] {
    return this.list(this.field(this.graph, GRAPH.tensors)).map((at) => this.follow(at))
  }
}

/**
 * Writes the number of camera images into the model. It takes clips of any length, but
 * LiteRT.js 2.6 only runs models with a fixed input size.
 */
export function setFrameCount(file: Uint8Array, frames: number): void {
  const model = new ModelFile(file)
  const input = model.read(model.list(model.field(model.graph, GRAPH.inputs))[0]!)
  const tensor = model.tensors[input]!
  for (const field of [TENSOR.shape, TENSOR.flexibleShape]) {
    const sizes = model.list(model.field(tensor, field))
    if (sizes.length !== 3) throw new Error('This sign model has an unexpected layout')
    model.write(sizes[0]!, frames)
  }
}

/**
 * Returns a copy of the model that also gives its "summary" of a sign.
 *
 * The American model is three networks side by side. Each one boils a sign down to 384
 * numbers and only then compares them with the 250 American signs. Those numbers describe
 * how the hands move in general, so a small extra layer can learn other languages from them.
 */
export function exposeSummary(original: Uint8Array): Uint8Array {
  const start = Math.ceil(original.length / 4) * 4
  const reader = new ModelFile(original)
  const summaries = reader.tensors.flatMap((tensor, index) =>
    SUMMARY.test(reader.text(reader.field(tensor, TENSOR.name)))
      ? [index]
      : [],
  )
  if (summaries.length === 0) throw new Error('This sign model has an unexpected layout')
  const outputs = reader.list(reader.field(reader.graph, GRAPH.outputs)).map((at) => reader.read(at))
  const wanted = [...outputs, ...summaries]

  const file = new Uint8Array(start + 4 + wanted.length * 4)
  file.set(original)
  const model = new ModelFile(file)
  // Write a longer list of outputs at the end of the file, and point to it.
  ;[wanted.length, ...wanted].forEach((value, i) => model.write(start + i * 4, value))
  model.point(model.field(model.graph, GRAPH.outputs), start)
  model.removeField(model.root, MODEL.signatures) // it still describes the old outputs
  return file
}
