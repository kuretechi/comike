import { describe, expect, it } from 'vitest'
import { fromCsv, toCsv } from './csv'
import type { Circle } from '../types'

const circles: Circle[] = [
  {
    id: 'a',
    day: 1,
    block: 'あ',
    number: 12,
    ab: 'a',
    name: 'ねこ, あるき',
    author: '猫田',
    priority: 'must',
    items: '新刊',
    note: '「開場直後」',
    done: false,
  },
]

describe('csv', () => {
  it('カンマを含む値をクォートして書き出す', () => {
    const csv = toCsv(circles)
    expect(csv.split('\n')[1]).toContain('"ねこ, あるき"')
  })

  it('書き出したCSVを読み戻せる', () => {
    const { circles: parsed, errors } = fromCsv(toCsv(circles))
    expect(errors).toEqual([])
    expect(parsed).toHaveLength(1)
    expect(parsed[0]).toMatchObject({ day: 1, block: 'あ', number: 12, ab: 'a', name: 'ねこ, あるき' })
  })

  it('ヘッダー無しでも読み込める', () => {
    const { circles: parsed } = fromCsv('2,ア-05ab,サークルA,,want,,,0')
    expect(parsed[0]).toMatchObject({ day: 2, block: 'ア', number: 5, ab: 'ab' })
  })

  it('不正な行はエラーとして報告し他の行は取り込む', () => {
    const { circles: parsed, errors } = fromCsv(
      ['day,space,name', '9,あ-01a,だめ', '1,,名前だけ', '1,い-02b,OK'].join('\n'),
    )
    expect(parsed).toHaveLength(1)
    expect(errors).toHaveLength(2)
  })
})
