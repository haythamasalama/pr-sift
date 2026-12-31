import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { NO_PULL_FILTERS, type PullItem } from '@pr-sift/core'
import PullFilterMenu from '@/features/pulls/PullFilterMenu.vue'

const pull = (labels: { name: string; color: string }[]) => ({ author: { login: 'mona' }, labels }) as unknown as PullItem

describe('PullFilterMenu', () => {
  afterEach(() => (document.body.innerHTML = ''))

  async function rows(pulls: PullItem[]) {
    const wrapper = mount(PullFilterMenu, { props: { pulls, ci: true, modelValue: NO_PULL_FILTERS }, attachTo: document.body })
    await wrapper.find('button').trigger('click')
    await flushPromises()
    const items = [...document.querySelectorAll('[role="menuitem"]')]
    const shown = items.map((i) => ({ text: i.textContent!.trim(), opens: i.getAttribute('aria-haspopup') === 'menu' }))
    wrapper.unmount()
    return shown
  }

  it('says that there are no labels to pick, instead of a row that opens nothing', async () => {
    expect((await rows([pull([])]))[1]).toEqual({ text: 'LabelNone', opens: false })
    expect((await rows([pull([{ name: 'bug', color: 'd73a4a' }])]))[1]).toEqual({ text: 'Label', opens: true })
  })
})
