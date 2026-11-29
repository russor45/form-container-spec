import { describe, expect, it } from 'vitest'
import { domAttributes, el, markFixtures } from '../src/nodes.js'

describe('el', () => {
  it('builds a bare element', () => {
    expect(el('div')).toEqual({ tag: 'div' })
  })

  it('separates listeners from attributes and keeps children', () => {
    const click = (): void => {}
    expect(el('button', { type: 'button', on: { click } }, 'Go')).toEqual({
      tag: 'button',
      attrs: { type: 'button' },
      on: { click },
      children: ['Go'],
    })
  })
})

describe('markFixtures', () => {
  it('marks every element, including nested ones, without changing the input', () => {
    const input = el('label', {}, 'Name', el('input', { name: 'name' }))
    expect(markFixtures([input, 'text'])).toEqual([
      {
        tag: 'label',
        attrs: { 'data-fcp-fixture': true },
        children: ['Name', { tag: 'input', attrs: { name: 'name', 'data-fcp-fixture': true } }],
      },
      'text',
    ])
    expect(input).toEqual(el('label', {}, 'Name', el('input', { name: 'name' })))
  })
})

describe('domAttributes', () => {
  it('renders true as an empty attribute, omits false, and stringifies numbers', () => {
    expect(domAttributes({ autofocus: true, disabled: false, rows: 3, value: 'a' }))
      .toEqual({ autofocus: '', rows: '3', value: 'a' })
  })
})
