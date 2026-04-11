"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import type { User } from "@supabase/supabase-js"
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client"

export interface DoctorProfile {
  id: string
  role: "patient" | "doctor"
  full_name: string | null
  email: string | null
  doctor_registration_number: string | null
  doctor_mobile: string | null
  created_at: string | null
}

function getRoleFromMetadata(user: User): "patient" | "doctor" {
  return user.user_metadata?.role === "doctor" ? "doctor" : "patient"
}

export function useRequireDoctor(redirectTo = "/") {
  const router = useRouter()
  const [isCheckingAuth, setIsCheckingAuth] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [authConfigError, setAuthConfigError] = useState<string | null>(null)
  const [doctorProfile, setDoctorProfile] = useState<DoctorProfile | null>(null)

  useEffect(() => {
    let isMounted = true

    if (!isSupabaseConfigured) {
      setAuthConfigError("Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.")
      setIsCheckingAuth(false)
      setIsAuthenticated(false)
      return
    }

    const supabase = getSupabaseBrowserClient()

    const checkSessionAndRole = async () => {
      const { data, error } = await supabase.auth.getSession()

      if (!isMounted) {
        return
      }

      if (error || !data.session?.user) {
        setDoctorProfile(null)
        setIsAuthenticated(false)
        setIsCheckingAuth(false)
        router.replace(redirectTo)
        return
      }

      const user = data.session.user

      const { data: profileData, error: profileError } = await supabase
        .from("profiles")
        .select("id, role, full_name, email, doctor_registration_number, doctor_mobile, created_at")
        .eq("id", user.id)
        .maybeSingle()

      if (!isMounted) {
        return
      }

      const fallbackRole = getRoleFromMetadata(user)
      const resolvedRole =
        fallbackRole === "doctor" || profileData?.role === "doctor" ? "doctor" : "patient"

      if (!profileData || profileData.role !== resolvedRole) {
        const { error: upsertError } = await supabase.from("profiles").upsert(
          {
            id: user.id,
            email: user.email ?? null,
            full_name: user.user_metadata?.full_name ?? null,
            role: resolvedRole,
            doctor_registration_number: user.user_metadata?.doctor_registration_number ?? null,
            doctor_mobile: user.user_metadata?.doctor_mobile ?? null,
          },
          { onConflict: "id" },
        )

        void upsertError
      }

      if (resolvedRole !== "doctor") {
        setDoctorProfile(null)
        setIsAuthenticated(false)
        setIsCheckingAuth(false)
        router.replace("/home")
        return
      }

      setDoctorProfile(
        profileData ?? {
          id: user.id,
          role: "doctor",
          full_name: user.user_metadata?.full_name ?? null,
          email: user.email ?? null,
          doctor_registration_number: user.user_metadata?.doctor_registration_number ?? null,
          doctor_mobile: user.user_metadata?.doctor_mobile ?? null,
          created_at: null,
        },
      )
      setIsAuthenticated(true)
      setIsCheckingAuth(false)
    }

    void checkSessionAndRole()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!isMounted) {
        return
      }

      if (!session) {
        setDoctorProfile(null)
        setIsAuthenticated(false)
        router.replace(redirectTo)
        return
      }

      void checkSessionAndRole()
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
    doctorProfile,
  }
}
