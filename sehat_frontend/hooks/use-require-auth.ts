"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client"

export function useRequireAuth(redirectTo = "/") {
  const router = useRouter()
  const [isCheckingAuth, setIsCheckingAuth] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [authConfigError, setAuthConfigError] = useState<string | null>(null)

  useEffect(() => {
    let isMounted = true

    if (!isSupabaseConfigured) {
      setAuthConfigError("Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.")
      setIsCheckingAuth(false)
      setIsAuthenticated(false)
      return
    }

    const supabase = getSupabaseBrowserClient()

    const checkSession = async () => {
      const { data, error } = await supabase.auth.getSession()

      if (!isMounted) {
        return
      }

      if (error || !data.session) {
        setIsAuthenticated(false)
        setIsCheckingAuth(false)
        router.replace(redirectTo)
        return
      }

      setIsAuthenticated(true)
      setIsCheckingAuth(false)
    }

    void checkSession()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!isMounted) {
        return
      }

      if (!session) {
        setIsAuthenticated(false)
        router.replace(redirectTo)
        return
      }

      setIsAuthenticated(true)
    })

    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [redirectTo, router])

  return {
    isCheckingAuth,
    isAuthenticated,
    authConfigError,
  }
}
