import { z } from 'zod'

const passwordSchema = z.string().max(128).refine(
  password => new TextEncoder().encode(password).byteLength <= 72,
  'Password must not exceed 72 UTF-8 bytes.',
)

export const signupSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.email().trim().max(254).transform(value => value.toLowerCase()),
  password: passwordSchema.min(12),
}).strict()

export const loginSchema = z.object({
  email: z.email().trim().max(254).transform(value => value.toLowerCase()),
  password: passwordSchema.min(1),
}).strict()
