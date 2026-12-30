import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { useAppearance } from '../../../src/features/appearance/useAppearance'
import { githubIsDark, isDarkColor, useGithubDark } from '../../../src/features/appearance/useGithubDark'

describe('githubIsDark', () => {
  it('uses the mode GitHub sets on the page', () => {
    expect(githubIsDark('dark', false)).toBe(true)
    expect(githubIsDark('light', true)).toBe(false)
  })

  it('follows the device when GitHub is on auto', () => {
    expect(githubIsDark('auto', true)).toBe(true)
    expect(githubIsDark('auto', false)).toBe(false)
  })

  it('treats a missing mode as light', () => {
    expect(githubIsDark(undefined, true)).toBe(false)
  })
})

describe('isDarkColor', () => {
  it('reads the page background brightness', () => {
    expect(isDarkColor('rgb(13, 17, 23)')).toBe(true)
    expect(isDarkColor('rgb(255, 255, 255)')).toBe(false)
  })

  it('gives no answer for a transparent or unknown colour', () => {
    expect(isDarkColor('rgba(0, 0, 0, 0)')).toBeNull()
    expect(isDarkColor('transparent')).toBeNull()
  })
})

describe('useGithubDark', () => {
  afterEach(() => document.body.removeAttribute('style'))

  it('looks at the page again when the device turns light or dark', () => {
    const { systemDark } = useAppearance()
    systemDark.value = true
    document.body.style.backgroundColor = 'rgb(13, 17, 23)'
    const { vm } = mount({ setup: () => ({ dark: useGithubDark() }), template: '<i />' })
    expect(vm.dark).toBe(true)

    // GitHub's own colours change with the device by a media query, so only the background differs.
    document.body.style.backgroundColor = 'rgb(255, 255, 255)'
    systemDark.value = false
    expect(vm.dark).toBe(false)
  })
})
