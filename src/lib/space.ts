import { ALL_BLOCK_LABELS, MAX_SPACE_NUMBER, hallOfBlock } from '../data/venue'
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

  const candidates = ALL_BLOCK_LABELS.filter((label) => text.includes(label))
  if (candidates.length === 0) return null
  // 最も後ろに現れるブロック記号を採用する（「東 あ-12a」のような前置きを無視するため）
  const block = candidates.reduce((best, label) =>
    text.lastIndexOf(label) > text.lastIndexOf(best) ? label : best,
  )

  const rest = text.slice(text.lastIndexOf(block) + block.length)
  const match = /^-?(\d{1,3})(ab|AB|a|b|A|B)?/.exec(rest)
  if (!match) return null

  const number = Number(match[1])
  if (!Number.isInteger(number) || number < 1 || number > MAX_SPACE_NUMBER) return null

  const suffix = (match[2] ?? 'a').toLowerCase()
  const ab = suffix === 'ab' ? 'ab' : (suffix as 'a' | 'b')
  return { block, number, ab }
}

export function formatSpace(space: ParsedSpace): string {
  return `${space.block}-${String(space.number).padStart(2, '0')}${space.ab}`
}

export function formatSpaceWithHall(space: ParsedSpace): string {
  const hall = hallOfBlock(space.block)
  return hall ? `${hall.name} ${formatSpace(space)}` : formatSpace(space)
}

/** 一つのサークルが占有するスペース (ab の場合は 2 つ) を列挙する */
export function occupiedCells(circle: Circle): ('a' | 'b')[] {
  return circle.ab === 'ab' ? ['a', 'b'] : [circle.ab]
}

export function cellKey(day: DayNumber, block: string, number: number, ab: 'a' | 'b'): string {
  return `${day}/${block}/${number}/${ab}`
}

/** 会場を歩く順番（ホール → ブロック → 番号）に並べる */
export function compareByRoute(a: Circle, b: Circle): number {
  if (a.day !== b.day) return a.day - b.day
  const hallA = hallOfBlock(a.block)
  const hallB = hallOfBlock(b.block)
  const indexA = hallA ? ALL_BLOCK_LABELS.indexOf(a.block) : Number.MAX_SAFE_INTEGER
  const indexB = hallB ? ALL_BLOCK_LABELS.indexOf(b.block) : Number.MAX_SAFE_INTEGER
  if (indexA !== indexB) return indexA - indexB
  if (a.number !== b.number) return a.number - b.number
  return a.ab.localeCompare(b.ab)
}
