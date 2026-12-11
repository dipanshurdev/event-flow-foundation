import Link from 'next/link'
import { ArrowLeft, CalendarX } from 'lucide-react'

export default function EventNotFound() {
  return <main className="flex min-h-screen items-center justify-center bg-background px-5 py-12"><div className="w-full max-w-md rounded-2xl border bg-card p-8 text-center shadow-sm"><div className="mx-auto flex size-12 items-center justify-center rounded-full bg-secondary text-primary"><CalendarX size={22}/></div><h1 className="mt-5 text-2xl font-semibold tracking-tight">Event page not found</h1><p className="mt-2 text-sm leading-6 text-muted-foreground">This event is unavailable or has not been published.</p><Link href="/" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary"><ArrowLeft size={16}/> Back to EventFlow</Link></div></main>
}
