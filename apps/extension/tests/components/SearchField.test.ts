import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import SearchField from '../../src/components/SearchField.vue'

const SRC = join(import.meta.dirname, '../../src')

describe('SearchField', () => {
  it('empties with its own button, and with Escape before anything around it hears the key', async () => {
    const around = vi.fn()
    const wrapper = mount(
      { components: { SearchField }, data: () => ({ words: 'cart' }), template: '<SearchField v-model="words" label="Search files" />' },
      { attachTo: document.body, attrs: { onKeydown: around } },
    )
    document.body.addEventListener('keydown', around)
    const box = wrapper.get<HTMLInputElement>('input')
    await box.trigger('keydown', { key: 'Escape' })
    expect(box.element.value).toBe('')
    expect(wrapper.find('[aria-label="Clear search"]').exists()).toBe(false)
    await box.setValue('shop')
    await wrapper.get('[aria-label="Clear search"]').trigger('click')
    expect(box.element.value).toBe('')
    around.mockClear()
    await box.trigger('keydown', { key: 'Escape' })
    expect(around).toHaveBeenCalled()
    document.body.removeEventListener('keydown', around)
    wrapper.unmount()
  })

  // A browser's own search box, menu or slider follows no theme. PR Sift has a component for each.
  it('leaves no control in PR Sift to the browser', () => {
    const files = readdirSync(SRC, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.vue'))
    const own = files.filter((f) => {
      const code = readFileSync(join(SRC, f), 'utf8')
      return /type="(search|date|time|number|range|color)"|<(select|progress|meter|details|dialog|datalist)[\s>]/.test(code)
    })
    expect(own).toEqual([])
  })
})
