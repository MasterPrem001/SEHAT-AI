"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Heart, Globe, ArrowRight, Languages } from "lucide-react"
import { useRequireAuth } from "@/hooks/use-require-auth"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"

const languages = [
  {
    code: "en",
    name: "English",
    nativeName: "English",
    description: "Continue in English",
    flag: "EN",
  },
  {
    code: "hi",
    name: "Hindi",
    nativeName: "हिन्दी",
    description: "हिन्दी में जारी रखें",
    flag: "हि",
  },
  {
    code: "mr",
    name: "Marathi",
    nativeName: "मराठी",
    description: "मराठीत सुरू ठेवा",
    flag: "म",
  },
]

export default function LanguageSelectionPage() {
  const router = useRouter()
  const [selectedLanguage, setSelectedLanguage] = useState<string | null>(null)
  const [isCheckingRole, setIsCheckingRole] = useState(true)
  const { isCheckingAuth, isAuthenticated, authConfigError } = useRequireAuth("/")

  useEffect(() => {
    if (!isAuthenticated) {
      setIsCheckingRole(false)
      return
    }

    const checkRole = async () => {
      const supabase = getSupabaseBrowserClient()
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession()

      if (sessionError || !sessionData.session?.user) {
        setIsCheckingRole(false)
        return
      }

      const { data: profileData, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", sessionData.session.user.id)
        .maybeSingle()

      const metadataRole = sessionData.session.user.user_metadata?.role === "doctor" ? "doctor" : "patient"
      const resolvedRole =
        metadataRole === "doctor" || profileData?.role === "doctor" ? "doctor" : "patient"

      if (!profileData || profileData.role !== resolvedRole) {
        const { error: upsertError } = await supabase.from("profiles").upsert(
          {
            id: sessionData.session.user.id,
            email: sessionData.session.user.email ?? null,
            full_name: sessionData.session.user.user_metadata?.full_name ?? null,
            role: resolvedRole,
            doctor_registration_number: sessionData.session.user.user_metadata?.doctor_registration_number ?? null,
          },
          { onConflict: "id" },
        )

        void upsertError
      }

      if (resolvedRole === "doctor") {
        router.replace("/doctor/dashboard")
        return
      }

      setIsCheckingRole(false)
    }

    void checkRole()
  }, [isAuthenticated, router])

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center animate-pulse">
            <Heart className="w-6 h-6 text-primary-foreground" />
          </div>
          <span className="text-foreground">Checking session...</span>
        </div>
      </div>
    )
  }

  if (authConfigError) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <Card className="w-full max-w-lg bg-card border-border">
          <CardContent className="pt-6 space-y-4">
            <h2 className="text-xl font-semibold text-card-foreground">Supabase setup required</h2>
            <p className="text-sm text-muted-foreground">{authConfigError}</p>
            <Button onClick={() => router.push("/")} className="w-full">Back to login</Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!isAuthenticated) {
    return null
  }

  if (isCheckingRole) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center animate-pulse">
            <Heart className="w-6 h-6 text-primary-foreground" />
          </div>
          <span className="text-foreground">Checking session...</span>
        </div>
      </div>
    )
  }

  const handleContinue = () => {
    if (selectedLanguage) {
      localStorage.setItem("sehat-language", selectedLanguage)
      router.push(`/home?lang=${selectedLanguage}`)
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="border-b border-border">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
              <Heart className="w-6 h-6 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold text-foreground">Sehat AI</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-xl">
          {/* Icon and Title */}
          <div className="text-center mb-8">
            <div className="w-20 h-20 rounded-2xl bg-accent/10 flex items-center justify-center mx-auto mb-6">
              <Languages className="w-10 h-10 text-accent" />
            </div>
            <h1 className="text-3xl font-bold text-foreground mb-3 text-balance">
              Choose Your Language
            </h1>
            <p className="text-muted-foreground text-lg">
              Select your preferred language for the consultation
            </p>
          </div>

          {/* Language Options */}
          <Card className="bg-card border-border">
            <CardContent className="pt-6 space-y-4">
              <div className="grid gap-3">
                {languages.map((lang) => (
                  <button
                    key={lang.code}
                    onClick={() => setSelectedLanguage(lang.code)}
                    className={`w-full p-5 rounded-xl border-2 text-left transition-all ${
                      selectedLanguage === lang.code
                        ? "border-primary bg-primary/10"
                        : "border-border bg-secondary hover:border-primary/50 hover:bg-secondary/80"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-lg font-bold ${
                          selectedLanguage === lang.code
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground"
                        }`}>
                          {lang.flag}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-lg font-semibold text-foreground">{lang.nativeName}</span>
                            <span className="text-sm text-muted-foreground">({lang.name})</span>
                          </div>
                          <p className="text-sm text-muted-foreground mt-0.5">{lang.description}</p>
                        </div>
                      </div>
                      <div
                        className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                          selectedLanguage === lang.code
                            ? "border-primary bg-primary"
                            : "border-muted-foreground"
                        }`}
                      >
                        {selectedLanguage === lang.code && (
                          <div className="w-2.5 h-2.5 rounded-full bg-primary-foreground" />
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              <Button
                onClick={handleContinue}
                disabled={!selectedLanguage}
                className="w-full bg-primary text-primary-foreground hover:bg-primary/90 mt-6"
                size="lg"
              >
                Continue
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </CardContent>
          </Card>

          {/* Footer Text */}
          <p className="text-center text-sm text-muted-foreground mt-6">
            You can change your language preference anytime from settings
          </p>
        </div>
      </main>
    </div>
  )
}
