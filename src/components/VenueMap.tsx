import { memo, useEffect, useMemo, useRef, type RefObject } from 'react'
import { AREAS, HALLS, hallOfSpace } from '../data/venue'
import { WALL_OFFSET } from '../data/geometry'
import { cellKey, occupiedCells } from '../lib/space'
import type { RoutePlan } from '../lib/route'
import RouteOverlay from './RouteOverlay'
import type { BlockLayout, Circle, DayNumber, HallLayout } from '../types'

interface VenueMapProps {
  day: DayNumber
  circles: Circle[]
  selectedId: string | null
  onSelect: (id: string) => void
  zoom: number
  onZoom: (zoom: number) => void
  route: RoutePlan | null
}

export const MIN_ZOOM = 0.6
export const MAX_ZOOM = 3

function clampZoom(value: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value))
}

function distance(touches: TouchList): number {
  const [a, b] = [touches[0], touches[1]]
  return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
}

/** 2本指のピンチで表示倍率を変える（1本指のときは通常のスクロール） */
function usePinchZoom(
  ref: RefObject<HTMLDivElement | null>,
  zoom: number,
  onZoom: (zoom: number) => void,
) {
  const gesture = useRef<{ distance: number; zoom: number } | null>(null)
  const latestZoom = useRef(zoom)
  latestZoom.current = zoom

  useEffect(() => {
    const element = ref.current
    if (!element) return

    function start(event: TouchEvent) {
      if (event.touches.length !== 2) return
      gesture.current = { distance: distance(event.touches), zoom: latestZoom.current }
    }

    function move(event: TouchEvent) {
      const from = gesture.current
      if (!from || event.touches.length !== 2) return
      event.preventDefault()
      onZoom(clampZoom(from.zoom * (distance(event.touches) / from.distance)))
    }

    function end(event: TouchEvent) {
      if (event.touches.length < 2) gesture.current = null
    }

    element.addEventListener('touchstart', start, { passive: true })
    element.addEventListener('touchmove', move, { passive: false })
    element.addEventListener('touchend', end)
    element.addEventListener('touchcancel', end)
    return () => {
      element.removeEventListener('touchstart', start)
      element.removeEventListener('touchmove', move)
      element.removeEventListener('touchend', end)
      element.removeEventListener('touchcancel', end)
    }
  }, [ref, onZoom])
}

type CellMap = Map<string, Circle>

/** メートル単位の座標を CSS の長さに直す */
function m(value: number): string {
  return `calc(${value} * var(--m))`
}

interface SpaceProps {
  day: DayNumber
  label: string
  number: number
  cells: CellMap
  selectedId: string | null
  onSelect: (id: string) => void
}

/** 長机1本 (= a / b の2サークル) */
const Space = memo(function Space({
  day,
  label,
  number,
  cells,
  selectedId,
  onSelect,
}: SpaceProps) {
  return (
    <div className="space">
      {(['a', 'b'] as const).map((ab) => {
        const circle = cells.get(cellKey(day, label, number, ab))
        const classes = ['cell']
        if (circle) {
          classes.push('cell--taken', `cell--${circle.priority}`)
          if (circle.done) classes.push('cell--done')
          if (circle.id === selectedId) classes.push('cell--selected')
        }
        const name = `${label}-${number}${ab}`
        return (
          <button
            key={ab}
            type="button"
            data-cell={cellKey(day, label, number, ab)}
            className={classes.join(' ')}
            disabled={!circle}
            aria-label={circle ? `${name} ${circle.name}` : `${name} 未登録`}
            title={circle ? `${name} ${circle.name}` : undefined}
            onClick={circle ? () => onSelect(circle.id) : undefined}
          />
        )
      })}
    </div>
  )
})

interface BlockMapProps {
  hall: HallLayout
  block: BlockLayout
  day: DayNumber
  cells: CellMap
  selectedId: string | null
  onSelect: (id: string) => void
}

/**
 * 島（長机2列）。公式配置図と同じく、右列は下から上へ 1..rows、
 * 左列は上から下へ rows+1..spaces の順に番号が振られる。
 */
const IslandMap = memo(function IslandMap({ hall, block, ...rest }: BlockMapProps) {
  const rows = block.spaces / 2
  let rowIndex = 0
  return (
    <>
      {block.segments.map((segment) => {
        const start = rowIndex
        rowIndex += segment.rows
        return (
          <div
            className="island"
            key={segment.y}
            style={{
              left: m(block.x),
              top: m(segment.y),
              width: m(hall.stripWidth),
              height: m(segment.rows * hall.spacePitch),
            }}
          >
            {Array.from({ length: segment.rows }, (_, index) => {
              const row = start + index
              return (
                <div className="island__row" key={row}>
                  <Space number={rows + 1 + row} label={block.label} {...rest} />
                  <Space number={rows - row} label={block.label} {...rest} />
                </div>
              )
            })}
          </div>
        )
      })}
      <div className="island__label" style={{ left: m(block.x), top: m(hall.depth) }}>
        {block.label}
      </div>
    </>
  )
})

/** 壁サークル。ホール上辺の壁沿いに右から左へ並ぶ。 */
const WallMap = memo(function WallMap({ hall, block, ...rest }: BlockMapProps) {
  return (
    <div
      className="wall"
      style={{
        left: m(hall.width - block.spaces * hall.spacePitch),
        top: m(-WALL_OFFSET - hall.stripWidth / 2),
        height: m(hall.stripWidth / 2),
      }}
    >
      {Array.from({ length: block.spaces }, (_, index) => (
        <Space
          key={index}
          number={block.numberFrom + block.spaces - 1 - index}
          label={block.label}
          {...rest}
        />
      ))}
    </div>
  )
})

interface HallMapProps extends Omit<BlockMapProps, 'block' | 'hall'> {
  hall: HallLayout
  hits: number
}

function HallMap({ hall, hits, ...rest }: HallMapProps) {
  return (
    <div className={`hall${hits > 0 ? ' hall--has-hits' : ''}`}>
      <div className="hall__header">
        <span className="hall__name">{hall.name}</span>
        {hits > 0 && <span className="hall__badge">{hits}</span>}
      </div>
      <div
        className="hall__floor"
        style={{
          width: m(hall.width),
          height: m(hall.depth + WALL_OFFSET + hall.stripWidth),
          paddingTop: m(WALL_OFFSET + hall.stripWidth / 2),
        }}
      >
        <div className="hall__inner">
          {hall.blocks.map((block) =>
            block.wall ? (
              <WallMap key={block.label} hall={hall} block={block} {...rest} />
            ) : (
              <IslandMap key={block.label} hall={hall} block={block} {...rest} />
            ),
          )}
        </div>
      </div>
    </div>
  )
}

export default function VenueMap({
  day,
  circles,
  selectedId,
  onSelect,
  zoom,
  onZoom,
  route,
}: VenueMapProps) {
  const canvasRef = useRef<HTMLDivElement>(null)
  usePinchZoom(canvasRef, zoom, onZoom)

  const cells = useMemo<CellMap>(() => {
    const map: CellMap = new Map()
    for (const circle of circles) {
      for (const ab of occupiedCells(circle)) {
        map.set(cellKey(circle.day, circle.block, circle.number, ab), circle)
      }
    }
    return map
  }, [circles])

  const hitsByHall = useMemo(() => {
    const counts = new Map<string, number>()
    for (const circle of circles) {
      // 壁ブロックは同じ記号が複数ホールにまたがるので番号までみてホールを決める
      const hall = hallOfSpace(circle.block, circle.number)
      if (hall) counts.set(hall.id, (counts.get(hall.id) ?? 0) + 1)
    }
    return counts
  }, [circles])

  // 画面の狭い端末ではリストから選んでも該当スペースが画面外にあることが多い
  const selected = circles.find((circle) => circle.id === selectedId)
  useEffect(() => {
    if (!selected) return
    const key = cellKey(selected.day, selected.block, selected.number, selected.ab === 'b' ? 'b' : 'a')
    canvasRef.current
      ?.querySelector(`[data-cell="${key}"]`)
      ?.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' })
  }, [selected])

  return (
    <div className="venue" style={{ ['--zoom' as string]: zoom }} ref={canvasRef}>
      {route && route.stops.length > 0 && (
        <RouteOverlay plan={route} day={day} canvasRef={canvasRef} zoom={zoom} />
      )}
      {AREAS.map((area) => (
        <section className="area" key={area}>
          <h3 className="area__name">{area}</h3>
          <div className="area__halls">
            {HALLS.filter((hall) => hall.area === area).map((hall) => (
              <HallMap
                key={hall.id}
                hall={hall}
                hits={hitsByHall.get(hall.id) ?? 0}
                day={day}
                cells={cells}
                selectedId={selectedId}
                onSelect={onSelect}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
