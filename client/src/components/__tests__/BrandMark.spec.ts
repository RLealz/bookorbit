import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { Library } from '@lucide/vue'
import BrandMark from '../BrandMark.vue'
import BrandWordmark from '../BrandWordmark.vue'

describe('BrandMark', () => {
  it('draws the library icon at the requested size, hidden from assistive technology', () => {
    const icon = mount(BrandMark, { props: { size: 28 } }).getComponent(Library)
    expect(icon.attributes()).toMatchObject({ width: '28', height: '28', 'aria-hidden': 'true' })
  })

  it('uses the same library artwork for the favicon and installable app', () => {
    function artwork(file: string) {
      const source = readFileSync(resolve(process.cwd(), 'public', file), 'utf8')
      return new DOMParser().parseFromString(source, 'image/svg+xml').documentElement.innerHTML
    }
    const icon = artwork('favicon.svg')
    expect(icon).toContain('<path')
    expect(artwork('pwa-icon-source.svg')).toEqual(icon)
  })
})

describe('BrandWordmark', () => {
  it('scales the icon with the visible, accessible name of the library', () => {
    const wrapper = mount(BrandWordmark, { props: { height: 20 } })
    expect(wrapper.text()).toBe('HomeHQ Library')
    expect(wrapper.attributes('aria-hidden')).toBeUndefined()
    expect(wrapper.getComponent(BrandMark).props('size')).toBe(26)
    expect(wrapper.get('svg').attributes('aria-hidden')).toBe('true')
  })
})
