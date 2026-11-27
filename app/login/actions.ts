'use server'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

const creds = (f: FormData) => ({
  email: String(f.get('email') ?? '').trim(),
  password: String(f.get('password') ?? ''),
})

async function getOrigin() {
  const h = await headers()
  const origin = h.get('origin')
  if (origin) return origin
  const host = h.get('x-forwarded-host') ?? h.get('host')
  const proto = h.get('x-forwarded-proto') ?? 'https'
  return host ? `${proto}://${host}` : 'http://localhost:3000'
}

export async function login(formData: FormData) {
  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword(creds(formData))
  if (error) redirect('/login?error=' + encodeURIComponent(error.message))
  redirect('/')
}

export async function signup(formData: FormData) {
  const supabase = await createClient()
  const origin = await getOrigin()
  const { email, password } = creds(formData)
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${origin}/auth/callback` },
  })
  if (error) redirect('/login?error=' + encodeURIComponent(error.message))
  if (data.session) redirect('/')
  redirect('/login?message=' + encodeURIComponent('Cek email untuk konfirmasi, lalu login.'))
}

export async function logout() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}
