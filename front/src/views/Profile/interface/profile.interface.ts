export interface UserProfile {
  id: string
  email: string
  fullName: string
  avatar?: string
  totalScore: number
  totalWords: number
  theme?: string
  seasonalThemesEnabled?: boolean
  normalPatternEnabled?: boolean
  accountMenuPins?: (string | null)[] | null
  hasPassword?: boolean
}
