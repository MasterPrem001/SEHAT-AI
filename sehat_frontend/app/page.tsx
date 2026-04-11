"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import type { User } from "@supabase/supabase-js"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Heart, Shield, Brain, Eye } from "lucide-react"
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client"

type UserRole = "patient" | "doctor"

function getRoleFromMetadata(user: User): UserRole {
  return user.user_metadata?.role === "doctor" ? "doctor" : "patient"
}

export default function LoginPage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [isSignUp, setIsSignUp] = useState(false)
  const [role, setRole] = useState<"patient" | "doctor">("patient")
  const [authMethod, setAuthMethod] = useState<"password" | "otp">("password")
  const [errorMessage, setErrorMessage] = useState("")
  const [successMessage, setSuccessMessage] = useState("")
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    doctorRegNumber: "",
  })

  const resolveUserRole = async (user: User): Promise<UserRole> => {
    const supabase = getSupabaseBrowserClient()
    const metadataRole = getRoleFromMetadata(user)

    const { data: profileData } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle()

    const resolvedRole: UserRole =
      metadataRole === "doctor" || profileData?.role === "doctor" ? "doctor" : "patient"

    const { error: upsertError } = await supabase.from("profiles").upsert(
      {
        id: user.id,
        email: user.email ?? null,
        full_name: user.user_metadata?.full_name ?? null,
        role: resolvedRole,
        doctor_registration_number: user.user_metadata?.doctor_registration_number ?? null,
      },
      { onConflict: "id" },
    )

    void upsertError

    return resolvedRole
  }

  const formatAuthErrorMessage = (message: string) => {
    if (message.toLowerCase().includes("error sending confirmation email")) {
      return "Supabase could not send the auth email. Check Supabase Authentication > Providers > Email (enabled), SMTP settings, and URL configuration (Site URL + Redirect URLs). For local testing, you can disable Confirm email temporarily."
    }

    return message
  }

  useEffect(() => {
    if (!isSupabaseConfigured) {
      return
    }

    const supabase = getSupabaseBrowserClient()
    void supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session?.user) {
        return
      }

      const resolvedRole = await resolveUserRole(data.session.user)

      if (resolvedRole === "doctor") {
        router.replace("/doctor/dashboard")
        return
      }

      router.replace("/language")
    })
  }, [router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage("")
    setSuccessMessage("")

    if (!isSupabaseConfigured) {
      setErrorMessage("Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.")
      return
    }

    if (isSignUp && formData.password !== formData.confirmPassword) {
      setErrorMessage("Passwords do not match.")
      return
    }

    if (isSignUp && role === "doctor" && !formData.doctorRegNumber.trim()) {
      setErrorMessage("Doctor registration number is required for doctor accounts.")
      return
    }

    if (!isSignUp && authMethod === "otp" && !formData.email.trim()) {
      setErrorMessage("Please enter your email address.")
      return
    }

    setIsLoading(true)

    try {
      const supabase = getSupabaseBrowserClient()

      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email: formData.email,
          password: formData.password,
          options: {
            data: {
              full_name: formData.name,
              role,
              doctor_registration_number: role === "doctor" ? formData.doctorRegNumber : null,
            },
          },
        })

        if (error) {
          setErrorMessage(formatAuthErrorMessage(error.message))
          return
        }

        if (!data.session) {
          setSuccessMessage("Account created. Check your inbox to confirm your email before signing in.")
          return
        }

        if (role === "doctor") {
          router.push("/doctor/dashboard")
        } else {
          router.push("/language")
        }
        return
      }

      if (authMethod === "otp") {
        const { error } = await supabase.auth.signInWithOtp({
          email: formData.email,
          options: {
            emailRedirectTo: `${window.location.origin}/`,
          },
        })

        if (error) {
          setErrorMessage(formatAuthErrorMessage(error.message))
          return
        }

        setSuccessMessage("Magic link sent. Open the email and continue securely.")
        return
      }

      const { data: signInData, error } = await supabase.auth.signInWithPassword({
        email: formData.email,
        password: formData.password,
      })

      if (error) {
        setErrorMessage(formatAuthErrorMessage(error.message))
        return
      }

      if (!signInData.user) {
        setErrorMessage("Unable to load your profile. Please try again.")
        return
      }

      const resolvedRole = await resolveUserRole(signInData.user)

      if (resolvedRole === "doctor") {
        router.push("/doctor/dashboard")
        return
      }

      router.push("/language")
    } finally {
      setIsLoading(false)
    }
  }

  const toggleMode = () => {
    setIsSignUp(!isSignUp)
    setRole("patient")
    setAuthMethod("password")
    setErrorMessage("")
    setSuccessMessage("")
    setFormData({ name: "", email: "", password: "", confirmPassword: "", doctorRegNumber: "" })
  }

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left Section - Branding */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-accent/10 to-transparent" />
        
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center">
              <Heart className="w-7 h-7 text-primary-foreground" />
            </div>
            <span className="text-2xl font-bold text-foreground">Sehat AI</span>
          </div>
        </div>

        <div className="relative z-10 space-y-8">
          <h1 className="text-5xl font-bold text-foreground leading-tight text-balance">
            Your trusted medical triage assistant
          </h1>
          <p className="text-xl text-muted-foreground leading-relaxed max-w-lg">
            Context-aware, explainable, and fair AI-powered healthcare guidance in your preferred language.
          </p>
          
          <div className="grid grid-cols-2 gap-6 pt-8">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center flex-shrink-0">
                <Brain className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Context-Aware</h3>
                <p className="text-sm text-muted-foreground">Adaptive multi-turn dialogue</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center flex-shrink-0">
                <Eye className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Explainable</h3>
                <p className="text-sm text-muted-foreground">Transparent reasoning</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center flex-shrink-0">
                <Shield className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Ethical AI</h3>
                <p className="text-sm text-muted-foreground">Bias detection & mitigation</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-lg bg-accent/20 flex items-center justify-center flex-shrink-0">
                <Heart className="w-5 h-5 text-accent" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Multilingual</h3>
                <p className="text-sm text-muted-foreground">Hindi, English, Marathi</p>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-sm text-muted-foreground">
          Advancing responsible AI adoption in healthcare
        </div>
      </div>

      {/* Right Section - Auth Form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <Card className="w-full max-w-md bg-card border-border">
          <CardHeader className="space-y-2 text-center">
            <div className="lg:hidden flex justify-center mb-4">
              <div className="w-14 h-14 rounded-xl bg-primary flex items-center justify-center">
                <Heart className="w-8 h-8 text-primary-foreground" />
              </div>
            </div>
            <CardTitle className="text-2xl font-bold text-card-foreground">
              {isSignUp ? "Create your account" : "Welcome back"}
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              {isSignUp 
                ? "Sign up to start your health consultation" 
                : "Sign in to access your medical triage assistant"
              }
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {!isSignUp && (
                <div className="grid grid-cols-2 gap-2 rounded-lg bg-secondary p-1">
                  <Button
                    type="button"
                    variant={authMethod === "password" ? "default" : "ghost"}
                    className="h-9"
                    onClick={() => setAuthMethod("password")}
                  >
                    Password
                  </Button>
                  <Button
                    type="button"
                    variant={authMethod === "otp" ? "default" : "ghost"}
                    className="h-9"
                    onClick={() => setAuthMethod("otp")}
                  >
                    Magic Link
                  </Button>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 rounded-lg bg-secondary p-1">
                <Button
                  type="button"
                  variant={role === "patient" ? "default" : "ghost"}
                  className="h-9"
                  onClick={() => setRole("patient")}
                >
                  Patient
                </Button>
                <Button
                  type="button"
                  variant={role === "doctor" ? "default" : "ghost"}
                  className="h-9"
                  onClick={() => setRole("doctor")}
                >
                  Doctor
                </Button>
              </div>

              {isSignUp && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label htmlFor="name" className="text-sm font-medium text-card-foreground">
                      Full Name
                    </label>
                    <Input
                      id="name"
                      type="text"
                      placeholder="Enter your full name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="bg-input border-border text-foreground placeholder:text-muted-foreground"
                      required
                    />
                  </div>
                  {role === "doctor" && (
                    <div className="space-y-2">
                      <label htmlFor="doctorRegNumber" className="text-sm font-medium text-card-foreground">
                        Doctor Registration Number
                      </label>
                      <Input
                        id="doctorRegNumber"
                        type="text"
                        placeholder="Enter your MCI/NMC registration number"
                        value={formData.doctorRegNumber}
                        onChange={(e) => setFormData({ ...formData, doctorRegNumber: e.target.value })}
                        className="bg-input border-border text-foreground placeholder:text-muted-foreground"
                        required
                      />
                    </div>
                  )}
                </div>
              )}
              <div className="space-y-2">
                <label htmlFor="email" className="text-sm font-medium text-card-foreground">
                  Email
                </label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="bg-input border-border text-foreground placeholder:text-muted-foreground"
                  required
                />
              </div>
              {(isSignUp || authMethod === "password") && (
                <div className="space-y-2">
                  <label htmlFor="password" className="text-sm font-medium text-card-foreground">
                    Password
                  </label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="Enter your password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="bg-input border-border text-foreground placeholder:text-muted-foreground"
                    required={isSignUp || authMethod === "password"}
                  />
                </div>
              )}
              {isSignUp && (
                <div className="space-y-2">
                  <label htmlFor="confirmPassword" className="text-sm font-medium text-card-foreground">
                    Confirm Password
                  </label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    placeholder="Confirm your password"
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                    className="bg-input border-border text-foreground placeholder:text-muted-foreground"
                    required
                  />
                </div>
              )}
              {!isSignUp && (
                <div className="flex items-center justify-between text-sm">
                  <label className="flex items-center gap-2 text-muted-foreground">
                    <input type="checkbox" className="rounded border-border" />
                    Remember me
                  </label>
                  <a href="#" className="text-primary hover:underline">
                    Forgot password?
                  </a>
                </div>
              )}

              {errorMessage && (
                <p className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                  {errorMessage}
                </p>
              )}

              {successMessage && (
                <p className="rounded-md border border-green-500/40 bg-green-500/10 px-3 py-2 text-sm text-green-300">
                  {successMessage}
                </p>
              )}

              <Button 
                type="submit" 
                className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                disabled={isLoading}
              >
                {isLoading
                  ? (isSignUp
                    ? "Creating account..."
                    : authMethod === "otp"
                      ? "Sending magic link..."
                      : "Signing in...")
                  : (isSignUp
                    ? "Create Account"
                    : authMethod === "otp"
                      ? "Send Magic Link"
                      : "Sign in")}
              </Button>
              <p className="text-center text-sm text-muted-foreground">
                {isSignUp ? "Already have an account? " : "Don't have an account? "}
                <button 
                  type="button"
                  onClick={toggleMode}
                  className="text-primary hover:underline"
                >
                  {isSignUp ? "Sign in" : "Sign up"}
                </button>
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
