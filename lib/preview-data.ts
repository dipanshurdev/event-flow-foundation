export type EventStatus = 'Published' | 'Draft' | 'Completed'
export type PreviewEvent = { id: string; title: string; category: string; date: string; month: string; day: string; time: string; location: string; registrations: number; capacity: number; status: EventStatus; style: 'blue' | 'orange' | 'light' }

// Preview-only content; replace with API data when the backend is introduced.
export const previewEvents: PreviewEvent[] = [
  { id: 'evt-1', title: 'The Creative Exchange', category: 'Conference', date: 'Sep 24, 2026', month: 'SEP', day: '24', time: '9:00 AM', location: 'Brooklyn, New York', registrations: 248, capacity: 300, status: 'Published', style: 'blue' },
  { id: 'evt-2', title: 'Founders & Friends', category: 'Networking', date: 'Oct 08, 2026', month: 'OCT', day: '08', time: '6:30 PM', location: 'Austin, Texas', registrations: 86, capacity: 120, status: 'Published', style: 'orange' },
  { id: 'evt-3', title: 'Designing What’s Next', category: 'Workshop', date: 'Oct 16, 2026', month: 'OCT', day: '16', time: '11:00 AM', location: 'Online event', registrations: 0, capacity: 100, status: 'Draft', style: 'light' },
]
export const previewRegistrations = [
  { initials: 'AM', name: 'Alex Morgan', email: 'alex.morgan@example.com', event: 'The Creative Exchange', date: 'Sep 18, 2026' },
  { initials: 'JT', name: 'Jordan Taylor', email: 'jordan.taylor@example.com', event: 'Founders & Friends', date: 'Sep 17, 2026' },
  { initials: 'SK', name: 'Sam Kim', email: 'sam.kim@example.com', event: 'The Creative Exchange', date: 'Sep 16, 2026' },
]
