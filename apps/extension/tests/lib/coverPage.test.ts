import { describe, expect, it } from 'vitest'
import { coverPage } from '../../src/lib/coverPage'

describe('coverPage', () => {
  it('makes the page inert and stops it scrolling, then restores it', () => {
    document.documentElement.style.overflow = 'clip'
    const uncover = coverPage()
    expect(document.body.inert).toBe(true)
    expect(document.documentElement.style.overflow).toBe('hidden')
    uncover()
    expect(document.body.inert).toBe(false)
    expect(document.documentElement.style.overflow).toBe('clip')
    document.documentElement.style.overflow = ''
  })

  it('keeps a page that was already inert inert', () => {
    document.body.inert = true
    coverPage()()
    expect(document.body.inert).toBe(true)
    document.body.inert = false
  })

  it('brings the page back only when the last of several stacked panels closes, in any order', () => {
    const list = coverPage()
    const review = coverPage()
    list()
    list()
    expect(document.body.inert).toBe(true)
    review()
    expect(document.body.inert).toBe(false)
  })
})
