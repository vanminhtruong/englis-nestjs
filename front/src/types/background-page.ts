export interface BackgroundPage<T> {
  items: T[]
  page: number
  pageCount: number
}

export interface PresetBackground {
  id: string
  name: string
  url: string
  previewUrl?: string
  category: string | null
  icon: string | null
}
