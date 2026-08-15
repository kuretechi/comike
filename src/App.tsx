import { useEffect, useMemo, useRef, useState } from 'react'
import './App.css'
import CircleForm, { PRIORITY_LABELS } from './components/CircleForm'
import CircleList from './components/CircleList'
import RoutePanel from './components/RoutePanel'
import VenueMap, { MAX_ZOOM, MIN_ZOOM } from './components/VenueMap'
import { SAMPLE_CIRCLES } from './data/sample'
import { fromCsv, toCsv } from './lib/csv'
import { planRoute, type RoutePlan } from './lib/route'
import { compareByRoute } from './lib/space'
import { createId, loadCircles, saveCircles } from './lib/storage'
import type { Circle, CircleDraft, DayNumber, Priority } from './types'

const DAYS: DayNumber[] = [1, 2, 3]

/** 縦長の画面ではリストとマップを1画面ずつ切り替えて表示する */
const NARROW = '(max-width: 780px)'

function useNarrowScreen(): boolean {
  const [narrow, setNarrow] = useState(() => window.matchMedia(NARROW).matches)
  useEffect(() => {
    const media = window.matchMedia(NARROW)
    const update = (event: MediaQueryListEvent) => setNarrow(event.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  return narrow
}

export default function App() {
  const [circles, setCircles] = useState<Circle[]>(() => loadCircles())
  const [day, setDay] = useState<DayNumber>(1)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [editing, setEditing] = useState<Circle | null>(null)
  const [query, setQuery] = useState('')
  const [priorityFilter, setPriorityFilter] = useState<Priority | 'all'>('all')
  const [hideDone, setHideDone] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [message, setMessage] = useState<string | null>(null)
  const [routeSelection, setRouteSelection] = useState<Set<string>>(new Set())
  const [route, setRoute] = useState<RoutePlan | null>(null)
  const [pane, setPane] = useState<'list' | 'map'>('list')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const narrow = useNarrowScreen()

  function showOnMap(id: string | null) {
    setSelectedId(id)
    if (id && narrow) setPane('map')
  }

  useEffect(() => {
    saveCircles(circles)
  }, [circles])

  const circlesOfDay = useMemo(
    () => circles.filter((circle) => circle.day === day),
    [circles, day],
  )

  const visibleCircles = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return circlesOfDay
      .filter((circle) => (priorityFilter === 'all' ? true : circle.priority === priorityFilter))
      .filter((circle) => (hideDone ? !circle.done : true))
      .filter((circle) =>
        needle
          ? [circle.name, circle.author, circle.items, circle.note, circle.block]
              .join(' ')
              .toLowerCase()
              .includes(needle)
          : true,
      )
      .sort(compareByRoute)
  }, [circlesOfDay, priorityFilter, hideDone, query])

  const selected = circles.find((circle) => circle.id === selectedId) ?? null
  const doneCount = circlesOfDay.filter((circle) => circle.done).length

  const routeTargets = useMemo(
    () =>
      routeSelection.size > 0
        ? visibleCircles.filter((circle) => routeSelection.has(circle.id))
        : visibleCircles,
    [visibleCircles, routeSelection],
  )

  const routeOrder = useMemo(() => {
    const orders = new Map<string, number>()
    route?.stops.forEach((stop, index) => orders.set(stop.circle.id, index + 1))
    return orders
  }, [route])

  function toggleRouteTarget(id: string) {
    setRouteSelection((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function clearRoute() {
    setRoute(null)
  }

  function upsert(draft: CircleDraft) {
    if (editing) {
      const id = editing.id
      setCircles((prev) =>
        prev.map((circle) => (circle.id === id ? { ...draft, id } : circle)),
      )
      setEditing(null)
      setSelectedId(id)
    } else {
      const created: Circle = { ...draft, id: createId() }
      setCircles((prev) => [...prev, created])
      setDay(created.day)
      setSelectedId(created.id)
    }
  }

  function remove(id: string) {
    setRoute(null)
    setCircles((prev) => prev.filter((circle) => circle.id !== id))
    if (selectedId === id) setSelectedId(null)
    if (editing?.id === id) setEditing(null)
  }

  function toggleDone(id: string) {
    setCircles((prev) =>
      prev.map((circle) => (circle.id === id ? { ...circle, done: !circle.done } : circle)),
    )
  }

  function handleExport() {
    const blob = new Blob([toCsv(circles)], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'comiket-circles.csv'
    anchor.click()
    URL.revokeObjectURL(url)
  }

  async function handleImport(file: File) {
    const text = await file.text()
    const { circles: imported, errors } = fromCsv(text)
    if (imported.length > 0) {
      setCircles((prev) => [...prev, ...imported.map((draft) => ({ ...draft, id: createId() }))])
    }
    setMessage(
      [
        `${imported.length}件を取り込みました`,
        errors.length > 0 ? `（${errors.length}件スキップ: ${errors[0]}）` : '',
      ].join(''),
    )
  }

  function loadSample() {
    setCircles((prev) => [...prev, ...SAMPLE_CIRCLES.map((draft) => ({ ...draft, id: createId() }))])
    setMessage('サンプルデータを追加しました')
  }

  return (
    <div className="app">
      <header className="header">
        <h1 className="header__title">コミケ出展マップ</h1>
        <p className="header__lead">
          購入予定のサークルを登録すると、会場マップ上のスペースを強調表示します。
        </p>
        <nav className="day-tabs">
          {DAYS.map((value) => {
            const count = circles.filter((circle) => circle.day === value).length
            return (
              <button
                key={value}
                type="button"
                className={`day-tab${value === day ? ' day-tab--active' : ''}`}
                onClick={() => {
                  setDay(value)
                  setRoute(null)
                }}
              >
                {value}日目
                <span className="day-tab__count">{count}</span>
              </button>
            )
          })}
        </nav>
      </header>

      <main className={`layout layout--${pane}`}>
        <aside className="sidebar">
          <CircleForm editing={editing} onSubmit={upsert} onCancelEdit={() => setEditing(null)} />

          <section className="panel">
            <h2 className="panel__title">データ</h2>
            <div className="panel__actions">
              <button
                type="button"
                className="button"
                onClick={() => fileInputRef.current?.click()}
              >
                CSV取込
              </button>
              <button type="button" className="button" onClick={handleExport}>
                CSV書出
              </button>
              <button type="button" className="button" onClick={loadSample}>
                サンプル追加
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              hidden
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) void handleImport(file)
                event.target.value = ''
              }}
            />
            <p className="panel__hint">
              CSV形式: day,space,name,author,priority,items,note,done
            </p>
            {message && <p className="panel__message">{message}</p>}
          </section>

          <section className="panel">
            <div className="panel__title-row">
              <h2 className="panel__title">
                {day}日目のリスト（{doneCount}/{circlesOfDay.length} 購入済）
              </h2>
            </div>
            <div className="filters">
              <input
                className="filters__search"
                value={query}
                placeholder="サークル名 / 執筆者 / メモ で検索"
                onChange={(event) => setQuery(event.target.value)}
              />
              <select
                value={priorityFilter}
                onChange={(event) =>
                  setPriorityFilter(event.target.value as Priority | 'all')
                }
              >
                <option value="all">すべての優先度</option>
                {(Object.keys(PRIORITY_LABELS) as Priority[]).map((priority) => (
                  <option key={priority} value={priority}>
                    {PRIORITY_LABELS[priority]}
                  </option>
                ))}
              </select>
              <label className="checkbox">
                <input
                  type="checkbox"
                  checked={hideDone}
                  onChange={(event) => setHideDone(event.target.checked)}
                />
                <span>購入済を隠す</span>
              </label>
            </div>
            <p className="panel__hint">会場を回る順（ホール→ブロック→番号）に並んでいます。</p>
            <CircleList
              circles={visibleCircles}
              selectedId={selectedId}
              onSelect={showOnMap}
              onToggleDone={toggleDone}
              onEdit={setEditing}
              onDelete={remove}
              routeSelection={routeSelection}
              onToggleRoute={toggleRouteTarget}
              routeOrder={routeOrder}
            />
          </section>

          <RoutePanel
            plan={route}
            targetCount={routeTargets.length}
            selectedId={selectedId}
            onGenerate={() => {
              setRoute(planRoute(routeTargets))
              if (narrow) setPane('map')
            }}
            onClear={clearRoute}
            onSelect={showOnMap}
          />
        </aside>

        <section className="map-area">
          <div className="map-toolbar">
            <div className="legend">
              {(Object.keys(PRIORITY_LABELS) as Priority[]).map((priority) => (
                <span className="legend__item" key={priority}>
                  <span className={`legend__swatch legend__swatch--${priority}`} />
                  {PRIORITY_LABELS[priority]}
                </span>
              ))}
              <span className="legend__item">
                <span className="legend__swatch legend__swatch--done" />
                購入済
              </span>
            </div>
            <div className="zoom">
              <span>表示倍率</span>
              <input
                type="range"
                min={MIN_ZOOM}
                max={MAX_ZOOM}
                step={0.1}
                value={zoom}
                onChange={(event) => setZoom(Number(event.target.value))}
              />
              <span className="zoom__value">{zoom.toFixed(1)}x</span>
            </div>
          </div>

          {selected && (
            <div className="selected-card">
              <div>
                <strong>{selected.name}</strong>
                <span className="selected-card__space">
                  {selected.day}日目 / {selected.block}-
                  {String(selected.number).padStart(2, '0')}
                  {selected.ab}
                </span>
              </div>
              <div className="selected-card__meta">
                {selected.author && <span>{selected.author}</span>}
                {selected.items && <span>買う物: {selected.items}</span>}
                {selected.note && <span>{selected.note}</span>}
              </div>
            </div>
          )}

          <VenueMap
            day={day}
            circles={circlesOfDay}
            selectedId={selectedId}
            onSelect={setSelectedId}
            zoom={zoom}
            onZoom={setZoom}
            route={route}
          />
        </section>
      </main>

      <nav className="pane-tabs">
        <button
          type="button"
          className={`pane-tab${pane === 'list' ? ' pane-tab--active' : ''}`}
          aria-pressed={pane === 'list'}
          onClick={() => setPane('list')}
        >
          リスト
          <span className="pane-tab__count">{circlesOfDay.length}</span>
        </button>
        <button
          type="button"
          className={`pane-tab${pane === 'map' ? ' pane-tab--active' : ''}`}
          aria-pressed={pane === 'map'}
          onClick={() => setPane('map')}
        >
          マップ
        </button>
      </nav>

      <footer className="footer">
        <p>
          ※配置は公式「
          <a href="https://www.comiket.co.jp/info-a/C108/C108CtlgMap.html" target="_blank" rel="noreferrer">
            コミックマーケット108 サークルスペース地図
          </a>
          」から作成しています。C109 の配置図は未公開のため暫定的に C108 の配置を表示しています。
          実際の配置は開催回ごとに変わるため、公式カタログやコミケWebカタログで最終確認してください。
        </p>
      </footer>
    </div>
  )
}
