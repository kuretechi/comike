import { placementOf } from './venue'
import type { BlockLayout, Circle, HallLayout } from '../types'

/**
 * 公式配置図から起こした実寸（メートル）の座標系。
 * ルート最適化と経路描画で共通に使う。
 */
export interface Point {
  x: number
  y: number
}

/** 壁サークルの列とホール内の島との間隔 */
export const WALL_OFFSET = 4
/** 同じ長机に並ぶ a / b のずれ */
const AB_OFFSET = 0.45

/** 島の上端から数えて index 行目 (0 始まり) の中心 y */
function rowY(block: BlockLayout, index: number, pitch: number): number {
  let remaining = index
  for (const segment of block.segments) {
    if (remaining < segment.rows) return segment.y + (remaining + 0.5) * pitch
    remaining -= segment.rows
  }
  const last = block.segments[block.segments.length - 1]
  return last.y + (last.rows - 0.5) * pitch
}

/**
 * 島の番号は右列を下から上へ 1..rows、左列を上から下へ rows+1..spaces と進む
 * （公式配置図の採番と同じ）。
 */
export function localPoint(
  hall: HallLayout,
  block: BlockLayout,
  number: number,
  ab: 'a' | 'b' | 'ab',
): Point {
  const pitch = hall.spacePitch
  const shift = ab === 'a' ? -AB_OFFSET : ab === 'b' ? AB_OFFSET : 0
  if (block.wall) {
    const index = number - block.numberFrom
    return {
      x: hall.width - (index + 0.5) * pitch + shift,
      y: -WALL_OFFSET,
    }
  }
  const rows = block.spaces / 2
  const rightColumn = number <= rows
  const index = rightColumn ? rows - number : number - rows - 1
  return {
    x: block.x + hall.stripWidth * (rightColumn ? 0.75 : 0.25),
    y: rowY(block, index, pitch) + shift,
  }
}

/** ブロック記号・スペース番号・a/b から会場内の座標（メートル）を求める */
export function spacePoint(block: string, number: number, ab: 'a' | 'b' | 'ab'): Point | null {
  const placement = placementOf(block, number)
  if (!placement) return null
  const local = localPoint(placement.hall, placement.block, number, ab)
  return {
    x: placement.hall.origin.x + local.x,
    y: placement.hall.origin.y + local.y,
  }
}

export function circlePoint(circle: Circle): Point | null {
  return spacePoint(circle.block, circle.number, circle.ab)
}

/** 東展示棟のエントランス側。ルートの始点に使う。 */
export const ENTRANCE: Point = { x: 200, y: 110 }

/**
 * 通路は縦横にしか歩けないのでマンハッタン距離で見積もる。
 */
export function walkDistance(a: Point, b: Point): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y)
}
