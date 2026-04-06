// src/lib/supabase.ts
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase URL or Anon Key missing in environment variables.')
}

export const supabase = createClient(supabaseUrl || '', supabaseAnonKey || '')

/**
 * Helper to call Supabase Edge Functions with Privy Auth
 */
export async function callEdgeFunction<T>(
  functionName: string,
  options: {
    method?: 'POST' | 'GET' | 'PUT' | 'DELETE'
    body?: any
    token?: string
  } = {}
): Promise<T> {
  const { method = 'POST', body, token } = options
  
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  const { data, error } = await supabase.functions.invoke(functionName, {
    method,
    headers,
    body: JSON.stringify(body),
  })

  if (error) {
    throw new Error(error.message || `Error calling edge function ${functionName}`)
  }

  return data as T
}
