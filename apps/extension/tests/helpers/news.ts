import { NEWS } from '../../src/features/news/news'

/** Every entry of the list but these is seen, so a test keeps passing when a version adds its own. */
export const seenAllBut = (...ids: string[]) => NEWS.map((item) => item.id).filter((id) => !ids.includes(id))
