import type { Circle } from '../types'

const STORAGE_KEY = 'comiket-map:circles:v1'

export function loadCircles(): Circle[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed as Circle[]
  } catch {
    return []
  }
}

export function saveCircles(circles: Circle[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(circles))
  } catch {
    // 保存に失敗しても操作は継続させる
  }
}

export function createId(): string {
  return `c_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}
