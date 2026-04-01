import { useState, useEffect } from 'react'
import dayjs from 'dayjs'
import * as api from '../api.js'

export default function TaskModal({ task, onClose, onComplete, onDelete, onSave }) {
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({
    title: task.title,
    description: task.description,
    start_dt: task.start_dt,
    due_dt: task.due_dt
  })
  const [error, setError] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [subtasks, setSubtasks] = useState([])
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('')
  const [addingSubtask, setAddingSubtask] = useState(false)

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    if (!task.parent_id) {
      api.getSubtasks(task.id).then(setSubtasks)
    }
  }, [task.id, task.parent_id])

  const refreshSubtasks = () => api.getSubtasks(task.id).then(setSubtasks)

  const handleChange = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }))
    setError('')
  }

  const handleSave = async () => {
    if (!form.title.trim()) { setError('タイトルは必須です'); return }
    if (form.due_dt < form.start_dt) { setError('終了予定日は開始日時以降にしてください'); return }
    const updated = await api.updateTask({ id: task.id, ...form })
    onSave(updated)
  }

  const handleComplete = async () => {
    await api.completeTask(task.id)
    onComplete()
  }

  const handleDelete = async () => {
    await api.deleteTask(task.id)
    onDelete()
  }

  const handleCompleteSubtask = async (subtaskId) => {
    await api.completeTask(subtaskId)
    refreshSubtasks()
  }

  const handleAddSubtask = async (e) => {
    e.preventDefault()
    if (!newSubtaskTitle.trim()) return
    await api.createTask({
      title: newSubtaskTitle.trim(),
      description: '',
      start_dt: task.start_dt,
      due_dt: task.due_dt,
      parent_id: task.id
    })
    setNewSubtaskTitle('')
    setAddingSubtask(false)
    refreshSubtasks()
  }

  const isOverdue = dayjs().isAfter(dayjs(task.due_dt))

  return (
    <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="modal">
        <div className="modal-header">
          <h2>{editing ? 'タスクを編集' : 'タスク詳細'}</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        {isOverdue && !task.completed && (
          <div className="overdue-banner">⚠ 期限切れ</div>
        )}

        <div className="modal-body">
          {editing ? (
            <div className="form-fields">
              <label>
                タイトル <span className="required">*</span>
                <input
                  type="text"
                  value={form.title}
                  onChange={handleChange('title')}
                  autoFocus
                />
              </label>
              <label>
                メモ
                <textarea
                  value={form.description}
                  onChange={handleChange('description')}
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
          ) : (
            <>
              <dl className="task-detail">
                {task.parent_title && (
                  <>
                    <dt>親タスク</dt>
                    <dd className="task-parent-name">↳ {task.parent_title}</dd>
                  </>
                )}
                <dt>タイトル</dt>
                <dd className={isOverdue ? 'text-danger' : ''}>{task.title}</dd>
                <dt>メモ</dt>
                <dd className="task-description">{task.description || '—'}</dd>
                <dt>開始日時</dt>
                <dd>{dayjs(task.start_dt).format('YYYY年M月D日 HH:mm')}</dd>
                <dt>終了予定日時</dt>
                <dd className={isOverdue ? 'text-danger' : ''}>
                  {dayjs(task.due_dt).format('YYYY年M月D日 HH:mm')}
                  {isOverdue && ' ⚠'}
                </dd>
              </dl>

              {!task.parent_id && (
                <div className="subtask-section">
                  <div className="subtask-header">
                    <h3>子タスク {subtasks.length > 0 && `(${subtasks.length})`}</h3>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => setAddingSubtask((v) => !v)}
                    >
                      ＋ 追加
                    </button>
                  </div>

                  {addingSubtask && (
                    <form className="subtask-add-form" onSubmit={handleAddSubtask}>
                      <input
                        type="text"
                        value={newSubtaskTitle}
                        onChange={(e) => setNewSubtaskTitle(e.target.value)}
                        placeholder="子タスクのタイトル"
                        autoFocus
                      />
                      <button type="submit" className="btn btn-primary btn-sm">追加</button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => { setAddingSubtask(false); setNewSubtaskTitle('') }}
                      >
                        キャンセル
                      </button>
                    </form>
                  )}

                  {subtasks.length === 0 && !addingSubtask && (
                    <p className="subtask-empty">子タスクはありません</p>
                  )}

                  <ul className="subtask-list">
                    {subtasks.map((st) => {
                      const stOverdue = dayjs().isAfter(dayjs(st.due_dt))
                      return (
                        <li key={st.id} className={`subtask-item${stOverdue ? ' subtask-item--overdue' : ''}`}>
                          <span className="subtask-item-title">{st.title}</span>
                          <span className="subtask-item-date">
                            {dayjs(st.start_dt).format('M/D')}〜{dayjs(st.due_dt).format('M/D')}
                          </span>
                          <button
                            className="subtask-complete-btn"
                            onClick={() => handleCompleteSubtask(st.id)}
                            title="完了にする"
                          >
                            ✓
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>

        <div className="modal-footer">
          {editing ? (
            <>
              <button className="btn btn-secondary" onClick={() => { setEditing(false); setError('') }}>キャンセル</button>
              <button className="btn btn-primary" onClick={handleSave}>保存</button>
            </>
          ) : (
            <>
              <button className="btn btn-secondary" onClick={() => setEditing(true)}>編集</button>
              <div style={{ flex: 1 }} />
              {confirmingDelete ? (
                <>
                  <span className="confirm-text">本当に削除しますか？</span>
                  <button className="btn btn-secondary" onClick={() => setConfirmingDelete(false)}>いいえ</button>
                  <button className="btn btn-danger" onClick={handleDelete}>削除</button>
                </>
              ) : confirming ? (
                <>
                  <span className="confirm-text">本当に完了しますか？</span>
                  <button className="btn btn-secondary" onClick={() => setConfirming(false)}>いいえ</button>
                  <button className="btn btn-complete" onClick={handleComplete}>はい</button>
                </>
              ) : (
                <>
                  <button className="btn btn-danger" onClick={() => setConfirmingDelete(true)}>削除</button>
                  {!task.completed && (
                    <button className="btn btn-complete" onClick={() => setConfirming(true)}>完了</button>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
