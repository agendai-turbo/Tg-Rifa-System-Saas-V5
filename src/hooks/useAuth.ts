import { useEffect } from 'react'
import { useAuthStore } from '@/store/authStore'
import { authService } from '@/services/authService'

export function useAuth() {
  const { user, loading, setUser, setLoading } = useAuthStore()

  useEffect(() => {
    authService.getSession().then((session) => {
      setUser(session?.user ?? null)
      setLoading(false)
    })

    const { data: listener } = authService.onAuthStateChange(async (_event, session) => {
      setUser(session?.user ?? null)
    })

    return () => listener.subscription.unsubscribe()
  }, [setUser, setLoading])

  const signIn = async (email: string, password: string) => {
    setLoading(true)
    try {
      await authService.signIn(email, password)
    } finally {
      setLoading(false)
    }
  }

  const signOut = async () => {
    await authService.signOut()
    setUser(null)
  }

  const updateUser = async (attributes: { email?: string; password?: string }) => {
    setLoading(true)
    try {
      await authService.updateUser(attributes)
      // O listener onAuthStateChange pegará as atualizações se o usuário recarregar,
      // mas podemos forçar um getSession se quisermos, porém a própria chamada já resolve.
    } finally {
      setLoading(false)
    }
  }

  return { user, loading, signIn, signOut, updateUser, isAdmin: !!user }
}
