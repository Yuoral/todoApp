import { useState, useEffect } from 'react'
import dayjs from 'dayjs'
import isoWeek from 'dayjs/plugin/isoWeek'
import * as api from '../api.js'

dayjs.extend(isoWeek)

const DAYS = 28
const DAY_NAMES = ['日', '月', '火', '水', '木', '金', '土']

function buildRows(tasks) {
  const parentTasks = tasks.filter((t) => !t.parent_id)
  const childMap = {}
  for (const t of tasks) {
    if (t.parent_id) {
      if (!childMap[t.parent_id]) childMap[t.parent_id] = []
      childMap[t.parent_id].push(t)
    }
  }
  const rows = []
  const addedIds = new Set()
  for (const parent of parentTasks) {
    rows.push({ task: parent, depth: 0 })
    addedIds.add(parent.id)
    for (const child of childMap[parent.id] || []) {
      rows.push({ task: child, depth: 1 })
      addedIds.add(child.id)
    }
  }
  // orphan sub-tasks whose parent is outside the range
  for (const t of tasks) {
    if (!addedIds.has(t.id)) {
      rows.push({ task: t, depth: 0 })
    }
  }
  return rows
}

function getBarStyle(task, rangeStart) {
  const start = dayjs(task.start_dt).startOf('day')
  const end = dayjs(task.due_dt).startOf('day')
  const startDiff = start.diff(rangeStart, 'day')
  const endDiff = end.diff(rangeStart, 'day')
  const clippedStart = Math.max(0, startDiff)
  const clippedEnd = Math.min(DAYS - 1, endDiff) + 1
  if (clippedEnd <= clippedStart) return null
  const pct = (v) => `${(v / DAYS) * 100}%`
  return { left: pct(clippedStart), width: pct(clippedEnd - clippedStart) }
}

export default function GanttView({ onTaskClick, onCreateClick, refreshTrigger, showCompleted }) {
  const [rangeStart, setRangeStart] = useState(() => dayjs().startOf('isoWeek'))
  const [tasks, setTasks] = useState([])

  const rangeEnd = rangeStart.add(DAYS - 1, 'day')

  useEffect(() => {
    api.getRange(
      rangeStart.format('YYYY-MM-DD'),
      rangeEnd.format('YYYY-MM-DD'),
      showCompleted
    ).then(setTasks)
  }, [rangeStart, rangeEnd, refreshTrigger, showCompleted])

  const rows = buildRows(tasks)
  const days = Array.from({ length: DAYS }, (_, i) => rangeStart.add(i, 'day'))
  const today = dayjs()
  const todayDiff = today.diff(rangeStart.startOf('day'), 'day')
  const showTodayLine = todayDiff >= 0 && todayDiff < DAYS

  const rangeLabel = `${rangeStart.format('YYYY年M月D日')} 〜 ${rangeEnd.format('M月D日')}`

  return (
    <div className="gantt-view">
      <header className="week-header">
        <div className="week-nav">
          <button className="btn btn-secondary" onClick={() => setRangeStart((r) => r.subtract(1, 'week'))}>‹ 前週</button>
          <button className="btn btn-secondary" onClick={() => setRangeStart(dayjs().startOf('isoWeek'))}>今週</button>
          <button className="btn btn-secondary" onClick={() => setRangeStart((r) => r.add(1, 'week'))}>次週 ›</button>
        </div>
        <h1 className="week-label">{rangeLabel}</h1>
        <button className="btn btn-primary" onClick={() => onCreateClick(null)}>＋ 新規タスク</button>
      </header>

      <div className="gantt-body">
        {/* Left: task name panel */}
        <div className="gantt-names">
          <div className="gantt-names-header">タスク名</div>
          {rows.map(({ task, depth }) => (
            <div
              key={task.id}
              className={[
                'gantt-name-row',
                depth > 0 ? 'gantt-name-row--child' : '',
                task.completed ? 'gantt-name-row--completed' : ''
              ].filter(Boolean).join(' ')}
              onClick={() => onTaskClick(task)}
              title={task.title}
            >
              {depth > 0 && <span className="gantt-indent">↳ </span>}
              <span className="gantt-name-text">{task.title}</span>
            </div>
          ))}
          {rows.length === 0 && (
            <div className="gantt-empty">この期間にタスクはありません</div>
          )}
        </div>

        {/* Right: timeline */}
        <div className="gantt-timeline-wrap">
          {/* Day header */}
          <div className="gantt-day-headers">
            {days.map((d) => {
              const isToday = d.isSame(today, 'day')
              const isSun = d.day() === 0
              const isSat = d.day() === 6
              return (
                <div
                  key={d.format('YYYY-MM-DD')}
                  className={[
                    'gantt-day-header',
                    isToday ? 'gantt-day-header--today' : '',
                    isSun ? 'gantt-day-header--sun' : '',
                    isSat ? 'gantt-day-header--sat' : ''
                  ].filter(Boolean).join(' ')}
                >
                  <div className="gantt-day-date">{d.format('M/D')}</div>
                  <div className="gantt-day-name">{DAY_NAMES[d.day()]}</div>
                </div>
              )
            })}
          </div>

          {/* Task rows */}
          <div className="gantt-rows">
            {showTodayLine && (
              <div
                className="gantt-today-line"
                style={{ left: `${((todayDiff + 0.5) / DAYS) * 100}%` }}
              />
            )}
            {/* Background grid */}
            {days.map((d, i) => (
              <div
                key={i}
                className={[
                  'gantt-grid-col',
                  d.isSame(today, 'day') ? 'gantt-grid-col--today' : '',
                  d.day() === 0 || d.day() === 6 ? 'gantt-grid-col--weekend' : ''
                ].filter(Boolean).join(' ')}
                style={{ left: `${(i / DAYS) * 100}%`, width: `${(1 / DAYS) * 100}%` }}
              />
            ))}
            {rows.map(({ task, depth }) => {
              const barStyle = getBarStyle(task, rangeStart)
              if (!barStyle) return <div key={task.id} className="gantt-row" />
              const isCompleted = !!task.completed
              const isOverdue = !isCompleted && today.isAfter(dayjs(task.due_dt))
              return (
                <div key={task.id} className="gantt-row">
                  <div
                    className={[
                      'gantt-bar',
                      isOverdue ? 'gantt-bar--overdue' : '',
                      isCompleted ? 'gantt-bar--completed' : '',
                      depth > 0 ? 'gantt-bar--child' : ''
                    ].filter(Boolean).join(' ')}
                    style={barStyle}
                    onClick={() => onTaskClick(task)}
                    title={`${task.title}\n${dayjs(task.start_dt).format('M/D HH:mm')} 〜 ${dayjs(task.due_dt).format('M/D HH:mm')}`}
                  >
                    <span className="gantt-bar-label">{task.title}</span>
                  </div>
                </div>
              )
            })}
            {rows.length === 0 && (
              <div className="gantt-row gantt-row--empty" />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
