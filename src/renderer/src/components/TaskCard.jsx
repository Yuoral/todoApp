import dayjs from 'dayjs'

export default function TaskCard({ task, currentDay, onClick, onComplete }) {
  const isCompleted = !!task.completed
  const isOverdue = !isCompleted && dayjs().isAfter(dayjs(task.due_dt))
  const isRollover = dayjs(task.start_dt).startOf('day').isBefore(currentDay.startOf('day'))

  const startTime = dayjs(task.start_dt).format('HH:mm')
  const dueDate = dayjs(task.due_dt).format('M/D')

  const handleComplete = (e) => {
    e.stopPropagation()
    onComplete(task.id)
  }

  return (
    <div
      className={[
        'task-card',
        isOverdue ? 'task-card--overdue' : '',
        isCompleted ? 'task-card--completed' : ''
      ].filter(Boolean).join(' ')}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onClick()}
    >
      <div className="task-card-title">
        {isRollover && <span className="rollover-icon" title="ロールオーバー">↻ </span>}
        {task.parent_title && (
          <span className="task-card-parent">↳ {task.parent_title} › </span>
        )}
        {task.title}
      </div>
      <div className="task-card-meta">
        <span>{startTime}〜</span>
        <span className="task-card-due">期限: {dueDate}</span>
      </div>
      {isOverdue && <div className="task-card-overdue-label">期限切れ</div>}
      {isCompleted && <div className="task-card-completed-label">完了済み</div>}
      {!isCompleted && (
        <button
          className="card-complete-btn"
          onClick={handleComplete}
          title="完了にする"
          aria-label="完了"
        >
          ✓
        </button>
      )}
    </div>
  )
}
