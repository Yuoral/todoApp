import dayjs from 'dayjs'
import TaskCard from './TaskCard.jsx'

const DAY_NAMES = ['月', '火', '水', '木', '金', '土', '日']

export default function DayColumn({ date, tasks, onTaskClick, onCreateClick, onComplete }) {
  const isToday = date.isSame(dayjs(), 'day')
  const dayIndex = date.day() === 0 ? 6 : date.day() - 1 // Mon=0, Sun=6

  return (
    <div className={`day-column${isToday ? ' day-column--today' : ''}`}>
      <div className="day-header">
        <span className="day-name">{DAY_NAMES[dayIndex]}</span>
        <span className="day-date">{date.format('M/D')}</span>
      </div>
      <div className="day-tasks">
        {tasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            currentDay={date}
            onClick={() => onTaskClick(task)}
            onComplete={onComplete}
          />
        ))}
      </div>
      <button className="add-task-btn" onClick={() => onCreateClick(date)} title="この日にタスクを追加">
        ＋
      </button>
    </div>
  )
}
