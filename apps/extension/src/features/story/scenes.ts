/** One screen of PR Sift: its own markup, and where on it the pointer goes, by name. */
export interface Scene {
  html: string
  spots: Readonly<Record<string, readonly [x: number, y: number]>>
}
export type Scenes = Readonly<Record<string, Scene>>

/** The size every screen was taken at, and the height of the browser's own bar over it. */
export const SCENE = { width: 1180, height: 700, bar: 34 }

interface Pack {
  /** Every tag and text once. A screen is a list of places in it, since the screens repeat each other. */
  words: string[]
  scenes: Record<string, number[]>
  spots: Record<string, Record<string, [number, number]>>
}

export const unpack = ({ words, scenes, spots }: Pack): Scenes =>
  Object.fromEntries(
    Object.entries(scenes).map(([name, list]) => [name, { html: list.map((i) => words[i]).join(''), spots: spots[name] ?? {} }]),
  )

let pending: Promise<Scenes> | undefined

/** The screens of the story, taken from the real review. They hold no color of their own: the live styles give them one. */
export const loadScenes = () =>
  (pending ??= import('./scenes.json?raw').then(
    (file) => unpack(JSON.parse(file.default) as Pack),
    (error: unknown) => {
      pending = undefined
      throw error
    },
  ))
