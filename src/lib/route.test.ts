import { describe, expect, it } from 'vitest'
import { ENTRANCE, circlePoint, walkDistance } from '../data/geometry'
import { planRoute, routeLength } from './route'
import type { Circle, Priority } from '../types'

function circle(id: string, block: string, number: number, priority: Priority = 'want'): Circle {
  return {
    id,
    day: 1,
    block,
    number,
    ab: 'a',
    name: id,
    author: '',
    priority,
    items: '',
    note: '',
    done: false,
  }
}

function lengthOf(circles: Circle[]): number {
  let total = 0
  let previous = ENTRANCE
  for (const target of circles) {
    const point = circlePoint(target)
    if (!point) throw new Error(`no point for ${target.block}`)
    total += walkDistance(previous, point)
    previous = point
  }
  return total
}

describe('planRoute', () => {
  it('空のリストでは何も返さない', () => {
    const plan = planRoute([])
    expect(plan.stops).toEqual([])
    expect(plan.totalDistance).toBe(0)
    expect(plan.estimatedMinutes).toBe(0)
  })

  it('全てのサークルをちょうど一度ずつ訪問する', () => {
    const circles = [
      circle('a', 'あ', 40),
      circle('b', 'ソ', 8),
      circle('c', 'け', 45),
      circle('d', 'C', 21),
      circle('e', 'ア', 5),
    ]
    const plan = planRoute(circles)
    expect(plan.stops.map((stop) => stop.circle.id).sort()).toEqual(['a', 'b', 'c', 'd', 'e'])
  })

  it('登録順に回るより短い順路を返す', () => {
    // 東 → 南 → 東 → 南 と往復する並び
    const circles = [
      circle('a', 'あ', 10),
      circle('b', 'C', 20),
      circle('c', 'い', 12),
      circle('d', 'D', 22),
      circle('e', 'う', 14),
    ]
    const plan = planRoute(circles)
    expect(plan.totalDistance).toBeLessThan(lengthOf(circles))
  })

  it('同じブロック内は近い順に並ぶ', () => {
    // 壁ブロック「あ」は番号が大きいほど西2の入口側（左）に並ぶ
    const circles = [circle('c', 'あ', 50), circle('a', 'あ', 3), circle('b', 'あ', 20)]
    const plan = planRoute(circles)
    expect(plan.stops.map((stop) => stop.circle.number)).toEqual([50, 20, 3])
  })

  it('同じ島の中は隣り合う番号を続けて回る', () => {
    const circles = [circle('c', 'い', 30), circle('a', 'い', 2), circle('b', 'い', 4)]
    const plan = planRoute(circles)
    const numbers = plan.stops.map((stop) => stop.circle.number)
    expect(numbers.indexOf(4) - numbers.indexOf(2)).toBe(1)
  })

  it('累積距離と総距離が一致する', () => {
    const plan = planRoute([circle('a', 'あ', 10), circle('b', 'す', 30), circle('c', 'ヘ', 2)])
    const last = plan.stops.at(-1)
    expect(last?.cumulativeDistance).toBeCloseTo(plan.totalDistance)
    expect(plan.totalDistance).toBeCloseTo(routeLength(
      plan.stops.map((_, index) => index),
      plan.stops.map((stop) => circlePoint(stop.circle)!),
    ))
  })

  it('会場に無いブロックは skipped に入れる', () => {
    const unknown = { ...circle('x', 'あ', 1), block: '★' }
    const plan = planRoute([circle('a', 'あ', 10), unknown])
    expect(plan.stops).toHaveLength(1)
    expect(plan.skipped.map((item) => item.id)).toEqual(['x'])
  })

  it('所要時間は移動時間と滞在時間を含む', () => {
    const plan = planRoute([circle('a', 'あ', 10), circle('b', 'あ', 12)])
    expect(plan.estimatedMinutes).toBeGreaterThanOrEqual(6)
  })
})
