import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ChangelogPage from '../../../src/features/news/ChangelogPage.vue'
import { installChrome } from '../../helpers/chrome'

describe('What’s new page', () => {
  it('lists every version in plain words, and clears the marks because this is where they are read', async () => {
    const fake = installChrome()
    fake.store.newsFrom = '1.9.0'
    fake.chrome.runtime.getManifest.mockReturnValue({ version: '1.10.0', action: { default_title: 'PR Sift' } })
    const wrapper = mount(ChangelogPage)
    await flushPromises()

    const release = wrapper.find('[id="v1.10.0"]')
    expect(release.find('header').text()).toContain('December 30, 2026')
    expect(release.find('header').text()).toContain('You have this version')
    expect(release.find('.changelog-feature').text()).toContain('Your pull requests')
    expect(release.findAll('h4').map((h) => h.text())).toContain("PR Sift now opens on GitHub's pull requests pages too.")
    expect(wrapper.text()).not.toContain('**')
    expect(wrapper.findAll('nav a').map((a) => a.attributes('href'))).toContain('#v1.0.0')
    expect(fake.store.newsSeen).toEqual(['pulls'])
  })
})
