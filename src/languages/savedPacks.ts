/** Keeps the language packs that the person has added, in the browser's own database. */
const DATABASE = 'mysign-packs'
const STORE = 'packs'

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function use<Result>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<Result>,
): Promise<Result> {
  const database = await open()
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE, mode)
      const request = action(transaction.objectStore(STORE))
      transaction.oncomplete = () => resolve(request.result)
      transaction.onabort = () => reject(transaction.error)
      transaction.onerror = () => reject(transaction.error)
    })
  } finally {
    database.close()
  }
}

export const savedPacks = {
  all: (): Promise<ArrayBuffer[]> => use('readonly', (store) => store.getAll()),
  save: (id: string, file: ArrayBuffer) => use('readwrite', (store) => store.put(file, id)),
  remove: (id: string) => use('readwrite', (store) => store.delete(id)),
}
