import type { Circle, DayNumber, Priority } from '../types'
import { formatSpace, parseSpace } from './space'

export const CSV_HEADER = ['day', 'space', 'name', 'author', 'priority', 'items', 'note', 'done']

const PRIORITIES: Priority[] = ['must', 'want', 'check']

export interface ImportResult {
  circles: Omit<Circle, 'id'>[]
  errors: string[]
}

function splitCsvLine(line: string): string[] {
  const cells: string[] = []
  let current = ''
  let quoted = false
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i]
    if (quoted) {
      if (char === '"') {
        if (line[i + 1] === '"') {
          current += '"'
          i += 1
        } else {
          quoted = false
        }
      } else {
        current += char
      }
    } else if (char === '"') {
      quoted = true
    } else if (char === ',') {
      cells.push(current)
      current = ''
    } else {
      current += char
    }
  }
  cells.push(current)
  return cells.map((cell) => cell.trim())
}

function escapeCsv(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
}

export function toCsv(circles: Circle[]): string {
  const rows = circles.map((circle) =>
    [
      String(circle.day),
      formatSpace(circle),
      circle.name,
      circle.author,
      circle.priority,
      circle.items,
      circle.note,
      circle.done ? '1' : '0',
    ]
      .map(escapeCsv)
      .join(','),
  )
  return [CSV_HEADER.join(','), ...rows].join('\n')
}

export function fromCsv(text: string): ImportResult {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)

  if (lines.length === 0) return { circles: [], errors: ['ファイルが空です'] }

  const first = splitCsvLine(lines[0])
  const hasHeader = first[0]?.toLowerCase() === 'day'
  const body = hasHeader ? lines.slice(1) : lines

  const circles: Omit<Circle, 'id'>[] = []
  const errors: string[] = []

  body.forEach((line, index) => {
    const rowNumber = index + (hasHeader ? 2 : 1)
    const cells = splitCsvLine(line)
    const day = Number(cells[0]) as DayNumber
    if (![1, 2, 3].includes(day)) {
      errors.push(`${rowNumber}行目: 日程が不正です (${cells[0] || '空'})`)
      return
    }
    const space = parseSpace(cells[1] ?? '')
    if (!space) {
      errors.push(`${rowNumber}行目: スペース表記を解釈できません (${cells[1] || '空'})`)
      return
    }
    const name = cells[2] ?? ''
    if (!name) {
      errors.push(`${rowNumber}行目: サークル名が空です`)
      return
    }
    const priority = cells[4] as Priority
    circles.push({
      day,
      block: space.block,
      number: space.number,
      ab: space.ab,
      name,
      author: cells[3] ?? '',
      priority: PRIORITIES.includes(priority) ? priority : 'want',
      items: cells[5] ?? '',
      note: cells[6] ?? '',
      done: cells[7] === '1' || cells[7]?.toLowerCase() === 'true',
    })
  })

  return { circles, errors }
}
