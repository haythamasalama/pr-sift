import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import PushNotice from '../../../src/features/review/PushNotice.vue'
import { compareFiles } from '../../../src/features/review/usePullRequest'
import { file } from '@pr-sift/core/testing'

// What a hover shows, in place.
const inline = { template: '<div><slot /></div>' }
const mountNotice = (props: InstanceType<typeof PushNotice>['$props']) =>
  mount(PushNotice, { props, global: { stubs: { HoverCard: inline, HoverCardTrigger: inline, HoverCardContent: inline } } })
const counts = (wrapper: ReturnType<typeof mountNotice>) => wrapper.findAll('[data-kind]').map((c) => c.text().replace(/(\d+)$/, ' $1'))

describe('PushNotice', () => {
  it('is one button, and says who pushed and what changed on hover', async () => {
    const wrapper = mountNotice({
      incoming: { commits: 2, author: 'alexrivera', when: '2 minutes ago', files: { changed: 3, added: 1, removed: 0, viewedChanged: 2 } },
    })
    expect(wrapper.findAll('button')).toHaveLength(1)
    expect(wrapper.get('button').text()).toContain('2 new commits')
    expect(wrapper.text()).toContain('alexrivera pushed 2 commits · 2 minutes ago')
    expect(counts(wrapper)).toEqual(['changed since last view 2', 'modified 1', 'added 1'])
    await wrapper.get('button').trigger('click')
    expect(wrapper.emitted('refresh')).toHaveLength(1)
  })

  it('shows skeletons while the push loads', () => {
    expect(
      mountNotice({ incoming: { pending: true } })
        .find('[data-slot="skeleton"]')
        .exists(),
    ).toBe(true)
  })

  it('still asks for a refresh when nothing is known yet', async () => {
    const wrapper = mountNotice({ incoming: {} })
    expect(wrapper.get('button').text()).toContain('New changes')
    await wrapper.get('button').trigger('click')
    expect(wrapper.emitted('refresh')).toHaveLength(1)
  })

  it('after a refresh, goes to the next changed file and offers to list only those', async () => {
    const wrapper = mountNotice({ after: { updated: 2, modified: 1, added: 1, removed: 1 } })
    expect(counts(wrapper)).toEqual(['changed since last view 2', 'modified 1', 'added 1', 'deleted 1'])
    await wrapper.get('button[aria-keyshortcuts=U]').trigger('click')
    await wrapper.get('button[aria-pressed]').trigger('click')
    await wrapper.get('button[aria-label=Close]').trigger('click')
    for (const name of ['next', 'showOnly', 'dismiss']) expect(wrapper.emitted(name), name).toHaveLength(1)
  })

  it('says that you are up to date when no file you had read changed', () => {
    const wrapper = mountNotice({ after: { updated: 0, modified: 1, added: 0, removed: 0 } })
    expect(wrapper.text()).toContain('Up to date')
    expect(wrapper.find('button[aria-keyshortcuts=U]').exists()).toBe(false)
  })
})

describe('compareFiles', () => {
  it('names changed and new files', () => {
    const before = [file('a.ts', { hash: '1' }), file('b.ts', { hash: '1' }), file('gone.ts')]
    const after = [file('a.ts', { hash: '2' }), file('b.ts', { hash: '1' }), file('new.ts')]
    expect(compareFiles(before, after)).toEqual({ changed: 1, added: 1, removed: 1, changedNames: ['a.ts'], addedNames: ['new.ts'] })
  })

  it('leaves out pictures when the two versions come from different sources', () => {
    const before = [file('logo.png', { patch: undefined, hash: 'a' }), file('a.ts', { hash: 'a' })]
    const after = [file('logo.png', { patch: undefined, hash: 'b' }), file('a.ts', { hash: 'b' })]
    expect(compareFiles(before, after).changedNames).toEqual(['logo.png', 'a.ts'])
    expect(compareFiles(before, after, false).changedNames).toEqual(['a.ts'])
  })
})
