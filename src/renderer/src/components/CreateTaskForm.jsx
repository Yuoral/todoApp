import { useState, useEffect } from 'react'
import dayjs from 'dayjs'
import * as api from '../api.js'

export default function CreateTaskForm({ defaultDate, parentId, onClose, onSave }) {
  const defaultStart = defaultDate
    ? defaultDate.hour(dayjs().hour()).minute(0).format('YYYY-MM-DDTHH:mm')
    : dayjs().format('YYYY-MM-DDTHH:mm')

  const defaultDue = defaultDate
    ? defaultDate.hour(18).minute(0).format('YYYY-MM-DDTHH:mm')
    : dayjs().add(1, 'day').hour(18).minute(0).format('YYYY-MM-DDTHH:mm')

  const [form, setForm] = useState({
    title: '',
    description: '',
    start_dt: defaultStart,
    due_dt: defaultDue
  })
  const [error, setError] = useState('')

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const handleChange = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }))
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) { setError('タイトルは必須です'); return }
    if (form.due_dt < form.start_dt) { setError('終了予定日時は開始日時以降にしてください'); return }
    await api.createTask({ ...form, parent_id: parentId || null })
    onSave()
  }

  return (
    <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="modal">
        <div className="modal-header">
          <h2>{parentId ? '子タスクを追加' : '新規タスク'}</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-fields">
              <label>
                タイトル <span className="required">*</span>
                <input
                  type="text"
                  value={form.title}
                  onChange={handleChange('title')}
                  placeholder="タスク名を入力"
                  autoFocus
                />
              </label>
              <label>
                メモ
                <textarea
                  value={form.description}
                  onChange={handleChange('description')}
                  placeholder="詳細・メモ（任意）"
                  rows={4}
                />
              </label>
              <label>
                開始日時
                <input
                  type="datetime-local"
                  value={form.start_dt}
                  onChange={handleChange('start_dt')}
                />
              </label>
              <label>
                終了予定日時
                <input
                  type="datetime-local"
                  value={form.due_dt}
                  onChange={handleChange('due_dt')}
                />
              </label>
              {error && <p className="form-error">{error}</p>}
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>キャンセル</button>
            <button type="submit" className="btn btn-primary">作成</button>
          </div>
        </form>
      </div>
    </div>
  )
}
