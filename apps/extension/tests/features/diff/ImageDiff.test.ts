import { flushPromises, mount } from '@vue/test-utils'
import { shallowRef } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { file } from '@pr-sift/core/testing'
import { fileContextKey } from '../../../src/features/diff/fileContext'
import ImageDiff from '../../../src/features/diff/ImageDiff.vue'
import type { PrFile } from '../../../src/lib/types'

const made: Blob[] = []
beforeEach(() => {
  made.length = 0
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(private seen: (entries: { isIntersecting: boolean }[]) => void) {}
      observe = () => this.seen([{ isIntersecting: true }])
      disconnect() {}
    },
  )
  URL.createObjectURL = vi.fn((blob: Blob) => `blob:${made.push(blob)}`)
  URL.revokeObjectURL = vi.fn()
})
afterEach(() => vi.unstubAllGlobals())

async function show(picture: PrFile, loadImage = vi.fn(async (_file: PrFile, _side: string): Promise<BlobPart[]> => ['12345'])) {
  const wrapper = mount(ImageDiff, {
    props: { file: picture, githubUrl: 'https://github.com/o/r/pull/1/files' },
    global: {
      provide: {
        [fileContextKey as symbol]: { canExpand: shallowRef(true), loadLines: async () => [], githubUrl: async () => '', loadImage },
      },
    },
  })
  await flushPromises()
  return { wrapper, loadImage }
}

describe('ImageDiff', () => {
  it('shows a changed picture before and after, as an image that runs no script', async () => {
    const { wrapper } = await show(file('img/logo.svg'))
    expect(wrapper.findAll('img').map((img) => img.attributes('alt'))).toEqual(['img/logo.svg, before', 'img/logo.svg, after'])
    expect(made.map((blob) => blob.type)).toEqual(['image/svg+xml', 'image/svg+xml'])
    wrapper.unmount()
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(2)
  })

  it('shows a picture alone, without the colours of a change, while browsing', async () => {
    const { wrapper } = await show(file('img/logo.svg', { status: 'unchanged' }))
    await wrapper.setProps({ plain: true })
    const pictures = wrapper.findAll('img')
    expect(pictures.map((img) => img.attributes('alt'))).toEqual(['img/logo.svg'])
    expect(pictures[0]!.classes().join(' ')).not.toMatch(/border-(add|del)-fg/)
  })

  it('shows one picture for an added or a deleted file', async () => {
    const added = await show(file('a.png', { status: 'added' }))
    expect(added.loadImage.mock.calls.map(([, side]) => side)).toEqual(['after'])
    const removed = await show(file('a.png', { status: 'removed' }))
    expect(removed.loadImage.mock.calls.map(([, side]) => side)).toEqual(['before'])
  })

  it('offers GitHub for the side it could not load, and keeps the other', async () => {
    const { wrapper } = await show(
      file('a.png'),
      vi.fn(async (_file, side) => {
        if (side === 'before') throw new Error('gone')
        return ['12345']
      }),
    )
    expect(wrapper.text()).toContain('Could not show this picture')
    expect(wrapper.get('a').attributes('href')).toBe('https://github.com/o/r/pull/1/files')
    expect(wrapper.findAll('img')).toHaveLength(1)
  })
})
