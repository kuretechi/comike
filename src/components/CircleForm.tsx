import { useEffect, useState } from 'react'
import { formatSpaceWithHall, parseSpace } from '../lib/space'
import type { Circle, CircleDraft, DayNumber, Priority } from '../types'

interface CircleFormProps {
  editing: Circle | null
  onSubmit: (draft: CircleDraft) => void
  onCancelEdit: () => void
}

const PRIORITY_LABELS: Record<Priority, string> = {
  must: '絶対買う',
  want: '買いたい',
  check: 'チェック',
}

const EMPTY = {
  day: 1 as DayNumber,
  space: '',
  name: '',
  author: '',
  priority: 'want' as Priority,
  items: '',
  note: '',
}

export default function CircleForm({ editing, onSubmit, onCancelEdit }: CircleFormProps) {
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (editing) {
      setForm({
        day: editing.day,
        space: `${editing.block}-${String(editing.number).padStart(2, '0')}${editing.ab}`,
        name: editing.name,
        author: editing.author,
        priority: editing.priority,
        items: editing.items,
        note: editing.note,
      })
      setError(null)
    } else {
      setForm(EMPTY)
    }
  }, [editing])

  const parsed = parseSpace(form.space)

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!form.name.trim()) {
      setError('サークル名を入力してください')
      return
    }
    if (!parsed) {
      setError('スペース表記を解釈できません（例: あ-12a / ア05ab）')
      return
    }
    setError(null)
    onSubmit({
      day: form.day,
      block: parsed.block,
      number: parsed.number,
      ab: parsed.ab,
      name: form.name.trim(),
      author: form.author.trim(),
      priority: form.priority,
      items: form.items.trim(),
      note: form.note.trim(),
      done: editing?.done ?? false,
    })
    if (!editing) setForm({ ...EMPTY, day: form.day })
  }

  return (
    <form className="panel form" onSubmit={handleSubmit}>
      <h2 className="panel__title">{editing ? 'サークルを編集' : 'サークルを追加'}</h2>

      <div className="form__row">
        <label className="field field--day">
          <span>日程</span>
          <select
            value={form.day}
            onChange={(event) => setForm({ ...form, day: Number(event.target.value) as DayNumber })}
          >
            <option value={1}>1日目</option>
            <option value={2}>2日目</option>
            <option value={3}>3日目</option>
          </select>
        </label>

        <label className="field">
          <span>スペース</span>
          <input
            value={form.space}
            placeholder="あ-12a"
            onChange={(event) => setForm({ ...form, space: event.target.value })}
          />
        </label>
      </div>

      {parsed && <p className="form__hint">配置: {formatSpaceWithHall(parsed)}</p>}

      <label className="field">
        <span>サークル名</span>
        <input
          value={form.name}
          placeholder="サークル名"
          onChange={(event) => setForm({ ...form, name: event.target.value })}
        />
      </label>

      <label className="field">
        <span>執筆者名</span>
        <input
          value={form.author}
          onChange={(event) => setForm({ ...form, author: event.target.value })}
        />
      </label>

      <label className="field">
        <span>優先度</span>
        <select
          value={form.priority}
          onChange={(event) => setForm({ ...form, priority: event.target.value as Priority })}
        >
          {(Object.keys(PRIORITY_LABELS) as Priority[]).map((priority) => (
            <option key={priority} value={priority}>
              {PRIORITY_LABELS[priority]}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        <span>購入予定</span>
        <input
          value={form.items}
          placeholder="新刊 / 既刊 / グッズ"
          onChange={(event) => setForm({ ...form, items: event.target.value })}
        />
      </label>

      <label className="field">
        <span>メモ</span>
        <input
          value={form.note}
          onChange={(event) => setForm({ ...form, note: event.target.value })}
        />
      </label>

      {error && <p className="form__error">{error}</p>}

      <div className="form__actions">
        <button type="submit" className="button button--primary">
          {editing ? '更新' : '追加'}
        </button>
        {editing && (
          <button type="button" className="button" onClick={onCancelEdit}>
            キャンセル
          </button>
        )}
      </div>
    </form>
  )
}

export { PRIORITY_LABELS }
