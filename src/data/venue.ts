import layout from './venue-layout.json'
import type { BlockLayout, HallLayout } from '../types'

/**
 * 会場レイアウトは公式「コミックマーケット108 サークルスペース地図」を
 * `tools/build_venue_layout.py` で解析した実配置データ。
 * C109 の配置図は未公開のため、暫定的に C108 の配置を使っている。
 */

/** 壁サークルは島ではなくホール上辺の壁沿いに並ぶ */
function wallBlock(hall: (typeof layout.halls)[number]): BlockLayout {
  return {
    label: hall.wall.label,
    spaces: hall.wall.spaces,
    numberFrom: hall.wall.numberFrom,
    x: 0,
    segments: [],
    wall: true,
  }
}

export const HALLS: HallLayout[] = layout.halls.map((hall) => ({
  id: hall.id,
  name: hall.name,
  area: hall.area,
  origin: hall.origin,
  stripWidth: hall.stripWidth,
  spacePitch: hall.spacePitch,
  width: hall.width,
  depth: hall.depth,
  blocks: [
    wallBlock(hall),
    ...hall.blocks.map((block) => ({ ...block, numberFrom: 1, wall: false })),
  ],
}))

export const AREAS: string[] = [...new Set(HALLS.map((hall) => hall.area))]

interface Placement {
  hall: HallLayout
  block: BlockLayout
}

/** 壁ブロックは複数ホールにまたがるので、記号ごとに配置を配列で持つ */
const PLACEMENTS = new Map<string, Placement[]>()
for (const hall of HALLS) {
  for (const block of hall.blocks) {
    const list = PLACEMENTS.get(block.label)
    if (list) list.push({ hall, block })
    else PLACEMENTS.set(block.label, [{ hall, block }])
  }
}

function contains(block: BlockLayout, number: number): boolean {
  return number >= block.numberFrom && number < block.numberFrom + block.spaces
}

/** ブロック記号とスペース番号から配置を引く */
export function placementOf(block: string, number: number): Placement | undefined {
  const list = PLACEMENTS.get(block)
  if (!list) return undefined
  return list.find((placement) => contains(placement.block, number)) ?? list[0]
}

export function hallOfSpace(block: string, number: number): HallLayout | undefined {
  return placementOf(block, number)?.hall
}

export function hallOfBlock(block: string): HallLayout | undefined {
  return PLACEMENTS.get(block)?.[0].hall
}

export function isKnownBlock(block: string): boolean {
  return PLACEMENTS.has(block)
}

/** そのブロック記号で存在する最大のスペース番号 */
export function maxSpaceNumber(block: string): number {
  const list = PLACEMENTS.get(block)
  if (!list) return 0
  return Math.max(...list.map(({ block: item }) => item.numberFrom + item.spaces - 1))
}

export const ALL_BLOCK_LABELS: string[] = [...PLACEMENTS.keys()]
