import Link from 'next/link'
import { Ticket } from 'lucide-react'

export function Brand() {
  return <Link href="/" className="inline-flex items-center gap-2.5 text-xl font-bold tracking-tight text-foreground" aria-label="EventFlow home"><span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground"><Ticket size={20} strokeWidth={2.3} /></span>eventflow<span className="text-accent">.</span></Link>
}
