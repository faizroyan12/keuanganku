'use server'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

const creds = (f: FormData) => ({ email: String(f.get('email')), password: String(f.get('password')) })

export async function login(formData: FormData) {
  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword(creds(formData))
  if (error) redirect('/login?error=' + encodeURIComponent(error.message))
  redirect('/')
}

export async function signup(formData: FormData) {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.signUp(creds(formData))
  if (error) redirect('/login?error=' + encodeURIComponent(error.message))
  if (data.session) redirect('/')
  redirect('/login?message=' + encodeURIComponent('Cek email untuk konfirmasi, lalu login.'))
}

export async function logout() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}
