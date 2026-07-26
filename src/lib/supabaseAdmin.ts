/**
 * Cliente Supabase com service_role key — uso exclusivo do SuperAdmin.
 * Permite criar usuários no Auth sem confirmação de e-mail.
 *
 * ⚠️  NUNCA exponha este cliente em rotas públicas.
 *     Ele só deve ser usado em componentes protegidos por ProtectedRoute
 *     com verificação de role === 'super_admin'.
 */
import { createClient } from '@supabase/supabase-js'

const supabaseUrl        = import.meta.env.VITE_SUPABASE_URL        as string
const serviceRoleKey     = import.meta.env.VITE_SUPABASE_SERVICE_ROLE_KEY as string

export const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession:   false,
  },
})
