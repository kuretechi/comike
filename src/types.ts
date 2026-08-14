export type DayNumber = 1 | 2 | 3

export type Priority = 'must' | 'want' | 'check'

export interface Circle {
  id: string
  /** 開催日 (1日目〜3日目) */
  day: DayNumber
  /** ブロック記号 (例: "あ", "ア", "A") */
  block: string
  /** スペース番号 (1〜) */
  number: number
  /** a / b の別。ab を確保している場合は 'ab' */
  ab: 'a' | 'b' | 'ab'
  name: string
  author: string
  priority: Priority
  /** 購入予定物 */
  items: string
  note: string
  /** 購入済みチェック */
  done: boolean
}

export type CircleDraft = Omit<Circle, 'id'>

export interface BlockLayout {
  label: string
  spaces: number
}

export interface HallLayout {
  id: string
  name: string
  area: string
  blocks: BlockLayout[]
}

export interface SpaceRef {
  block: string
  number: number
  ab: 'a' | 'b'
}
