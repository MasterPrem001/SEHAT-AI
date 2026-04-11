"use client"

import { Suspense, useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Heart, ArrowLeft, LogOut } from "lucide-react"
import { LanguageSwitcher } from "@/components/language-switcher"
import { t, type Language } from "@/lib/translations"
import { useRequireAuth } from "@/hooks/use-require-auth"
import { FindNearbyDoctor } from "@/components/find-nearby-doctor"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"

function FindNearbyDoctorContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const lang = (searchParams.get("lang") || "en") as Language
  const { isCheckingAuth, isAuthenticated, authConfigError } = useRequireAuth("/")

  const getLanguageDisplay = () => {
    if (lang === "hi") return "हिन्दी"
    if (lang === "mr") return "मराठी"
    return "English"
  }

  const handleSignOut = async () => {
    const supabase = getSupabaseBrowserClient()
    await supabase.auth.signOut()
    router.push("/")
  }

  const handleNavigateBack = () => {
    router.push(`/home?lang=${lang}`)
  }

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

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border sticky top-0 bg-background/95 backdrop-blur z-10">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={handleNavigateBack}
              className="text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
                <Heart className="w-6 h-6 text-primary-foreground" />
              </div>
              <span className="text-xl font-bold text-foreground">{t("sehatAi", lang)}</span>
            </div>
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
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">
            {t("findNearbyDoctor", lang)}
          </h1>
          <p className="text-muted-foreground">
            {t("findNearbyClinics", lang)} - {t("findNearbyClinics", lang)}
          </p>
        </div>

        <div className="max-w-2xl">
          <FindNearbyDoctor />
        </div>

        {/* Info Section */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl">
          <Card className="bg-card border-border">
            <CardContent className="pt-6">
              <div className="mb-3">
                <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center mb-4">
                  <span className="text-2xl">📍</span>
                </div>
              </div>
              <h3 className="font-semibold text-card-foreground mb-2">
                {lang === "hi" ? "आपके स्थान के पास" : lang === "mr" ? "आपल्या जवळ" : "Near You"}
              </h3>
              <p className="text-sm text-muted-foreground">
                {lang === "hi" 
                  ? "अपने वर्तमान स्थान के आसपास डॉक्टर और क्लीनिक खोजें"
                  : lang === "mr"
                  ? "तुमच्या वर्तमान स्थानाभोवतीचे डॉक्टर आणि क्लिनिक शोधा"
                  : "Find doctors and clinics around your current location"}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-card border-border">
            <CardContent className="pt-6">
              <div className="mb-3">
                <div className="w-12 h-12 rounded-xl bg-green-500/10 flex items-center justify-center mb-4">
                  <span className="text-2xl">⏱️</span>
                </div>
              </div>
              <h3 className="font-semibold text-card-foreground mb-2">
                {lang === "hi" ? "तय दूरी" : lang === "mr" ? "मार्ग अंतर" : "Distance Info"}
              </h3>
              <p className="text-sm text-muted-foreground">
                {lang === "hi"
                  ? "दूरी और यात्रा का समय देखें"
                  : lang === "mr"
                  ? "अंतर आणि प्रवास करण्याचा वेळ पहा"
                  : "See distance and travel time to each clinic"}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-card border-border">
            <CardContent className="pt-6">
              <div className="mb-3">
                <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center mb-4">
                  <span className="text-2xl">🗺️</span>
                </div>
              </div>
              <h3 className="font-semibold text-card-foreground mb-2">
                {lang === "hi" ? "नक्शे में खोलें" : lang === "mr" ? "नकाशावर उघडा" : "Open in Maps"}
              </h3>
              <p className="text-sm text-muted-foreground">
                {lang === "hi"
                  ? "Google Maps पर सीधे नेविगेट करें"
                  : lang === "mr"
                  ? "Google Maps वर थेट नेव्हिगेट करा"
                  : "Navigate directly in Google Maps"}
              </p>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}

export default function FindNearbyDoctorPage() {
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
      <FindNearbyDoctorContent />
    </Suspense>
  )
}
