import { useState, useEffect, useCallback } from 'react'
import dayjs from 'dayjs'
import isoWeek from 'dayjs/plugin/isoWeek'
import WeekView from './components/WeekView.jsx'
import GanttView from './components/GanttView.jsx'
import TaskModal from './components/TaskModal.jsx'
import CreateTaskForm from './components/CreateTaskForm.jsx'
import * as api from './api.js'

dayjs.extend(isoWeek)

export default function App() {
  const [view, setView] = useState('week')
  const [weekStart, setWeekStart] = useState(() => dayjs().startOf('isoWeek'))
  const [tasks, setTasks] = useState([])
  const [selectedTask, setSelectedTask] = useState(null)
  const [showCreate, setShowCreate] = useState(false)
  const [createDefaultDate, setCreateDefaultDate] = useState(null)
  const [createParentId, setCreateParentId] = useState(null)
  const [refreshTrigger, setRefreshTrigger] = useState(0)
  const [showCompleted, setShowCompleted] = useState(false)

  const fetchTasks = useCallback(async () => {
    const result = await api.getWeek(weekStart.format('YYYY-MM-DD'), showCompleted)
    setTasks(result)
  }, [weekStart, showCompleted])

  useEffect(() => {
    fetchTasks()
  }, [fetchTasks])

  const handlePrevWeek = () => setWeekStart((w) => w.subtract(1, 'week'))
  const handleNextWeek = () => setWeekStart((w) => w.add(1, 'week'))
  const handleToday = () => setWeekStart(dayjs().startOf('isoWeek'))

  const handleTaskClick = (task) => setSelectedTask(task)

  const handleCreateClick = (date, parentId = null) => {
    setCreateDefaultDate(date || dayjs())
    setCreateParentId(parentId)
    setShowCreate(true)
  }

  const handleCompleteFromCard = async (taskId) => {
    await api.completeTask(taskId)
    setRefreshTrigger((t) => t + 1)
    await fetchTasks()
  }

  const handleTaskComplete = async () => {
    setSelectedTask(null)
    setRefreshTrigger((t) => t + 1)
    await fetchTasks()
  }

  const handleTaskDelete = async () => {
    setSelectedTask(null)
    setRefreshTrigger((t) => t + 1)
    await fetchTasks()
  }

  const handleTaskSave = async (updatedTask) => {
    setSelectedTask(updatedTask || null)
    setRefreshTrigger((t) => t + 1)
    await fetchTasks()
  }

  const handleCreateSave = async () => {
    setShowCreate(false)
    setCreateParentId(null)
    setRefreshTrigger((t) => t + 1)
    await fetchTasks()
  }

  return (
    <div className="app">
      <nav className="app-nav">
        <span className="app-nav-title">TodoList</span>
        <div className="app-nav-tabs">
          <button
            className={`nav-tab${view === 'week' ? ' nav-tab--active' : ''}`}
            onClick={() => setView('week')}
          >
            週表示
          </button>
          <button
            className={`nav-tab${view === 'gantt' ? ' nav-tab--active' : ''}`}
            onClick={() => setView('gantt')}
          >
            ガントチャート
          </button>
        </div>
        <button
          className={`nav-tab${showCompleted ? ' nav-tab--active' : ''}`}
          onClick={() => setShowCompleted((v) => !v)}
        >
          {showCompleted ? '✓ 完了済みを表示中' : '完了済みを表示'}
        </button>
      </nav>

      {view === 'week' && (
        <WeekView
          weekStart={weekStart}
          tasks={tasks}
          onTaskClick={handleTaskClick}
          onCreateClick={handleCreateClick}
          onPrevWeek={handlePrevWeek}
          onNextWeek={handleNextWeek}
          onToday={handleToday}
          onComplete={handleCompleteFromCard}
        />
      )}
      {view === 'gantt' && (
        <GanttView
          onTaskClick={handleTaskClick}
          onCreateClick={handleCreateClick}
          refreshTrigger={refreshTrigger}
          showCompleted={showCompleted}
        />
      )}

      {selectedTask && (
        <TaskModal
          task={selectedTask}
          onClose={() => setSelectedTask(null)}
          onComplete={handleTaskComplete}
          onDelete={handleTaskDelete}
          onSave={handleTaskSave}
        />
      )}
      {showCreate && (
        <CreateTaskForm
          defaultDate={createDefaultDate}
          parentId={createParentId}
          onClose={() => { setShowCreate(false); setCreateParentId(null) }}
          onSave={handleCreateSave}
        />
      )}
    </div>
  )
}
