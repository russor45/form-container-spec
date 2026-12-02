import { describe, expect, it } from 'vitest'
import { tabbables } from '../../src/lib/focus'

describe('tabbables', () => {
  it('counts an editing host as a tab stop, unless it opts out', () => {
    const root = document.createElement('div')
    root.innerHTML = '<div id="a" contenteditable="true">x</div><div id="b" contenteditable="true" tabindex="-1">y</div><div id="c" contenteditable="false">z</div>'
    document.body.append(root)
    try {
      expect(tabbables(root).map((element) => element.id)).toEqual(['a'])
    } finally {
      root.remove()
    }
  })
})
