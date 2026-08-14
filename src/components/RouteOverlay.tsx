import { useCallback, useEffect, useLayoutEffect, useState, type RefObject } from 'react'
import { cellKey, occupiedCells } from '../lib/space'
import type { RoutePlan } from '../lib/route'
import type { DayNumber } from '../types'

interface RouteOverlayProps {
  plan: RoutePlan
  day: DayNumber
  /** マップ本体（位置の基準になる要素） */
  canvasRef: RefObject<HTMLDivElement | null>
  /** 再計測のきっかけにする値（表示倍率など） */
  zoom: number
}

interface Marker {
  id: string
  order: number
  x: number
  y: number
}

/**
 * ルートの各スペースの実際の描画位置を DOM から測って、線と順番を重ねて描く。
 * セルは 7x6px 程度で数字を入れられないため、SVG のオーバーレイにしている。
 */
export default function RouteOverlay({ plan, day, canvasRef, zoom }: RouteOverlayProps) {
  const [markers, setMarkers] = useState<Marker[]>([])

  const measure = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const origin = canvas.getBoundingClientRect()
    const next: Marker[] = []
    plan.stops.forEach((stop, index) => {
      const [ab] = occupiedCells(stop.circle)
      const key = cellKey(day, stop.circle.block, stop.circle.number, ab)
      const cell = canvas.querySelector<HTMLElement>(`[data-cell="${CSS.escape(key)}"]`)
      if (!cell) return
      const rect = cell.getBoundingClientRect()
      next.push({
        id: stop.circle.id,
        order: index + 1,
        x: rect.left - origin.left + canvas.scrollLeft + rect.width / 2,
        y: rect.top - origin.top + canvas.scrollTop + rect.height / 2,
      })
    })
    setMarkers(next)
  }, [canvasRef, day, plan])

  useLayoutEffect(() => {
    measure()
  }, [measure, zoom])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const observer = new ResizeObserver(measure)
    observer.observe(canvas)
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [canvasRef, measure])

  if (markers.length === 0) return null

  return (
    <svg className="route-overlay" aria-hidden="true">
      <polyline
        className="route-overlay__path"
        points={markers.map((marker) => `${marker.x},${marker.y}`).join(' ')}
      />
      {markers.map((marker) => (
        <g key={marker.id} className="route-overlay__stop">
          <circle cx={marker.x} cy={marker.y} r={7} />
          <text x={marker.x} y={marker.y} dy="0.35em">
            {marker.order}
          </text>
        </g>
      ))}
    </svg>
  )
}
