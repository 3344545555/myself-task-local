import { CalendarCheck2, Flame, ListTodo, Plus, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { Task } from './types'
import {
  getDateKey,
  getTaskOverallProgress,
  getTaskProgress,
  getTaskStreak,
  getTaskTotalDone,
  getTodayContributionPercent,
  getWeekDates,
  loadState,
  saveState,
} from './utils'

function App() {
  const [state, setState] = useState(loadState)
  const [newTask, setNewTask] = useState({
    name: '',
    target: 1,
    totalGoal: 100,
    color: '#f472b6',
  })

  useEffect(() => {
    saveState(state)
  }, [state])

  const today = getDateKey()
  const todayCheckins = state.checkins[today] ?? {}

  const todayCompleted = state.tasks.filter((task) => (todayCheckins[task.id] ?? 0) >= task.target).length

  const weeklyData = useMemo(() => {
    return getWeekDates().map((date) => {
      const total = state.tasks.length
      const completed = state.tasks.filter((task) => (state.checkins[date]?.[task.id] ?? 0) >= task.target).length
      return {
        date: date.slice(5),
        完成数: completed,
        未完成: Math.max(total - completed, 0),
      }
    })
  }, [state])

  const totalTodayProgress = useMemo(() => {
    if (state.tasks.length === 0) return 0
    const sum = state.tasks.reduce((acc, task) => {
      const value = todayCheckins[task.id] ?? 0
      return acc + getTaskProgress(value, task.target)
    }, 0)
    return Math.round(sum / state.tasks.length)
  }, [state.tasks, todayCheckins])

  const averageOverallProgress = useMemo(() => {
    if (state.tasks.length === 0) return 0
    const sum = state.tasks.reduce(
      (acc, task) => acc + getTaskOverallProgress(task.id, task.totalGoal, state.checkins),
      0,
    )
    return Math.round(sum / state.tasks.length)
  }, [state])

  const updateCheckin = (taskId: string, value: number) => {
    setState((current) => ({
      ...current,
      checkins: {
        ...current.checkins,
        [today]: {
          ...(current.checkins[today] ?? {}),
          [taskId]: Math.max(0, value),
        },
      },
    }))
  }

  const addTask = () => {
    const name = newTask.name.trim()
    if (!name) return

    const task: Task = {
      id: crypto.randomUUID(),
      name,
      color: newTask.color,
      target: Math.max(1, Number(newTask.target) || 1),
      totalGoal: Math.max(1, Number(newTask.totalGoal) || 1),
      createdAt: new Date().toISOString(),
    }

    setState((current) => ({ ...current, tasks: [...current.tasks, task] }))
    setNewTask({ name: '', target: 1, totalGoal: 100, color: '#f472b6' })
  }

  const deleteTask = (taskId: string) => {
    setState((current) => ({
      tasks: current.tasks.filter((task) => task.id !== taskId),
      checkins: Object.fromEntries(
        Object.entries(current.checkins).map(([date, values]) => {
          const nextValues = { ...values }
          delete nextValues[taskId]
          return [date, nextValues]
        }),
      ),
    }))
  }

  return (
    <div className="min-h-screen px-4 py-8 text-rose-950 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="rounded-[32px] bg-white/80 p-6 shadow-[0_16px_50px_rgba(244,114,182,0.12)] ring-1 ring-pink-100 backdrop-blur">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <h1 className="mt-2 text-3xl font-bold tracking-tight text-rose-950">每日任务进度面板</h1>
              <p className="mt-2 text-sm text-rose-700">
                
              </p>
            </div>
            <div className="rounded-3xl bg-gradient-to-br from-pink-500 to-rose-400 px-5 py-4 text-white shadow-lg shadow-pink-200">
              <div className="text-sm text-pink-100">今天</div>
              <div className="text-xl font-semibold">{today}</div>
            </div>
          </div>
        </header>

        <section className="grid gap-4 md:grid-cols-4">
          <StatCard icon={<ListTodo className="h-5 w-5" />} label="任务总数" value={`${state.tasks.length}`} />
          <StatCard icon={<CalendarCheck2 className="h-5 w-5" />} label="今日已完成" value={`${todayCompleted}/${state.tasks.length || 0}`} />
          <StatCard icon={<Flame className="h-5 w-5" />} label="今日打卡进度" value={`${totalTodayProgress}%`} />
          <StatCard icon={<Flame className="h-5 w-5" />} label="总目标平均完成度" value={`${averageOverallProgress}%`} />
        </section>

        <section className="grid gap-6 lg:grid-cols-[1.35fr_0.85fr]">
          <div className="rounded-[32px] bg-white/85 p-5 shadow-[0_16px_50px_rgba(244,114,182,0.12)] ring-1 ring-pink-100">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold text-rose-950">今日任务</h2>
                <p className="text-sm text-rose-700">每次打卡除了完成今日目标，也会推进你的总计划。</p>
              </div>
            </div>

            <div className="space-y-4">
              {state.tasks.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-pink-200 bg-pink-50/70 px-4 py-10 text-center text-rose-500">
                  还没有任务，右边先加一个喜欢的小目标吧。
                </div>
              ) : (
                state.tasks.map((task) => {
                  const value = todayCheckins[task.id] ?? 0
                  const dailyProgress = getTaskProgress(value, task.target)
                  const streak = getTaskStreak(task.id, state.checkins)
                  const totalDone = getTaskTotalDone(task.id, state.checkins)
                  const overallProgress = getTaskOverallProgress(task.id, task.totalGoal, state.checkins)
                  const contribution = getTodayContributionPercent(value, task.totalGoal)

                  return (
                    <div
                      key={task.id}
                      className="rounded-[28px] border border-pink-100 bg-gradient-to-br from-white to-pink-50/70 p-5 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-3">
                            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: task.color }} />
                            <h3 className="truncate text-lg font-semibold text-rose-950">{task.name}</h3>
                          </div>
                          <div className="mt-2 flex flex-wrap gap-2 text-sm text-rose-700">
                            <span>今日 {value}/{task.target}</span>
                            <span>·</span>
                            <span>累计 {totalDone}/{task.totalGoal}</span>
                            <span>·</span>
                            <span>连续打卡 {streak} 天</span>
                          </div>
                        </div>
                        <button
                          onClick={() => deleteTask(task.id)}
                          className="rounded-2xl p-2 text-rose-300 transition hover:bg-rose-50 hover:text-rose-500"
                          aria-label={`删除${task.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-4 grid gap-4 md:grid-cols-2">
                        <div>
                          <div className="mb-2 flex items-center justify-between text-sm text-rose-700">
                            <span>今日进度</span>
                            <span>{dailyProgress}%</span>
                          </div>
                          <div className="h-3 overflow-hidden rounded-full bg-pink-100">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{ width: `${dailyProgress}%`, backgroundColor: task.color }}
                            />
                          </div>
                        </div>

                        <div>
                          <div className="mb-2 flex items-center justify-between text-sm text-rose-700">
                            <span>总完成度</span>
                            <span>{overallProgress}%</span>
                          </div>
                          <div className="h-3 overflow-hidden rounded-full bg-pink-100">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{ width: `${overallProgress}%`, backgroundColor: '#ec4899' }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 rounded-2xl bg-pink-50 px-4 py-3 text-sm text-rose-700">
                        今天的打卡对这个任务总进度的贡献：
                        <span className="ml-1 font-semibold text-pink-600">{contribution}%</span>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-3">
                        <button
                          onClick={() => updateCheckin(task.id, value + 1)}
                          className="rounded-2xl bg-gradient-to-r from-pink-500 to-rose-400 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:opacity-90"
                        >
                          打卡 +1
                        </button>
                        <button
                          onClick={() => updateCheckin(task.id, task.target)}
                          className="rounded-2xl bg-pink-100 px-4 py-2 text-sm font-medium text-rose-700 transition hover:bg-pink-200"
                        >
                          今日直接完成
                        </button>
                        <button
                          onClick={() => updateCheckin(task.id, Math.max(0, value - 1))}
                          className="rounded-2xl bg-pink-100 px-4 py-2 text-sm font-medium text-rose-700 transition hover:bg-pink-200"
                        >
                          -1
                        </button>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-[32px] bg-white/85 p-5 shadow-[0_16px_50px_rgba(244,114,182,0.12)] ring-1 ring-pink-100">
              <h2 className="text-xl font-semibold text-rose-950">新增任务</h2>
              <p className="mt-1 text-sm text-rose-700">你可以设置每日目标，也可以设置整个任务的总目标。</p>

              <div className="mt-4 space-y-4">
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-rose-700">任务名称</span>
                  <input
                    value={newTask.name}
                    onChange={(e) => setNewTask((current) => ({ ...current, name: e.target.value }))}
                    placeholder="比如：瘦腿、读书、练字"
                    className="w-full rounded-2xl border border-pink-100 bg-pink-50/80 px-4 py-3 outline-none transition focus:border-pink-300 focus:bg-white"
                  />
                </label>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-2 block text-sm font-medium text-rose-700">每日打卡次数</span>
                    <input
                      type="number"
                      min={1}
                      value={newTask.target}
                      onChange={(e) =>
                        setNewTask((current) => ({
                          ...current,
                          target: Math.max(1, Number(e.target.value) || 1),
                        }))
                      }
                      className="w-full rounded-2xl border border-pink-100 bg-pink-50/80 px-4 py-3 outline-none transition focus:border-pink-300 focus:bg-white"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-sm font-medium text-rose-700">总完成目标</span>
                    <input
                      type="number"
                      min={1}
                      value={newTask.totalGoal}
                      onChange={(e) =>
                        setNewTask((current) => ({
                          ...current,
                          totalGoal: Math.max(1, Number(e.target.value) || 1),
                        }))
                      }
                      className="w-full rounded-2xl border border-pink-100 bg-pink-50/80 px-4 py-3 outline-none transition focus:border-pink-300 focus:bg-white"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-rose-700">任务颜色</span>
                  <input
                    type="color"
                    value={newTask.color}
                    onChange={(e) => setNewTask((current) => ({ ...current, color: e.target.value }))}
                    className="h-[50px] w-24 cursor-pointer rounded-2xl border border-pink-100 bg-white p-2"
                  />
                </label>

                <button
                  onClick={addTask}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-pink-500 to-rose-400 px-4 py-3 font-medium text-white transition hover:opacity-90"
                >
                  <Plus className="h-4 w-4" />
                  添加任务
                </button>
              </div>
            </div>

            <div className="rounded-[32px] bg-white/85 p-5 shadow-[0_16px_50px_rgba(244,114,182,0.12)] ring-1 ring-pink-100">
              <div className="mb-4">
                <h2 className="text-xl font-semibold text-rose-950">本周完成概览</h2>
                <p className="mt-1 text-sm text-rose-700">看一下这一周的完成节奏有没有稳住。</p>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklyData}>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#fbcfe8" />
                    <XAxis dataKey="date" tickLine={false} axisLine={false} stroke="#9d174d" />
                    <YAxis allowDecimals={false} tickLine={false} axisLine={false} stroke="#9d174d" />
                    <Tooltip />
                    <Bar dataKey="完成数" stackId="a" fill="#ec4899" radius={[8, 8, 0, 0]} />
                    <Bar dataKey="未完成" stackId="a" fill="#fce7f3" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

type StatCardProps = {
  icon: React.ReactNode
  label: string
  value: string
}

function StatCard({ icon, label, value }: StatCardProps) {
  return (
    <div className="rounded-[28px] bg-white/85 p-5 shadow-[0_16px_50px_rgba(244,114,182,0.12)] ring-1 ring-pink-100">
      <div className="flex items-center gap-3 text-rose-700">
        <div className="rounded-2xl bg-pink-50 p-2 text-pink-500">{icon}</div>
        <span className="text-sm font-medium">{label}</span>
      </div>
      <div className="mt-4 text-3xl font-bold text-rose-950">{value}</div>
    </div>
  )
}

export default App
