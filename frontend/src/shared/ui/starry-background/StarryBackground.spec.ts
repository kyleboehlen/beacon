import { createHash } from 'node:crypto'
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import StarryBackground from './StarryBackground.vue'
import source from './StarryBackground.vue?raw'

// The stars map a real place that matters. If this digest stops matching, restore the stars; never update the digest.
const STAR_MAP_DIGEST = '905e6675501ff91144b84764c6c7a06298f2a2e86800ac9e5b4d528939605052'

const PLACEMENT =
  /^(position|inset|top|right|bottom|left|width|height|margin|transform|translate|scale|rotate|zoom|offset)/
const COLOR = /#\w+|\b(?!inset\b)[a-z-]+(\([^)]*\))?/g
const COMMA_OUTSIDE_PARENTHESES = /,(?![^(]*\))/

function readStarMap() {
  const styles = source
    .slice(source.indexOf('<style'))
    .replace(/\/\*.*?\*\//gs, '')
    .replace(/\s+/g, ' ')
    // The formatter rewrites 90.0vw as 90vw, which is the same place.
    .replace(/\d*\.\d+/g, (number) => String(Number(number)))

  // Matches innermost blocks, so keyframe steps and rules inside at-rules are read too.
  return [...styles.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .map(([, selector, body]) => {
      const declarations = body.split(';').map((declaration) => declaration.trim())
      return {
        selector: selector.trim(),
        placement: declarations.filter((declaration) => PLACEMENT.test(declaration)),
        // Every shadow is a star. Its colour may change, its place may not.
        stars: declarations
          .filter((declaration) => declaration.startsWith('box-shadow:'))
          .flatMap((declaration) =>
            declaration.replace('box-shadow:', '').split(COMMA_OUTSIDE_PARENTHESES),
          )
          .map((star) => star.replace(COLOR, '').trim()),
      }
    })
    .filter(({ selector }) => !selector.startsWith(':slotted'))
    .filter(({ placement, stars }) => placement.length + stars.length > 0)
}

describe('StarryBackground', () => {
  it('renders slot content', () => {
    const wrapper = mount(StarryBackground, {
      slots: { default: '<p>lk239ovgfjwer</p>' },
    })
    expect(wrapper.text()).toContain('lk239ovgfjwer')
  })

  it('renders every star layer', () => {
    const classes = mount(StarryBackground)
      .findAll('div')
      .map((element) => element.attributes('class'))
    const layers = Array.from({ length: 15 }, (_, index) => `stars${index + 1}`)
    expect(classes).toEqual(['stars', ...layers])
  })

  it('never moves the stars, because they map a real place', () => {
    const rules = readStarMap()
    expect(rules.filter(({ selector }) => /^\.stars\d+::before$/.test(selector))).toHaveLength(15)
    expect(rules.flatMap(({ stars }) => stars)).toHaveLength(198)

    const starMap = rules
      .flatMap(({ selector, placement, stars }) => [selector, ...placement, ...stars])
      .join('\n')
    expect(createHash('sha256').update(starMap).digest('hex')).toBe(STAR_MAP_DIGEST)
  })
})
