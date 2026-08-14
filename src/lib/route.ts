import { ENTRANCE, circlePoint, walkDistance, type Point } from '../data/geometry'
import type { Circle } from '../types'

export interface RouteStop {
  circle: Circle
  /** 直前の地点からの移動距離 (m) */
  legDistance: number
  /** 入口からの累積距離 (m) */
  cumulativeDistance: number
}

export interface RoutePlan {
  stops: RouteStop[]
  /** 入口から最後のサークルまでの総移動距離 (m) */
  totalDistance: number
  estimatedMinutes: number
  /** 会場レイアウトに無いブロックのため順路に含められなかったサークル */
  skipped: Circle[]
}

/** 混雑した会場内の歩行速度 (m/分) */
const WALK_SPEED = 50
/** 1サークルあたりの滞在時間 (分) */
const STOP_MINUTES = 3
/** 2-opt の打ち切り回数（スイープ単位） */
const MAX_SWEEPS = 50

/** 入口から順に最も近い未訪問サークルを選ぶ */
function nearestNeighbor(points: Point[]): number[] {
  const remaining = new Set(points.map((_, index) => index))
  const order: number[] = []
  let current = ENTRANCE
  while (remaining.size > 0) {
    let best = -1
    let bestDistance = Infinity
    for (const index of remaining) {
      const distance = walkDistance(current, points[index])
      if (distance < bestDistance) {
        bestDistance = distance
        best = index
      }
    }
    order.push(best)
    remaining.delete(best)
    current = points[best]
  }
  return order
}

function pathLength(order: number[], points: Point[]): number {
  let total = 0
  let previous = ENTRANCE
  for (const index of order) {
    total += walkDistance(previous, points[index])
    previous = points[index]
  }
  return total
}

/**
 * 始点（入口）を固定したまま区間を反転させる 2-opt。
 * 終点は固定しない（最後のサークルで終わり）ので、末尾を含む区間も反転候補になる。
 */
function twoOpt(order: number[], points: Point[]): number[] {
  const result = [...order]
  const at = (index: number): Point => (index < 0 ? ENTRANCE : points[result[index]])

  for (let sweep = 0; sweep < MAX_SWEEPS; sweep += 1) {
    let improved = false
    for (let i = 0; i < result.length - 1; i += 1) {
      for (let j = i + 1; j < result.length; j += 1) {
        const before =
          walkDistance(at(i - 1), at(i)) +
          (j + 1 < result.length ? walkDistance(at(j), at(j + 1)) : 0)
        const after =
          walkDistance(at(i - 1), at(j)) +
          (j + 1 < result.length ? walkDistance(at(i), at(j + 1)) : 0)
        if (after < before - 1e-9) {
          result.splice(i, j - i + 1, ...result.slice(i, j + 1).reverse())
          improved = true
        }
      }
    }
    if (!improved) break
  }
  return result
}

/**
 * 入口を起点に、渡されたサークルを最短で回る順路を組み立てる。
 * 最近傍法で初期解を作り、2-opt で交差や往復を潰す。
 */
export function planRoute(circles: Circle[]): RoutePlan {
  const targets: Circle[] = []
  const points: Point[] = []
  const skipped: Circle[] = []

  for (const circle of circles) {
    const point = circlePoint(circle)
    if (point) {
      targets.push(circle)
      points.push(point)
    } else {
      skipped.push(circle)
    }
  }

  const order = targets.length > 2 ? twoOpt(nearestNeighbor(points), points) : nearestNeighbor(points)

  const stops: RouteStop[] = []
  let previous = ENTRANCE
  let cumulative = 0
  for (const index of order) {
    const point = points[index]
    const legDistance = walkDistance(previous, point)
    cumulative += legDistance
    stops.push({ circle: targets[index], legDistance, cumulativeDistance: cumulative })
    previous = point
  }

  return {
    stops,
    totalDistance: cumulative,
    estimatedMinutes: Math.round(cumulative / WALK_SPEED + stops.length * STOP_MINUTES),
    skipped,
  }
}

export { pathLength as routeLength }
