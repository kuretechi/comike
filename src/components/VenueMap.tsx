import { memo, useMemo, useRef } from 'react'
import { AREAS, HALLS } from '../data/venue'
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
  route: RoutePlan | null
}

type CellMap = Map<string, Circle>

interface BlockMapProps {
  block: BlockLayout
  day: DayNumber
  cells: CellMap
  selectedId: string | null
  onSelect: (id: string) => void
}

const BlockMap = memo(function BlockMap({
  block,
  day,
  cells,
  selectedId,
  onSelect,
}: BlockMapProps) {
  const rows = []
  for (let number = 1; number <= block.spaces; number += 1) {
    const cellsOfRow = (['a', 'b'] as const).map((ab) => {
      const circle = cells.get(cellKey(day, block.label, number, ab))
      const classes = ['cell']
      if (circle) {
        classes.push('cell--taken', `cell--${circle.priority}`)
        if (circle.done) classes.push('cell--done')
        if (circle.id === selectedId) classes.push('cell--selected')
      }
      return (
        <button
          key={ab}
          type="button"
          data-cell={cellKey(day, block.label, number, ab)}
          className={classes.join(' ')}
          disabled={!circle}
          aria-label={
            circle
              ? `${block.label}-${number}${ab} ${circle.name}`
              : `${block.label}-${number}${ab} 未登録`
          }
          title={circle ? `${block.label}-${number}${ab} ${circle.name}` : undefined}
          onClick={circle ? () => onSelect(circle.id) : undefined}
        />
      )
    })

    rows.push(
      <div className="space-row" key={number}>
        <span className="space-row__number">{number % 5 === 0 ? number : ''}</span>
        {cellsOfRow}
      </div>,
    )
  }

  return (
    <div className="block">
      <div className="block__label">{block.label}</div>
      <div className="block__spaces">{rows}</div>
    </div>
  )
})

interface HallMapProps extends Omit<BlockMapProps, 'block'> {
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
      <div className="hall__blocks">
        {hall.blocks.map((block) => (
          <BlockMap key={block.label} block={block} {...rest} />
        ))}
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
  route,
}: VenueMapProps) {
  const canvasRef = useRef<HTMLDivElement>(null)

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
    for (const hall of HALLS) {
      const labels = new Set(hall.blocks.map((block) => block.label))
      counts.set(hall.id, circles.filter((circle) => labels.has(circle.block)).length)
    }
    return counts
  }, [circles])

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
