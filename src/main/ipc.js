import { ipcMain } from 'electron'
import { getAllForWeek, getAllForRange, getSubtasksByParent, createTask, getById, updateTask, completeTask, deleteTask } from './db.js'
import dayjs from 'dayjs'

export function registerIpcHandlers() {
  ipcMain.handle('tasks:getWeek', (_event, { weekStart, includeCompleted }) => {
    const weekEnd = dayjs(weekStart).add(6, 'day').format('YYYY-MM-DD')
    return getAllForWeek(weekStart, weekEnd, includeCompleted)
  })

  ipcMain.handle('tasks:getRange', (_event, { rangeStart, rangeEnd, includeCompleted }) => {
    return getAllForRange(rangeStart, rangeEnd, includeCompleted)
  })

  ipcMain.handle('tasks:getSubtasks', (_event, { parentId }) => {
    return getSubtasksByParent(parentId)
  })

  ipcMain.handle('tasks:create', (_event, data) => {
    return createTask(data)
  })

  ipcMain.handle('tasks:getOne', (_event, { id }) => {
    return getById(id)
  })

  ipcMain.handle('tasks:update', (_event, data) => {
    return updateTask(data)
  })

  ipcMain.handle('tasks:complete', (_event, { id }) => {
    return completeTask(id)
  })

  ipcMain.handle('tasks:delete', (_event, { id }) => {
    return deleteTask(id)
  })
}
