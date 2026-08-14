import type { HallLayout } from '../types'

const HIRAGANA = [...'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん']
const KATAKANA = [...'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン']
const ALPHABET = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']

const BLOCK_LABELS = [...HIRAGANA, ...KATAKANA, ...ALPHABET]

const SPACES_PER_BLOCK = 60

interface HallSpec {
  id: string
  name: string
  area: string
  blockCount: number
}

/**
 * C109 (2026冬) の使用ホール構成にあわせた模式レイアウト。
 * 東4〜6ホールは工事のため使用不可。
 * 実際のブロック配置は開催回ごとに変わるため、ここでは
 * 「ホールごとに連番のブロック記号が並ぶ」模式図として描画する。
 */
const HALL_SPECS: HallSpec[] = [
  { id: 'e1', name: '東1', area: '東展示棟', blockCount: 12 },
  { id: 'e2', name: '東2', area: '東展示棟', blockCount: 12 },
  { id: 'e3', name: '東3', area: '東展示棟', blockCount: 12 },
  { id: 'e7', name: '東7', area: '東展示棟', blockCount: 14 },
  { id: 'e8', name: '東8', area: '東展示棟', blockCount: 14 },
  { id: 'w1', name: '西1', area: '西展示棟', blockCount: 10 },
  { id: 'w2', name: '西2', area: '西展示棟', blockCount: 10 },
  { id: 's1', name: '南1', area: '南展示棟', blockCount: 8 },
  { id: 's2', name: '南2', area: '南展示棟', blockCount: 8 },
  { id: 's3', name: '南3', area: '南展示棟', blockCount: 8 },
  { id: 's4', name: '南4', area: '南展示棟', blockCount: 8 },
]

function buildHalls(): HallLayout[] {
  let cursor = 0
  return HALL_SPECS.map((spec) => {
    const labels = BLOCK_LABELS.slice(cursor, cursor + spec.blockCount)
    cursor += spec.blockCount
    return {
      id: spec.id,
      name: spec.name,
      area: spec.area,
      blocks: labels.map((label) => ({ label, spaces: SPACES_PER_BLOCK })),
    }
  })
}

export const HALLS: HallLayout[] = buildHalls()

export const AREAS: string[] = [...new Set(HALLS.map((hall) => hall.area))]

const BLOCK_TO_HALL = new Map<string, HallLayout>()
for (const hall of HALLS) {
  for (const block of hall.blocks) {
    BLOCK_TO_HALL.set(block.label, hall)
  }
}

export function hallOfBlock(block: string): HallLayout | undefined {
  return BLOCK_TO_HALL.get(block)
}

export function isKnownBlock(block: string): boolean {
  return BLOCK_TO_HALL.has(block)
}

export const ALL_BLOCK_LABELS: string[] = HALLS.flatMap((hall) =>
  hall.blocks.map((block) => block.label),
)

export const MAX_SPACE_NUMBER = SPACES_PER_BLOCK
