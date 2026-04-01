import dayjs from 'dayjs'
import DayColumn from './DayColumn.jsx'

function getTasksForDay(tasks, day) {
  return tasks.filter((task) => {
    const start = dayjs(task.start_dt).startOf('day')
    const due = dayjs(task.due_dt).startOf('day')
    const d = day.startOf('day')
    const today = dayjs().startOf('day')

    // Normal window: start <= d <= due
    if ((d.isSame(start) || d.isAfter(start)) && (d.isSame(due) || d.isBefore(due))) return true

    // Orphaned overdue (incomplete only): show on today even after due date passed
    if (!task.completed && due.isBefore(today) && d.isSame(today)) return true

    return false
  })
}

export default function WeekView({ weekStart, tasks, onTaskClick, onCreateClick, onPrevWeek, onNextWeek, onToday, onComplete }) {
  const days = Array.from({ length: 7 }, (_, i) => weekStart.add(i, 'day'))

  const weekLabel = `${weekStart.format('YYYY年M月D日')} 〜 ${weekStart.add(6, 'day').format('M月D日')}`

  return (
    <div className="week-view">
      <header className="week-header">
        <div className="week-nav">
          <button className="btn btn-secondary" onClick={onPrevWeek}>‹ 前週</button>
          <button className="btn btn-secondary" onClick={onToday}>今週</button>
          <button className="btn btn-secondary" onClick={onNextWeek}>次週 ›</button>
        </div>
        <h1 className="week-label">{weekLabel}</h1>
        <button className="btn btn-primary" onClick={() => onCreateClick(null)}>
          ＋ 新規タスク
        </button>
      </header>
      <div className="week-grid">
        {days.map((day) => (
          <DayColumn
            key={day.format('YYYY-MM-DD')}
            date={day}
            tasks={getTasksForDay(tasks, day)}
            onTaskClick={onTaskClick}
            onCreateClick={onCreateClick}
            onComplete={onComplete}
          />
        ))}
      </div>
    </div>
  )
}
