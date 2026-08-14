import { HALLS, MAX_SPACE_NUMBER } from './venue'
import type { Circle } from '../types'

/**
 * マップの模式レイアウトに実寸っぽい距離（メートル）を与えたモデル。
 * ルート最適化と経路描画で共通の座標系として使う。
 */
export interface Point {
  x: number
  y: number
}

/** スペース1つあたりの間口 */
const SPACE_PITCH = 1.8
/** 隣のブロック（島）までの距離 */
const BLOCK_PITCH = 7
/** 同じブロック内の a / b は背中合わせで別通路に面する */
const AB_OFFSET = 1.5
/** 島の端から次のホールへ移動するための余白 */
const HALL_GAP = 40
/** 展示棟をまたぐ移動 */
const AREA_GAP = 150

const HALL_DEPTH = MAX_SPACE_NUMBER * SPACE_PITCH

interface HallOrigin extends Point {
  area: string
}

const HALL_ORIGINS = new Map<string, HallOrigin>()
{
  const areas = [...new Set(HALLS.map((hall) => hall.area))]
  areas.forEach((area, areaIndex) => {
    let x = 0
    for (const hall of HALLS.filter((candidate) => candidate.area === area)) {
      HALL_ORIGINS.set(hall.id, { x, y: areaIndex * (HALL_DEPTH + AREA_GAP), area })
      x += hall.blocks.length * BLOCK_PITCH + HALL_GAP
    }
  })
}

interface BlockPosition {
  hallId: string
  indexInHall: number
}

const BLOCK_POSITIONS = new Map<string, BlockPosition>()
for (const hall of HALLS) {
  hall.blocks.forEach((block, indexInHall) => {
    BLOCK_POSITIONS.set(block.label, { hallId: hall.id, indexInHall })
  })
}

/** ブロック記号・スペース番号・a/b から会場内の座標（メートル）を求める */
export function spacePoint(block: string, number: number, ab: 'a' | 'b' | 'ab'): Point | null {
  const position = BLOCK_POSITIONS.get(block)
  if (!position) return null
  const origin = HALL_ORIGINS.get(position.hallId)
  if (!origin) return null
  // 'ab' は2スペース分の中央に立つものとして扱う
  const abShift = ab === 'a' ? -AB_OFFSET : ab === 'b' ? AB_OFFSET : 0
  return {
    x: origin.x + position.indexInHall * BLOCK_PITCH + abShift,
    y: origin.y + (number - 0.5) * SPACE_PITCH,
  }
}

export function circlePoint(circle: Circle): Point | null {
  return spacePoint(circle.block, circle.number, circle.ab)
}

/** 会場の入口（東展示棟の手前側）。ルートの始点に使う。 */
export const ENTRANCE: Point = { x: 0, y: -HALL_GAP }

/**
 * 通路は縦横にしか歩けないのでマンハッタン距離で見積もる。
 */
export function walkDistance(a: Point, b: Point): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y)
}
