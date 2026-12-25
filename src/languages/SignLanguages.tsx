import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { american } from './american'
import { readPack } from './pack'
import { savedPacks } from './savedPacks'
import type { SignLanguage } from './types'

/** Packs that come with the app, in public/signs/. */
const INCLUDED = ['indian.mysign', 'belgian-french.mysign']
const STORAGE_KEY = 'mysign.sign-language'

interface SignLanguages {
  /** The language in use. */
  current: SignLanguage
  all: SignLanguage[]
  /** Languages that the person has added from a file. */
  added: string[]
  choose: (id: string) => void
  /** Reads and saves a language pack. Throws when the file is not good. */
  add: (file: Blob) => Promise<SignLanguage>
  remove: (id: string) => Promise<void>
}

const Context = createContext<SignLanguages | null>(null)

async function loadIncluded(name: string): Promise<SignLanguage> {
  const response = await fetch(`./signs/${name}`)
  if (!response.ok) throw new Error(`${name} could not be loaded (${response.status})`)
  return readPack(await response.arrayBuffer())
}

/** One damaged pack must not stop the others from working. */
async function whatWorks<Result>(tasks: Promise<Result>[]): Promise<Result[]> {
  const results = await Promise.allSettled(tasks)
  return results.flatMap((result) => {
    if (result.status === 'fulfilled') return [result.value]
    console.error(result.reason)
    return []
  })
}

export function SignLanguagesProvider({ children }: { children: ReactNode }) {
  const [included, setIncluded] = useState<SignLanguage[]>([american])
  const [added, setAdded] = useState<SignLanguage[]>([])
  const [ready, setReady] = useState(false)
  const [chosen, setChosen] = useState(() => localStorage.getItem(STORAGE_KEY))

  useEffect(() => {
    let current = true
    const load = async () => {
      const packs = await whatWorks(INCLUDED.map(loadIncluded))
      const [files = []] = await whatWorks([savedPacks.all()])
      const saved = await whatWorks(files.map(async (file) => readPack(file)))
      if (!current) return
      setIncluded([american, ...packs])
      // A language that was added from a file may come with the app later. Show it only once.
      setAdded(saved.filter(({ id }) => !packs.some((pack) => pack.id === id)))
      setReady(true)
    }
    void load()
    return () => {
      current = false
    }
  }, [])

  const all = [...included, ...added]
  const found = all.find(({ id }) => id === chosen)
  const value: SignLanguages = {
    all,
    added: added.map(({ id }) => id),
    current: found ?? american,
    choose: (id) => {
      setChosen(id)
      localStorage.setItem(STORAGE_KEY, id)
    },
    add: async (file) => {
      const content = await file.arrayBuffer()
      const language = readPack(content)
      if (included.some(({ id }) => id === language.id)) throw new Error('already-included')
      await savedPacks.save(language.id, content)
      setAdded((old) => [...old.filter(({ id }) => id !== language.id), language])
      return language
    },
    remove: async (id) => {
      await savedPacks.remove(id)
      setAdded((old) => old.filter((language) => language.id !== id))
    },
  }
  // Wait for the chosen language, instead of starting with the wrong one.
  if (chosen && !found && !ready) return null
  return <Context value={value}>{children}</Context>
}

export function useSignLanguages(): SignLanguages {
  const value = useContext(Context)
  if (!value) throw new Error('SignLanguagesProvider is missing')
  return value
}
