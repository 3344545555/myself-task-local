import type { StoredState, Task } from './types'

export const STORAGE_KEY = 'habit-tracker-local-state'

export const DEFAULT_TASKS: Task[] = [
  { id: crypto.randomUUID(), name: '喝水', color: '#f472b6', target: 8, totalGoal: 100, createdAt: new Date().toISOString() },
  { id: crypto.randomUUID(), name: '阅读', color: '#fb7185', target: 1, totalGoal: 30, createdAt: new Date().toISOString() },
  { id: crypto.randomUUID(), name: '运动', color: '#f9a8d4', target: 1, totalGoal: 20, createdAt: new Date().toISOString() },
]

export const createInitialState = (): StoredState => ({
  tasks: DEFAULT_TASKS,
  checkins: {},
})

export function loadState(): StoredState {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return createInitialState()

  try {
    const parsed = JSON.parse(raw) as Partial<StoredState>
    return {
      tasks: Array.isArray(parsed.tasks)
        ? parsed.tasks.map((task) => ({
            ...task,
            totalGoal: typeof task.totalGoal === 'number' && task.totalGoal > 0 ? task.totalGoal : 100,
          }))
        : DEFAULT_TASKS,
      checkins: parsed.checkins && typeof parsed.checkins === 'object' ? parsed.checkins : {},
    }
  } catch {
    return createInitialState()
  }
}

export function saveState(state: StoredState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

export function getDateKey(date = new Date()) {
  return date.toLocaleDateString('sv-SE')
}

export function getWeekDates() {
  const today = new Date()
  const day = today.getDay()
  const mondayOffset = day === 0 ? -6 : 1 - day
  const monday = new Date(today)
  monday.setDate(today.getDate() + mondayOffset)

  return Array.from({ length: 7 }).map((_, index) => {
    const current = new Date(monday)
    current.setDate(monday.getDate() + index)
    return getDateKey(current)
  })
}

export function getTaskProgress(value: number, target: number) {
  if (target <= 0) return 0
  return Math.min(100, Math.round((value / target) * 100))
}

export function getTaskOverallProgress(taskId: string, totalGoal: number, checkins: StoredState['checkins']) {
  if (totalGoal <= 0) return 0

  const totalDone = Object.values(checkins).reduce((sum, daily) => sum + (daily[taskId] ?? 0), 0)
  return Math.min(100, Math.round((totalDone / totalGoal) * 100))
}

export function getTaskTotalDone(taskId: string, checkins: StoredState['checkins']) {
  return Object.values(checkins).reduce((sum, daily) => sum + (daily[taskId] ?? 0), 0)
}

export function getTodayContributionPercent(value: number, totalGoal: number) {
  if (totalGoal <= 0) return 0
  return Math.min(100, Number(((value / totalGoal) * 100).toFixed(1)))
}

export function getTaskStreak(taskId: string, checkins: StoredState['checkins']) {
  let streak = 0
  const cursor = new Date()

  while (true) {
    const key = getDateKey(cursor)
    const value = checkins[key]?.[taskId] ?? 0
    if (value <= 0) break
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }

  return streak
}
