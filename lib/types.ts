export type EventStatus = 'upcoming' | 'open' | 'closed' | 'archived'

export interface PuzzelEvent {
  id: string
  firebaseId: string
  name: string
  description?: string
  icon?: string
  color?: string
  gradient?: string
  startDate?: string
  endDate?: string
  status: EventStatus
  evaluationOpenDate?: string
}

export interface PuzzelFunction {
  id: string
  firebaseId: string
  eventId: string
  name: string
  description: string
  colorIndex?: number
}

export interface TimeSlot {
  id: string
  firebaseId: string
  eventId: string
  functionId: string
  date: string
  startTime: string
  endTime: string
  capacity: number
  booked: number
}

export interface Booking {
  id: string
  firebaseId: string
  eventId: string
  slotId: string
  functionId: string
  date: string
  startTime: string
  endTime: string
  name: string
  email: string
  phone?: string
  bookingDate: string
}

export interface EvaluationQuestion {
  id: string
  firebaseId: string
  eventId: string
  type: 'text' | 'textarea' | 'select' | 'rating'
  label: string
  fieldName: string
  placeholder?: string
  options?: { value: string; label: string }[] | 'functions'
  min?: number
  max?: number
  order: number
  required: boolean
}

export interface Evaluation {
  id: string
  firebaseId: string
  eventId: string
  submittedDate: string
  [key: string]: unknown
}
