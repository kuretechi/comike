import { formatSpaceWithHall } from '../lib/space'
import type { Circle } from '../types'
import { PRIORITY_LABELS } from './CircleForm'

interface CircleListProps {
  circles: Circle[]
  selectedId: string | null
  onSelect: (id: string) => void
  onToggleDone: (id: string) => void
  onEdit: (circle: Circle) => void
  onDelete: (id: string) => void
  /** 順路に含めるサークル。空の場合は表示中の全件が対象。 */
  routeSelection: Set<string>
  onToggleRoute: (id: string) => void
  /** 生成済みの順路での訪問順 */
  routeOrder: Map<string, number>
}

export default function CircleList({
  circles,
  selectedId,
  onSelect,
  onToggleDone,
  onEdit,
  onDelete,
  routeSelection,
  onToggleRoute,
  routeOrder,
}: CircleListProps) {
  if (circles.length === 0) {
    return <p className="empty">この条件に一致するサークルはありません。</p>
  }

  return (
    <ol className="circle-list">
      {circles.map((circle, index) => (
        <li
          key={circle.id}
          className={[
            'circle-item',
            `circle-item--${circle.priority}`,
            circle.done ? 'circle-item--done' : '',
            circle.id === selectedId ? 'circle-item--selected' : '',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          <button
            type="button"
            className="circle-item__main"
            onClick={() => onSelect(circle.id)}
          >
            <span className="circle-item__order">
              {routeOrder.size > 0 ? (routeOrder.get(circle.id) ?? '-') : index + 1}
            </span>
            <span className="circle-item__body">
              <span className="circle-item__name">{circle.name}</span>
              <span className="circle-item__space">
                {circle.day}日目 / {formatSpaceWithHall(circle)}
              </span>
              {circle.author && <span className="circle-item__meta">{circle.author}</span>}
              {circle.items && <span className="circle-item__meta">買う物: {circle.items}</span>}
              {circle.note && <span className="circle-item__meta">{circle.note}</span>}
            </span>
            <span className={`tag tag--${circle.priority}`}>
              {PRIORITY_LABELS[circle.priority]}
            </span>
          </button>
          <div className="circle-item__actions">
            <label className="checkbox">
              <input
                type="checkbox"
                checked={routeSelection.has(circle.id)}
                onChange={() => onToggleRoute(circle.id)}
              />
              <span>順路</span>
            </label>
            <label className="checkbox">
              <input
                type="checkbox"
                checked={circle.done}
                onChange={() => onToggleDone(circle.id)}
              />
              <span>購入済</span>
            </label>
            <button type="button" className="button button--small" onClick={() => onEdit(circle)}>
              編集
            </button>
            <button
              type="button"
              className="button button--small button--danger"
              onClick={() => onDelete(circle.id)}
            >
              削除
            </button>
          </div>
        </li>
      ))}
    </ol>
  )
}
