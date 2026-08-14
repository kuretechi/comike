import { formatSpaceWithHall } from '../lib/space'
import type { RoutePlan } from '../lib/route'

interface RoutePanelProps {
  plan: RoutePlan | null
  targetCount: number
  selectedId: string | null
  onGenerate: () => void
  onClear: () => void
  onSelect: (id: string) => void
}

function formatDistance(meters: number): string {
  return meters >= 1000 ? `${(meters / 1000).toFixed(2)}km` : `${Math.round(meters)}m`
}

export default function RoutePanel({
  plan,
  targetCount,
  selectedId,
  onGenerate,
  onClear,
  onSelect,
}: RoutePanelProps) {
  return (
    <section className="panel">
      <h2 className="panel__title">巡回ルート</h2>
      <div className="panel__actions">
        <button type="button" className="button" onClick={onGenerate} disabled={targetCount === 0}>
          ルート生成（{targetCount}件）
        </button>
        {plan && (
          <button type="button" className="button" onClick={onClear}>
            ルートを消す
          </button>
        )}
      </div>
      <p className="panel__hint">
        チェックしたサークル（未チェックなら表示中の全件）を、入口から最短で回る順路を計算します。
      </p>

      {plan && (
        <>
          <p className="route-summary">
            全{plan.stops.length}か所 / 移動 {formatDistance(plan.totalDistance)} / 所要 約
            {plan.estimatedMinutes}分
          </p>
          <ol className="route-list">
            {plan.stops.map((stop, index) => (
              <li
                key={stop.circle.id}
                className={`route-list__item${
                  stop.circle.id === selectedId ? ' route-list__item--selected' : ''
                }`}
              >
                <button type="button" onClick={() => onSelect(stop.circle.id)}>
                  <span className={`route-list__order route-list__order--${stop.circle.priority}`}>
                    {index + 1}
                  </span>
                  <span className="route-list__name">{stop.circle.name}</span>
                  <span className="route-list__space">{formatSpaceWithHall(stop.circle)}</span>
                  <span className="route-list__leg">+{formatDistance(stop.legDistance)}</span>
                </button>
              </li>
            ))}
          </ol>
          {plan.skipped.length > 0 && (
            <p className="panel__hint">
              {plan.skipped.length}件は会場レイアウトに無いブロックのため順路に含めていません。
            </p>
          )}
        </>
      )}
    </section>
  )
}
