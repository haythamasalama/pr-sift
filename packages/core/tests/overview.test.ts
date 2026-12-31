import { describe, expect, it } from 'vitest'
import { avatarUrl, descriptionFrom, infoFromPagePayload, prState } from '../src/overview'

describe('prState', () => {
  it('maps GitHub states, with merged and draft flags winning', () => {
    expect(prState('OPEN')).toBe('open')
    expect(prState('open', { draft: true })).toBe('draft')
    expect(prState('closed', { merged: true })).toBe('merged')
    expect(prState('CLOSED')).toBe('closed')
    expect(prState(undefined)).toBeUndefined()
  })
})

describe('infoFromPagePayload', () => {
  it('reads the author, branches, commit count and state from the page data', () => {
    const data = {
      payload: {
        pullRequestsLayoutRoute: {
          pullRequest: {
            title: 'feat: invoices',
            author: { login: 'haytham', avatarUrl: 'https://avatars.githubusercontent.com/u/1?v=4' },
            baseBranch: 'main',
            headBranch: 'feat/invoices',
            commitsCount: 4,
            state: 'OPEN',
          },
        },
      },
    }
    expect(infoFromPagePayload(data)).toEqual({
      title: 'feat: invoices',
      author: 'haytham',
      authorAvatar: 'https://avatars.githubusercontent.com/u/1?v=4&s=40',
      base: 'main',
      head: 'feat/invoices',
      commits: 4,
      state: 'open',
    })
  })

  it("reads the description that GitHub's newer page keeps in its data", () => {
    const page = (description: unknown) => ({ payload: { pullRequestsOverviewIndexRoute: { description } } })
    expect(infoFromPagePayload(page('<p>Why we ship</p>'))).toEqual({ descriptionHtml: '<p>Why we ship</p>' })
    expect(infoFromPagePayload(page(null))).toEqual({ descriptionHtml: '' })
    expect(infoFromPagePayload(page(undefined))).toEqual({})
  })

  it('returns nothing it cannot read', () => {
    expect(infoFromPagePayload(null)).toEqual({})
    expect(infoFromPagePayload({ payload: {} })).toEqual({})
    expect(infoFromPagePayload({ payload: { pullRequestsLayoutRoute: { pullRequest: { title: 5 } } } })).toEqual({})
  })
})

describe('descriptionFrom', () => {
  it('tells an empty description from one that could not be read', () => {
    expect(descriptionFrom(' <p>Why</p> ')).toBe('<p>Why</p>')
    expect(descriptionFrom('<img src="a.png">')).toBe('<img src="a.png">')
    expect(descriptionFrom('')).toBe('')
    expect(descriptionFrom(null)).toBe('')
    expect(descriptionFrom('<p class="color-fg-muted">\n <em> No description provided. </em></p>')).toBe('')
    expect(descriptionFrom(undefined)).toBeUndefined()
  })
})

describe('avatarUrl', () => {
  it("only accepts GitHub's avatar hosts over https, at a small size", () => {
    expect(avatarUrl('https://avatars.githubusercontent.com/u/1?v=4', 20)).toBe('https://avatars.githubusercontent.com/u/1?v=4&s=20')
    expect(avatarUrl('http://avatars.githubusercontent.com/u/1')).toBeUndefined()
    expect(avatarUrl('https://evil.example/u/1')).toBeUndefined()
    expect(avatarUrl('javascript:alert(1)')).toBeUndefined()
    expect(avatarUrl(5)).toBeUndefined()
  })
})
