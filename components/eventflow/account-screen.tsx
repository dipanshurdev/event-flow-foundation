'use client'

import { FormEvent, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { Brand } from './brand'

export function AccountScreen({ mode }: { mode: 'login' | 'signup' }) {
  const signup = mode === 'signup'
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    setPending(true)
    setError('')
    setSuccess('')
    const form = new FormData(event.currentTarget)
    const payload = {
      ...(signup ? { name: String(form.get('name') ?? '') } : {}),
      email: String(form.get('email') ?? ''),
      password: String(form.get('password') ?? ''),
    }
    try {
      const response = await fetch(`/api/auth/${signup ? 'signup' : 'login'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const result = await response.json() as { error?: string }
      if (!response.ok) {
        setError(result.error ?? 'We could not complete your request. Please try again.')
        return
      }
      setSuccess(signup ? 'Your workspace is ready. Opening your dashboard…' : 'You are signed in. Opening your dashboard…')
      router.replace('/dashboard')
      router.refresh()
    } catch {
      setError('We could not reach EventFlow. Check your connection and try again.')
    } finally {
      setPending(false)
    }
  }

  return <main className="flex min-h-screen bg-card"><section className="flex w-full flex-col px-6 py-8 sm:px-12 lg:w-1/2 lg:px-20"><Brand /><div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-7 py-16"><div><Link href="/" className="mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft size={16} /> Back to home</Link><p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">{signup ? 'Get started' : 'Welcome back'}</p><h1 className="mt-3 text-4xl font-semibold tracking-tight">{signup ? 'Create your workspace' : 'Log in to EventFlow'}</h1><p className="mt-3 text-sm leading-relaxed text-muted-foreground">{signup ? 'Bring your team and your events together in one place.' : 'Your events, your people, all in one place.'}</p></div><form className="flex flex-col gap-5" onSubmit={submit} noValidate>{signup && <label className="flex flex-col gap-2 text-sm font-medium">Organization name<input name="name" autoComplete="organization" required minLength={2} maxLength={120} placeholder="Your organization" className="h-12 rounded-md border bg-card px-3 text-sm" /></label>}<label className="flex flex-col gap-2 text-sm font-medium">Work email<input name="email" autoComplete="email" required type="email" maxLength={254} placeholder="you@organization.com" className="h-12 rounded-md border bg-card px-3 text-sm" /></label><label className="flex flex-col gap-2 text-sm font-medium">Password<input name="password" autoComplete={signup ? 'new-password' : 'current-password'} required type="password" minLength={signup ? 12 : 1} maxLength={128} placeholder={signup ? 'At least 12 characters' : 'Enter your password'} className="h-12 rounded-md border bg-card px-3 text-sm" /></label>{error && <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-sm text-destructive">{error}</p>}{success && <p role="status" className="rounded-md border border-primary/30 bg-primary/5 px-3 py-2.5 text-sm text-primary">{success}</p>}<button type="submit" disabled={pending} className="flex h-12 items-center justify-center gap-2 rounded-md bg-primary text-sm font-semibold text-primary-foreground disabled:cursor-wait disabled:opacity-60">{pending ? 'Please wait…' : signup ? 'Create workspace' : 'Log in'} {!pending && <ArrowRight size={16} />}</button></form><p className="text-sm text-muted-foreground">{signup ? 'Already have an account?' : 'New to EventFlow?'} <Link href={signup ? '/login' : '/signup'} className="font-semibold text-primary">{signup ? 'Log in' : 'Create an account'}</Link></p></div><p className="text-xs text-muted-foreground">© 2026 EventFlow. Made for bringing people together.</p></section><aside className="hidden w-1/2 flex-col justify-between bg-primary p-16 text-primary-foreground lg:flex"><p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary-foreground/70">A little more room for connection</p><div><p className="max-w-xl text-5xl font-medium leading-tight tracking-tight">Good things happen when people come together.</p><p className="mt-6 max-w-md leading-relaxed text-primary-foreground/75">One considered space for the details, so you can focus on making every gathering memorable.</p><div className="mt-12 flex flex-col gap-4 text-sm"><span className="flex items-center gap-3"><Check size={18} /> All your events in one place</span><span className="flex items-center gap-3"><Check size={18} /> A clearer view of your community</span><span className="flex items-center gap-3"><Check size={18} /> More time for the moments that matter</span></div></div><p className="text-sm text-primary-foreground/70">Thoughtfully made for event people.</p></aside></main>
}
