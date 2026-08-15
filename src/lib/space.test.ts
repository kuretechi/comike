import { describe, expect, it } from 'vitest'
import { compareByRoute, formatSpace, formatSpaceWithHall, parseSpace } from './space'
import type { Circle } from '../types'

describe('parseSpace', () => {
  it('ハイフンあり・なしの両方を解釈する', () => {
    expect(parseSpace('あ-12a')).toEqual({ block: 'あ', number: 12, ab: 'a' })
    expect(parseSpace('あ12a')).toEqual({ block: 'あ', number: 12, ab: 'a' })
  })

  it('ab 表記と全角数字を解釈する', () => {
    expect(parseSpace('ア－０５ab')).toEqual({ block: 'ア', number: 5, ab: 'ab' })
  })

  it('日程やホールの前置きを無視する', () => {
    expect(parseSpace('2日目 東 け-45b')).toEqual({ block: 'け', number: 45, ab: 'b' })
  })

  it('a/b が省略された場合は a とみなす', () => {
    expect(parseSpace('C21')).toEqual({ block: 'C', number: 21, ab: 'a' })
  })

  it('ブロックごとの最大スペース番号を超える入力は null を返す', () => {
    // ぬ (西1) は 26 スペースまで
    expect(parseSpace('ぬ-20a')).toEqual({ block: 'ぬ', number: 20, ab: 'a' })
    expect(parseSpace('ぬ-40a')).toBeNull()
  })

  it('不正な入力は null を返す', () => {
    expect(parseSpace('')).toBeNull()
    expect(parseSpace('12a')).toBeNull()
    expect(parseSpace('あ-999a')).toBeNull()
  })
})

describe('formatSpace', () => {
  it('番号を2桁でゼロ埋めする', () => {
    expect(formatSpace({ block: 'あ', number: 5, ab: 'ab' })).toBe('あ-05ab')
  })

  it('ホール名を付与できる', () => {
    expect(formatSpaceWithHall({ block: 'あ', number: 5, ab: 'a' })).toBe('西2 あ-05a')
  })

  it('ホールをまたぐ壁ブロックは番号でホールを判定する', () => {
    expect(formatSpaceWithHall({ block: 'ア', number: 5, ab: 'a' })).toBe('東1 ア-05a')
    expect(formatSpaceWithHall({ block: 'ア', number: 40, ab: 'a' })).toBe('東2 ア-40a')
  })
})

function circle(partial: Partial<Circle>): Circle {
  return {
    id: 'x',
    day: 1,
    block: 'あ',
    number: 1,
    ab: 'a',
    name: 'n',
    author: '',
    priority: 'want',
    items: '',
    note: '',
    done: false,
    ...partial,
  }
}

describe('compareByRoute', () => {
  it('日程 → ブロック順 → 番号 の順に並ぶ', () => {
    const sorted = [
      circle({ id: '1', day: 2, block: 'あ', number: 1 }),
      circle({ id: '2', day: 1, block: 'い', number: 1 }),
      circle({ id: '3', day: 1, block: 'あ', number: 30 }),
      circle({ id: '4', day: 1, block: 'あ', number: 2 }),
    ].sort(compareByRoute)
    expect(sorted.map((item) => item.id)).toEqual(['4', '3', '2', '1'])
  })
})
