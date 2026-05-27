export type Task = {
  id: string
  name: string
  color: string
  target: number
  totalGoal: number
  createdAt: string
}

export type CheckinMap = Record<string, number>

export type StoredState = {
  tasks: Task[]
  checkins: Record<string, CheckinMap>
}
