"use client"

import { Suspense, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { 
  Heart, 
  ArrowLeft, 
  Calculator,
  Scale,
  Ruler,
  User,
  Calendar
} from "lucide-react"
import { LanguageSwitcher } from "@/components/language-switcher"
import { t, type Language } from "@/lib/translations"
import { useRequireAuth } from "@/hooks/use-require-auth"

const bmiCategories = [
  { min: 0, max: 18.5, key: "underweight" as const, color: "bg-blue-500" },
  { min: 18.5, max: 24.9, key: "normal" as const, color: "bg-green-500" },
  { min: 25, max: 29.9, key: "overweight" as const, color: "bg-yellow-500" },
  { min: 30, max: 100, key: "obese" as const, color: "bg-red-500" },
]

function BMIContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const lang = (searchParams.get("lang") || "en") as Language
  const { isCheckingAuth, isAuthenticated, authConfigError } = useRequireAuth("/")

  const [weight, setWeight] = useState("")
  const [height, setHeight] = useState("")
  const [age, setAge] = useState("")
  const [gender, setGender] = useState<"male" | "female" | "other" | "">("")
  const [bmi, setBmi] = useState<number | null>(null)
  const [isCalculating, setIsCalculating] = useState(false)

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

  const getLanguageDisplay = () => {
    if (lang === "hi") return "हिन्दी"
    if (lang === "mr") return "मराठी"
    return "English"
  }

  const calculateBMI = () => {
    const weightNum = parseFloat(weight)
    const heightCm = parseFloat(height)
    
    if (weightNum > 0 && heightCm > 0) {
      setIsCalculating(true)
      setTimeout(() => {
        const heightM = heightCm / 100
        const bmiValue = weightNum / (heightM * heightM)
        setBmi(Math.round(bmiValue * 10) / 10)
        setIsCalculating(false)
      }, 800)
    }
  }

  const getBMICategory = (bmiValue: number) => {
    for (const category of bmiCategories) {
      if (bmiValue >= category.min && bmiValue < category.max) {
        return category
      }
    }
    return bmiCategories[3]
  }

  const getBMIAdvice = (bmiValue: number) => {
    const category = getBMICategory(bmiValue)
    const advice = {
      underweight: {
        en: "You may need to gain some weight. Consider consulting a healthcare professional for personalized advice on healthy weight gain.",
        hi: "आपको कुछ वजन बढ़ाने की आवश्यकता हो सकती है। स्वस्थ वजन बढ़ाने के बारे में व्यक्तिगत सलाह के लिए किसी स्वास्थ्य पेशेवर से परामर्श करें।",
        mr: "तुम्हाला थोडे वजन वाढवण्याची गरज असू शकते. निरोगी वजन वाढवण्याबद्दल वैयक्तिक सल्ल्यासाठी आरोग्य व्यावसायिकांचा सल्ला घ्या.",
      },
      normal: {
        en: "Great job! Your BMI is in the healthy range. Maintain your current lifestyle with balanced diet and regular exercise.",
        hi: "बहुत बढ़िया! आपका BMI स्वस्थ सीमा में है। संतुलित आहार और नियमित व्यायाम के साथ अपनी वर्तमान जीवनशैली बनाए रखें।",
        mr: "छान! तुमचा BMI निरोगी श्रेणीत आहे. संतुलित आहार आणि नियमित व्यायामासह तुमची सध्याची जीवनशैली कायम ठेवा.",
      },
      overweight: {
        en: "You may benefit from losing some weight. Consider a balanced diet and increasing physical activity. Consult a healthcare professional for guidance.",
        hi: "कुछ वजन कम करने से आपको फायदा हो सकता है। संतुलित आहार और शारीरिक गतिविधि बढ़ाने पर विचार करें। मार्गदर्शन के लिए स्वास्थ्य पेशेवर से परामर्श करें।",
        mr: "थोडे वजन कमी केल्याने तुम्हाला फायदा होऊ शकतो. संतुलित आहार आणि शारीरिक हालचाली वाढवण्याचा विचार करा. मार्गदर्शनासाठी आरोग्य व्यावसायिकांचा सल्ला घ्या.",
      },
      obese: {
        en: "Your BMI indicates obesity. Please consult a healthcare professional for a comprehensive health assessment and personalized weight management plan.",
        hi: "आपका BMI मोटापा इंगित करता है। कृपया व्यापक स्वास्थ्य मूल्यांकन और व्यक्तिगत वजन प्रबंधन योजना के लिए स्वास्थ्य पेशेवर से परामर्श करें।",
        mr: "तुमचा BMI लठ्ठपणा दर्शवतो. कृपया सर्वसमावेशक आरोग्य मूल्यांकन आणि वैयक्तिक वजन व्यवस्थापन योजनेसाठी आरोग्य व्यावसायिकांचा सल्ला घ्या.",
      },
    }
    return advice[category.key][lang]
  }

  const resetCalculator = () => {
    setWeight("")
    setHeight("")
    setAge("")
    setGender("")
    setBmi(null)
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
              onClick={() => router.push(`/home?lang=${lang}`)}
              className="text-muted-foreground"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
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
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8 max-w-2xl">
        {/* Title */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <Calculator className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-2">
            {t("bmiTitle", lang)}
          </h1>
          <p className="text-muted-foreground">
            {t("bmiDescription", lang)}
          </p>
        </div>

        {/* Calculator Card */}
        <Card className="bg-card border-border mb-6">
          <CardContent className="pt-6">
            <div className="grid gap-6">
              {/* Weight Input */}
              <div className="space-y-2">
                <Label htmlFor="weight" className="flex items-center gap-2 text-foreground">
                  <Scale className="w-4 h-4 text-primary" />
                  {t("weight", lang)}
                </Label>
                <Input
                  id="weight"
                  type="number"
                  placeholder="70"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  className="bg-input border-border text-foreground"
                />
              </div>

              {/* Height Input */}
              <div className="space-y-2">
                <Label htmlFor="height" className="flex items-center gap-2 text-foreground">
                  <Ruler className="w-4 h-4 text-primary" />
                  {t("height", lang)}
                </Label>
                <Input
                  id="height"
                  type="number"
                  placeholder="170"
                  value={height}
                  onChange={(e) => setHeight(e.target.value)}
                  className="bg-input border-border text-foreground"
                />
              </div>

              {/* Age Input */}
              <div className="space-y-2">
                <Label htmlFor="age" className="flex items-center gap-2 text-foreground">
                  <Calendar className="w-4 h-4 text-primary" />
                  {t("age", lang)}
                </Label>
                <Input
                  id="age"
                  type="number"
                  placeholder="25"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="bg-input border-border text-foreground"
                />
              </div>

              {/* Gender Selection */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2 text-foreground">
                  <User className="w-4 h-4 text-primary" />
                  {t("gender", lang)}
                </Label>
                <div className="grid grid-cols-3 gap-3">
                  {(["male", "female", "other"] as const).map((g) => (
                    <Button
                      key={g}
                      type="button"
                      variant={gender === g ? "default" : "outline"}
                      onClick={() => setGender(g)}
                      className={gender === g ? "bg-primary text-primary-foreground" : "border-border text-foreground hover:bg-secondary"}
                    >
                      {t(g, lang)}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Calculate Button */}
              <Button
                onClick={calculateBMI}
                disabled={!weight || !height || !age || !gender || isCalculating}
                className="w-full bg-primary text-primary-foreground hover:bg-primary/90 h-12 text-lg"
              >
                {isCalculating ? (
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                    {t("loading", lang)}
                  </div>
                ) : (
                  t("calculate", lang)
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Result Card */}
        {bmi !== null && (
          <Card className="bg-card border-border mb-6 overflow-hidden">
            <CardHeader className="bg-secondary/50">
              <CardTitle className="text-center text-foreground">
                {t("yourBmi", lang)}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="text-center mb-6">
                <div className="text-6xl font-bold text-primary mb-2">{bmi}</div>
                <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full ${getBMICategory(bmi).color} text-white font-medium`}>
                  {t(getBMICategory(bmi).key, lang)}
                </div>
              </div>

              {/* BMI Scale Visual */}
              <div className="mb-6">
                <div className="flex h-3 rounded-full overflow-hidden mb-2">
                  <div className="bg-blue-500 flex-1" />
                  <div className="bg-green-500 flex-1" />
                  <div className="bg-yellow-500 flex-1" />
                  <div className="bg-red-500 flex-1" />
                </div>
                <div className="relative h-6">
                  <div 
                    className="absolute w-4 h-4 bg-foreground rounded-full transform -translate-x-1/2 -translate-y-1"
                    style={{ 
                      left: `${Math.min(Math.max((bmi - 15) / 25 * 100, 0), 100)}%` 
                    }}
                  />
                </div>
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>15</span>
                  <span>18.5</span>
                  <span>25</span>
                  <span>30</span>
                  <span>40</span>
                </div>
              </div>

              {/* Advice */}
              <div className="p-4 rounded-xl bg-secondary/50 text-sm text-muted-foreground">
                {getBMIAdvice(bmi)}
              </div>

              {/* Reset Button */}
              <Button
                onClick={resetCalculator}
                variant="outline"
                className="w-full mt-4 border-border text-foreground hover:bg-secondary"
              >
                {lang === "hi" ? "फिर से कैलकुलेट करें" : lang === "mr" ? "पुन्हा कॅल्क्युलेट करा" : "Calculate Again"}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* BMI Categories Reference */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-foreground">{t("bmiCategories", lang)}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {bmiCategories.map((category) => (
                <div key={category.key} className="flex items-center gap-3">
                  <div className={`w-4 h-4 rounded-full ${category.color}`} />
                  <span className="text-foreground font-medium">{t(category.key, lang)}</span>
                  <span className="text-muted-foreground text-sm ml-auto">
                    {category.min} - {category.max === 100 ? "40+" : category.max}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Back Button */}
        <div className="mt-6 text-center">
          <Button 
            variant="ghost" 
            onClick={() => router.push(`/home?lang=${lang}`)}
            className="text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            {t("backToDashboard", lang)}
          </Button>
        </div>
      </main>
    </div>
  )
}

export default function BMIPage() {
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
      <BMIContent />
    </Suspense>
  )
}
