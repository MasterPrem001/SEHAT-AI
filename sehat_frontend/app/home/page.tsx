"use client"

import { Suspense } from "react"
import { useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { 
  Heart, 
  ArrowRight, 
  Sparkles, 
  MessageCircle, 
  FileText, 
  Shield,
  Clock,
  Activity,
  Pill,
  User,
  LogOut,
  Calculator,
  Lightbulb,
  MapPin
} from "lucide-react"
import { LanguageSwitcher } from "@/components/language-switcher"
import { t, getGreeting, type Language } from "@/lib/translations"
import { useRequireAuth } from "@/hooks/use-require-auth"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"

function HomeContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const lang = (searchParams.get("lang") || "en") as Language
  const { isCheckingAuth, isAuthenticated, authConfigError } = useRequireAuth("/")
  const [isCheckingRole, setIsCheckingRole] = useState(true)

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
      <div className="min-h-screen bg-background flex items-center justify-center px-6">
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
          <span className="text-foreground">Loading dashboard...</span>
        </div>
      </div>
    )
  }

  const getLanguageDisplay = () => {
    if (lang === "hi") return "हिन्दी"
    if (lang === "mr") return "मराठी"
    return "English"
  }

  const features = [
    {
      icon: MessageCircle,
      title: t("smartConversations", lang),
      description: t("smartConversationsDesc", lang),
      color: "bg-primary/10 text-primary",
    },
    {
      icon: Sparkles,
      title: t("aiPoweredAnalysis", lang),
      description: t("aiPoweredAnalysisDesc", lang),
      color: "bg-accent/10 text-accent",
    },
    {
      icon: FileText,
      title: t("detailedReports", lang),
      description: t("detailedReportsDesc", lang),
      color: "bg-chart-3/20 text-chart-3",
    },
    {
      icon: Pill,
      title: t("medicineSuggestions", lang),
      description: t("medicineSuggestionsDesc", lang),
      color: "bg-chart-4/20 text-chart-4",
    },
  ]

  const quickActions = [
    {
      icon: Activity,
      title: t("startConsultation", lang),
      description: t("describeSymptoms", lang),
      action: "chat",
      primary: true,
    },
    {
      icon: Clock,
      title: t("viewHistory", lang),
      description: t("pastConsultations", lang),
      action: "history",
      primary: false,
    },
    {
      icon: FileText,
      title: t("myReports", lang),
      description: t("generatedReports", lang),
      action: "reports",
      primary: false,
    },
    {
      icon: Calculator,
      title: t("bmiCalculator", lang),
      description: t("checkBmi", lang),
      action: "bmi",
      primary: false,
    },
    {
      icon: MapPin,
      title: t("findNearbyDoctor", lang),
      description: t("findNearbyClinics", lang),
      action: "nearby-doctor",
      primary: false,
    },
    {
      icon: Lightbulb,
      title: t("healthTips", lang),
      description: t("dailyHealthTips", lang),
      action: "tips",
      primary: false,
    },
  ]

  const handleAction = (action: string) => {
    if (action === "chat") {
      router.push(`/chat?lang=${lang}`)
    } else if (action === "bmi") {
      router.push(`/bmi?lang=${lang}`)
    } else if (action === "tips") {
      router.push(`/health-tips?lang=${lang}`)
    } else if (action === "nearby-doctor") {
      router.push(`/find-nearby-doctor?lang=${lang}`)
    }
  }

  const handleSignOut = async () => {
    const supabase = getSupabaseBrowserClient()
    await supabase.auth.signOut()
    router.push("/")
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border sticky top-0 bg-background/95 backdrop-blur z-10">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
              <Heart className="w-6 h-6 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold text-foreground">{t("sehatAi", lang)}</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground px-3 py-1.5 rounded-full bg-secondary">
              {getLanguageDisplay()}
            </span>
            <LanguageSwitcher />
            <Button variant="ghost" size="icon" className="text-muted-foreground" onClick={handleSignOut}>
              <LogOut className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8">
        {/* Welcome Section */}
        <div className="mb-10">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
              <User className="w-7 h-7 text-primary" />
            </div>
            <div>
              <p className="text-muted-foreground">{getGreeting(lang)}</p>
              <h1 className="text-2xl md:text-3xl font-bold text-foreground">{t("welcomeMessage", lang)}</h1>
            </div>
          </div>
          <p className="text-muted-foreground max-w-2xl">
            {t("welcomeDescription", lang)}
          </p>
        </div>

        {/* Quick Actions */}
        <div className="grid md:grid-cols-3 lg:grid-cols-5 gap-4 mb-10">
          {quickActions.map((action, index) => (
            <Card 
              key={index} 
              className={`cursor-pointer transition-all hover:scale-[1.02] ${
                action.primary 
                  ? "bg-primary border-primary md:col-span-1" 
                  : "bg-card border-border hover:border-primary/50"
              }`}
              onClick={() => handleAction(action.action)}
            >
              <CardContent className="pt-6">
                <div className="flex flex-col items-center text-center gap-3">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                    action.primary 
                      ? "bg-primary-foreground/20" 
                      : "bg-primary/10"
                  }`}>
                    <action.icon className={`w-6 h-6 ${
                      action.primary ? "text-primary-foreground" : "text-primary"
                    }`} />
                  </div>
                  <div>
                    <h3 className={`font-semibold mb-1 ${
                      action.primary ? "text-primary-foreground" : "text-card-foreground"
                    }`}>
                      {action.title}
                    </h3>
                    <p className={`text-sm ${
                      action.primary ? "text-primary-foreground/80" : "text-muted-foreground"
                    }`}>
                      {action.description}
                    </p>
                  </div>
                  <ArrowRight className={`w-5 h-5 ${
                    action.primary ? "text-primary-foreground" : "text-muted-foreground"
                  }`} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Features Section */}
        <div className="mb-10">
          <h2 className="text-xl font-semibold text-foreground mb-6">
            {t("whatWeOffer", lang)}
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            {features.map((feature, index) => (
              <Card key={index} className="bg-card border-border">
                <CardContent className="pt-6">
                  <div className={`w-12 h-12 rounded-xl ${feature.color} flex items-center justify-center mb-4`}>
                    <feature.icon className="w-6 h-6" />
                  </div>
                  <h3 className="font-semibold text-card-foreground mb-2">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Trust Badge */}
        <Card className="bg-secondary border-border">
          <CardContent className="pt-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Shield className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-secondary-foreground mb-1">
                  {t("ethicalAi", lang)}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {t("ethicalAiDesc", lang)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Disclaimer */}
        <p className="text-center text-sm text-muted-foreground mt-8">
          {t("disclaimer", lang)}
        </p>
      </main>
    </div>
  )
}

export default function HomePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center animate-pulse">
            <Heart className="w-6 h-6 text-primary-foreground" />
          </div>
          <span className="text-foreground">Loading...</span>
        </div>
      </div>
    }>
      <HomeContent />
    </Suspense>
  )
}
