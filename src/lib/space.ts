import { ALL_BLOCK_LABELS, hallOfSpace, maxSpaceNumber } from '../data/venue'
import type { Circle, DayNumber } from '../types'

export interface ParsedSpace {
  block: string
  number: number
  ab: 'a' | 'b' | 'ab'
}

const FULLWIDTH_DIGITS = '０１２３４５６７８９'

function normalize(input: string): string {
  return input
    .trim()
    .replace(/[０-９]/g, (char) => String(FULLWIDTH_DIGITS.indexOf(char)))
    .replace(/[ＡＢ]/g, (char) => (char === 'Ａ' ? 'A' : 'B'))
    .replace(/[‐–—ー−ｰ－]/g, '-')
    .replace(/\s+/g, '')
}

/**
 * 「あ-12a」「あ12ab」「東あ-12a」「2日目あ12a」などの表記からスペースを取り出す。
 */
export function parseSpace(input: string): ParsedSpace | null {
  const text = normalize(input)
  if (!text) return null

  // 最も後ろに現れるブロック記号から順に試す
  // （「東 あ-12a」の前置きや、末尾の a/b を南ホールの記号と取り違えないため）
  const candidates = ALL_BLOCK_LABELS.filter((label) => text.includes(label)).sort(
    (a, b) => text.lastIndexOf(b) - text.lastIndexOf(a),
  )

  for (const block of candidates) {
    const rest = text.slice(text.lastIndexOf(block) + block.length)
    const match = /^-?(\d{1,3})(ab|AB|a|b|A|B)?/.exec(rest)
    if (!match) continue

    const number = Number(match[1])
    if (number < 1 || number > maxSpaceNumber(block)) continue

    const suffix = (match[2] ?? 'a').toLowerCase()
    const ab = suffix === 'ab' ? 'ab' : (suffix as 'a' | 'b')
    return { block, number, ab }
  }
  return null
}

export function formatSpace(space: ParsedSpace): string {
  return `${space.block}-${String(space.number).padStart(2, '0')}${space.ab}`
}

export function formatSpaceWithHall(space: ParsedSpace): string {
  const hall = hallOfSpace(space.block, space.number)
  return hall ? `${hall.name} ${formatSpace(space)}` : formatSpace(space)
}

/** 一つのサークルが占有するスペース (ab の場合は 2 つ) を列挙する */
export function occupiedCells(circle: Circle): ('a' | 'b')[] {
  return circle.ab === 'ab' ? ['a', 'b'] : [circle.ab]
}

export function cellKey(day: DayNumber, block: string, number: number, ab: 'a' | 'b'): string {
  return `${day}/${block}/${number}/${ab}`
}

/** 会場レイアウトに無いブロックは最後に並べる */
function blockOrder(block: string): number {
  const index = ALL_BLOCK_LABELS.indexOf(block)
  return index < 0 ? Number.MAX_SAFE_INTEGER : index
}

/** 会場を歩く順番（ホール → ブロック → 番号）に並べる */
export function compareByRoute(a: Circle, b: Circle): number {
  if (a.day !== b.day) return a.day - b.day
  const indexA = blockOrder(a.block)
  const indexB = blockOrder(b.block)
  if (indexA !== indexB) return indexA - indexB
  if (a.number !== b.number) return a.number - b.number
  return a.ab.localeCompare(b.ab)
}
