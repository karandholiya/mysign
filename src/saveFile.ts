/** Offers something as a download. It never leaves the device. */
export function saveFile(name: string, content: BlobPart) {
  const address = URL.createObjectURL(new Blob([content]))
  const link = document.createElement('a')
  link.href = address
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(address), 10_000) // give the browser time to start
}
