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

/** 通路で分断された島の一区画 */
export interface BlockSegment {
  /** ホール内での上端 (m) */
  y: number
  /** 区画に並ぶ長机の数（1行 = 左右2スペース） */
  rows: number
}

export interface BlockLayout {
  label: string
  /** このホールにあるスペースの数 */
  spaces: number
  /** このホールでの最初のスペース番号 */
  numberFrom: number
  /** ホール内での島の左端 (m) */
  x: number
  segments: BlockSegment[]
  /** 壁サークル（島ではなくホール上辺の壁沿いに並ぶ） */
  wall: boolean
}

export interface HallLayout {
  id: string
  name: string
  area: string
  /** 会場全体での原点 (m) */
  origin: { x: number; y: number }
  /** 島（長机2列）の幅 (m) */
  stripWidth: number
  /** スペース1つの間口 (m) */
  spacePitch: number
  width: number
  depth: number
  blocks: BlockLayout[]
}

export interface SpaceRef {
  block: string
  number: number
  ab: 'a' | 'b'
}
