export interface HealthResponse {
  status: 'ok'
  service: 'linguaway-back' | 'linguaway-supabase'
}

export type LearningLevel = 'A1' | 'A2'
export type PracticeStep = 'order' | 'drink' | 'bill' | 'complete'
export type MissionGoal = { step: Exclude<PracticeStep, 'complete'>; label: string; hint: string; sample: string; sampleUz: string }
export type DailyMission = {
  day: string
  key: string
  title: string
  description: string
  food: string | null
  drink: string | null
  rewardXp: number
  goals: MissionGoal[]
}
export type LearningFeedback = { correction: string; explanation: string; vocabulary: string[] }
export type PracticeMessage = {
  id: string
  role: 'learner' | 'waiter'
  text: string
  feedback?: LearningFeedback
}
export type PracticeState = {
  id: string
  mission: DailyMission
  level: LearningLevel
  step: PracticeStep
  ordered: string | null
  drink: string | null
  accepted: number
  attempts: number
  version: number
  messages: PracticeMessage[]
}
export type LearningProgress = { xp: number; completedDays: number }
export type LearnerProfile = {
  id: string
  level: LearningLevel
  liveAiEnabled: boolean
  voiceEnabled: boolean
  progress: LearningProgress
  mission: DailyMission
}
export type LoginResponse = { token: string; expiresAt: string; learner: LearnerProfile }
