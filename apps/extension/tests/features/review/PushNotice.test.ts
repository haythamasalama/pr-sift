import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import PushNotice from '../../../src/features/review/PushNotice.vue'
import { compareFiles } from '../../../src/features/review/usePullRequest'
import { file } from '@pr-sift/core/testing'

describe('PushNotice', () => {
  it('says who pushed what and how many viewed files it touches', () => {
    const wrapper = mount(PushNotice, {
      props: {
        incoming: {
          commits: 2,
          author: 'alexrivera',
          when: '2 minutes ago',
          files: { changed: 3, added: 1, removed: 0, viewedChanged: 2 },
        },
      },
    })
    expect(wrapper.text()).toContain('2 new commits')
    expect(wrapper.text()).toContain('pushed by alexrivera · 2 minutes ago')
    expect(wrapper.text()).toContain('4 files changed, 2 of them you already viewed')
  })

  it('still asks for a refresh when nothing is known yet', async () => {
    const wrapper = mount(PushNotice, { props: { incoming: {} } })
    expect(wrapper.text()).toContain('New changes were pushed')
    await wrapper.get('button').trigger('click')
    expect(wrapper.emitted('refresh')).toHaveLength(1)
  })

  it('after a refresh, sums up and offers to list only the updated files', async () => {
    const wrapper = mount(PushNotice, { props: { after: { updated: 2, added: 1, removed: 0 } } })
    expect(wrapper.text()).toMatch(/Up to date\.\s+2 files changed since you viewed them, 1 new file\./)
    await wrapper.get('button[aria-pressed]').trigger('click')
    expect(wrapper.emitted('showOnly')).toHaveLength(1)
  })

  it('says so when nothing viewed changed', () => {
    const wrapper = mount(PushNotice, { props: { after: { updated: 0, added: 0, removed: 0 } } })
    expect(wrapper.text()).toContain('Nothing you viewed changed.')
    expect(wrapper.text()).not.toContain('Next updated')
  })
})

describe('compareFiles', () => {
  it('names changed and new files', () => {
    const before = [file('a.ts', { hash: '1' }), file('b.ts', { hash: '1' }), file('gone.ts')]
    const after = [file('a.ts', { hash: '2' }), file('b.ts', { hash: '1' }), file('new.ts')]
    expect(compareFiles(before, after)).toEqual({ changed: 1, added: 1, removed: 1, changedNames: ['a.ts'], addedNames: ['new.ts'] })
  })
})
