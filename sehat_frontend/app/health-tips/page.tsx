"use client"

import { Suspense, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { 
  Heart, 
  ArrowLeft, 
  Lightbulb,
  Apple,
  Dumbbell,
  Brain,
  Moon,
  Droplets,
  ShieldCheck,
  ChevronRight
} from "lucide-react"
import { LanguageSwitcher } from "@/components/language-switcher"
import { t, type Language } from "@/lib/translations"
import { useRequireAuth } from "@/hooks/use-require-auth"

type Category = "all" | "nutrition" | "exercise" | "mentalHealth" | "sleep" | "hydration" | "preventiveCare"

interface HealthTip {
  id: number
  category: Category
  title: {
    en: string
    hi: string
    mr: string
  }
  description: {
    en: string
    hi: string
    mr: string
  }
  icon: typeof Apple
  color: string
}

const healthTips: HealthTip[] = [
  {
    id: 1,
    category: "nutrition",
    title: {
      en: "Eat Colorful Vegetables",
      hi: "रंग-बिरंगी सब्जियां खाएं",
      mr: "रंगीबेरंगी भाज्या खा",
    },
    description: {
      en: "Include at least 5 different colored vegetables in your daily diet. Each color provides unique nutrients and antioxidants that support overall health.",
      hi: "अपने दैनिक आहार में कम से कम 5 अलग-अलग रंग की सब्जियां शामिल करें। प्रत्येक रंग अद्वितीय पोषक तत्व और एंटीऑक्सीडेंट प्रदान करता है।",
      mr: "तुमच्या दैनंदिन आहारात किमान 5 वेगवेगळ्या रंगाच्या भाज्या समाविष्ट करा. प्रत्येक रंग अनन्य पोषक आणि अँटीऑक्सिडंट प्रदान करतो.",
    },
    icon: Apple,
    color: "bg-green-500/10 text-green-500",
  },
  {
    id: 2,
    category: "exercise",
    title: {
      en: "30 Minutes Daily Walk",
      hi: "रोजाना 30 मिनट पैदल चलें",
      mr: "दररोज 30 मिनिटे चालणे",
    },
    description: {
      en: "A brisk 30-minute walk daily can reduce the risk of heart disease, improve mood, and help maintain a healthy weight. Start with 10 minutes and gradually increase.",
      hi: "रोजाना 30 मिनट की तेज चाल हृदय रोग का खतरा कम कर सकती है, मूड सुधार सकती है और स्वस्थ वजन बनाए रखने में मदद करती है।",
      mr: "दररोज 30 मिनिटे चालणे हृदयरोगाचा धोका कमी करू शकते, मूड सुधारू शकते आणि निरोगी वजन राखण्यास मदत करते.",
    },
    icon: Dumbbell,
    color: "bg-orange-500/10 text-orange-500",
  },
  {
    id: 3,
    category: "mentalHealth",
    title: {
      en: "Practice Deep Breathing",
      hi: "गहरी सांस लेने का अभ्यास करें",
      mr: "खोल श्वासोच्छवासाचा सराव करा",
    },
    description: {
      en: "Take 5 minutes daily to practice deep breathing. Inhale for 4 seconds, hold for 4 seconds, and exhale for 6 seconds. This reduces stress and anxiety.",
      hi: "गहरी सांस लेने के लिए प्रतिदिन 5 मिनट निकालें। 4 सेकंड सांस लें, 4 सेकंड रोकें, और 6 सेकंड में छोड़ें। यह तनाव और चिंता को कम करता है।",
      mr: "खोल श्वासोच्छवासासाठी दररोज 5 मिनिटे काढा. 4 सेकंद श्वास घ्या, 4 सेकंद धरून ठेवा आणि 6 सेकंदात सोडा. यामुळे ताण आणि चिंता कमी होते.",
    },
    icon: Brain,
    color: "bg-purple-500/10 text-purple-500",
  },
  {
    id: 4,
    category: "sleep",
    title: {
      en: "Maintain Sleep Schedule",
      hi: "नींद का समय निर्धारित करें",
      mr: "झोपेचे वेळापत्रक ठेवा",
    },
    description: {
      en: "Go to bed and wake up at the same time every day, even on weekends. This helps regulate your body's internal clock and improves sleep quality.",
      hi: "हर दिन एक ही समय पर सोएं और जागें, यहां तक कि सप्ताहांत पर भी। इससे आपके शरीर की आंतरिक घड़ी नियमित होती है और नींद की गुणवत्ता में सुधार होता है।",
      mr: "दररोज त्याच वेळी झोपा आणि उठा, आठवड्याच्या शेवटीही. यामुळे तुमच्या शरीराचे अंतर्गत घड्याळ नियमित होते आणि झोपेची गुणवत्ता सुधारते.",
    },
    icon: Moon,
    color: "bg-indigo-500/10 text-indigo-500",
  },
  {
    id: 5,
    category: "hydration",
    title: {
      en: "Drink 8 Glasses of Water",
      hi: "8 गिलास पानी पिएं",
      mr: "8 ग्लास पाणी प्या",
    },
    description: {
      en: "Stay hydrated by drinking at least 8 glasses (2 liters) of water daily. Proper hydration aids digestion, improves skin health, and boosts energy levels.",
      hi: "प्रतिदिन कम से कम 8 गिलास (2 लीटर) पानी पीकर हाइड्रेटेड रहें। उचित जलयोजन पाचन में सहायता करता है, त्वचा के स्वास्थ्य में सुधार करता है।",
      mr: "दररोज किमान 8 ग्लास (2 लीटर) पाणी पिऊन हायड्रेटेड रहा. योग्य हायड्रेशन पचनास मदत करते, त्वचेचे आरोग्य सुधारते.",
    },
    icon: Droplets,
    color: "bg-blue-500/10 text-blue-500",
  },
  {
    id: 6,
    category: "preventiveCare",
    title: {
      en: "Regular Health Check-ups",
      hi: "नियमित स्वास्थ्य जांच",
      mr: "नियमित आरोग्य तपासणी",
    },
    description: {
      en: "Schedule annual health check-ups to detect potential health issues early. Prevention is better than cure. Keep track of your vital signs and blood tests.",
      hi: "संभावित स्वास्थ्य समस्याओं का जल्दी पता लगाने के लिए वार्षिक स्वास्थ्य जांच करवाएं। इलाज से बेहतर रोकथाम है।",
      mr: "संभाव्य आरोग्य समस्या लवकर शोधण्यासाठी वार्षिक आरोग्य तपासणी करा. उपचारापेक्षा प्रतिबंध चांगला आहे.",
    },
    icon: ShieldCheck,
    color: "bg-teal-500/10 text-teal-500",
  },
  {
    id: 7,
    category: "nutrition",
    title: {
      en: "Limit Sugar Intake",
      hi: "चीनी का सेवन सीमित करें",
      mr: "साखरेचे सेवन मर्यादित करा",
    },
    description: {
      en: "Reduce consumption of added sugars to less than 25g per day. High sugar intake is linked to obesity, diabetes, and heart disease. Choose natural sweeteners.",
      hi: "अतिरिक्त चीनी का सेवन प्रतिदिन 25 ग्राम से कम करें। अधिक चीनी का सेवन मोटापा, मधुमेह और हृदय रोग से जुड़ा है।",
      mr: "अतिरिक्त साखरेचे सेवन दररोज 25 ग्रॅमपेक्षा कमी करा. जास्त साखर सेवन लठ्ठपणा, मधुमेह आणि हृदयरोगाशी संबंधित आहे.",
    },
    icon: Apple,
    color: "bg-green-500/10 text-green-500",
  },
  {
    id: 8,
    category: "exercise",
    title: {
      en: "Stretch Every Hour",
      hi: "हर घंटे स्ट्रेच करें",
      mr: "दर तासाला स्ट्रेच करा",
    },
    description: {
      en: "If you sit for long hours, take a 2-minute stretch break every hour. This prevents muscle stiffness, improves circulation, and reduces back pain.",
      hi: "यदि आप लंबे समय तक बैठते हैं, तो हर घंटे 2 मिनट का स्ट्रेच ब्रेक लें। इससे मांसपेशियों की जकड़न रुकती है और रक्त संचार बेहतर होता है।",
      mr: "जर तुम्ही बराच वेळ बसता, तर दर तासाला 2 मिनिटे स्ट्रेच करा. यामुळे स्नायू कडक होणे थांबते आणि रक्ताभिसरण सुधारते.",
    },
    icon: Dumbbell,
    color: "bg-orange-500/10 text-orange-500",
  },
  {
    id: 9,
    category: "mentalHealth",
    title: {
      en: "Digital Detox Before Bed",
      hi: "सोने से पहले डिजिटल डिटॉक्स",
      mr: "झोपण्यापूर्वी डिजिटल डिटॉक्स",
    },
    description: {
      en: "Avoid screens at least 1 hour before bedtime. Blue light from devices can disrupt your sleep cycle. Read a book or practice meditation instead.",
      hi: "सोने से कम से कम 1 घंटे पहले स्क्रीन से बचें। उपकरणों से निकलने वाली नीली रोशनी आपकी नींद के चक्र को बाधित कर सकती है।",
      mr: "झोपण्यापूर्वी किमान 1 तास स्क्रीन टाळा. उपकरणांमधून निघणारा निळा प्रकाश तुमच्या झोपेच्या चक्रात व्यत्यय आणू शकतो.",
    },
    icon: Brain,
    color: "bg-purple-500/10 text-purple-500",
  },
  {
    id: 10,
    category: "sleep",
    title: {
      en: "Create Sleep Environment",
      hi: "नींद का वातावरण बनाएं",
      mr: "झोपेचे वातावरण तयार करा",
    },
    description: {
      en: "Keep your bedroom cool (18-22°C), dark, and quiet. Use blackout curtains and consider white noise if needed. A comfortable mattress is essential.",
      hi: "अपने बेडरूम को ठंडा (18-22°C), अंधेरा और शांत रखें। ब्लैकआउट पर्दे का उपयोग करें और यदि आवश्यक हो तो व्हाइट नॉइज़ का विचार करें।",
      mr: "तुमची बेडरूम थंड (18-22°C), अंधार आणि शांत ठेवा. ब्लॅकआउट पडदे वापरा आणि आवश्यक असल्यास व्हाइट नॉइझचा विचार करा.",
    },
    icon: Moon,
    color: "bg-indigo-500/10 text-indigo-500",
  },
  {
    id: 11,
    category: "hydration",
    title: {
      en: "Start Day with Water",
      hi: "दिन की शुरुआत पानी से करें",
      mr: "दिवसाची सुरुवात पाण्याने करा",
    },
    description: {
      en: "Drink a glass of warm water first thing in the morning. This kickstarts your metabolism, aids digestion, and helps flush out toxins from your body.",
      hi: "सुबह सबसे पहले एक गिलास गर्म पानी पिएं। यह आपके चयापचय को शुरू करता है, पाचन में सहायता करता है और शरीर से विषाक्त पदार्थों को बाहर निकालने में मदद करता है।",
      mr: "सकाळी सर्वप्रथम एक ग्लास कोमट पाणी प्या. यामुळे तुमचा चयापचय सुरू होतो, पचनास मदत होते आणि शरीरातील विषारी पदार्थ बाहेर टाकण्यास मदत होते.",
    },
    icon: Droplets,
    color: "bg-blue-500/10 text-blue-500",
  },
  {
    id: 12,
    category: "preventiveCare",
    title: {
      en: "Wash Hands Frequently",
      hi: "बार-बार हाथ धोएं",
      mr: "वारंवार हात धुवा",
    },
    description: {
      en: "Wash hands with soap for at least 20 seconds before eating, after using restroom, and after touching public surfaces. This prevents many infectious diseases.",
      hi: "खाने से पहले, शौचालय का उपयोग करने के बाद, और सार्वजनिक सतहों को छूने के बाद कम से कम 20 सेकंड के लिए साबुन से हाथ धोएं।",
      mr: "जेवण्यापूर्वी, शौचालय वापरल्यानंतर आणि सार्वजनिक पृष्ठभागांना स्पर्श केल्यानंतर किमान 20 सेकंद साबणाने हात धुवा.",
    },
    icon: ShieldCheck,
    color: "bg-teal-500/10 text-teal-500",
  },
]

const categories = [
  { key: "all" as const, icon: Lightbulb, labelKey: "healthTips" as const },
  { key: "nutrition" as const, icon: Apple, labelKey: "nutrition" as const },
  { key: "exercise" as const, icon: Dumbbell, labelKey: "exercise" as const },
  { key: "mentalHealth" as const, icon: Brain, labelKey: "mentalHealth" as const },
  { key: "sleep" as const, icon: Moon, labelKey: "sleep" as const },
  { key: "hydration" as const, icon: Droplets, labelKey: "hydration" as const },
  { key: "preventiveCare" as const, icon: ShieldCheck, labelKey: "preventiveCare" as const },
]

function HealthTipsContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const lang = (searchParams.get("lang") || "en") as Language
  const { isCheckingAuth, isAuthenticated, authConfigError } = useRequireAuth("/")
  const [selectedCategory, setSelectedCategory] = useState<Category>("all")
  const [expandedTip, setExpandedTip] = useState<number | null>(null)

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

  const filteredTips = selectedCategory === "all" 
    ? healthTips 
    : healthTips.filter(tip => tip.category === selectedCategory)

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

      <main className="container mx-auto px-6 py-8">
        {/* Title */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <Lightbulb className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-2">
            {t("healthTipsTitle", lang)}
          </h1>
          <p className="text-muted-foreground">
            {t("healthTipsDescription", lang)}
          </p>
        </div>

        {/* Category Filter */}
        <div className="flex flex-wrap gap-2 justify-center mb-8">
          {categories.map((category) => (
            <Button
              key={category.key}
              variant={selectedCategory === category.key ? "default" : "outline"}
              onClick={() => setSelectedCategory(category.key)}
              className={`gap-2 ${
                selectedCategory === category.key 
                  ? "bg-primary text-primary-foreground" 
                  : "border-border text-foreground hover:bg-secondary"
              }`}
            >
              <category.icon className="w-4 h-4" />
              {t(category.labelKey, lang)}
            </Button>
          ))}
        </div>

        {/* Tips Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTips.map((tip) => (
            <Card 
              key={tip.id} 
              className={`bg-card border-border cursor-pointer transition-all hover:border-primary/50 ${
                expandedTip === tip.id ? "ring-2 ring-primary" : ""
              }`}
              onClick={() => setExpandedTip(expandedTip === tip.id ? null : tip.id)}
            >
              <CardHeader className="pb-2">
                <div className="flex items-start gap-3">
                  <div className={`w-10 h-10 rounded-xl ${tip.color} flex items-center justify-center flex-shrink-0`}>
                    <tip.icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <CardTitle className="text-base text-card-foreground leading-tight">
                      {tip.title[lang]}
                    </CardTitle>
                    <span className="text-xs text-muted-foreground capitalize">
                      {t(tip.category as keyof typeof import("@/lib/translations").translations, lang)}
                    </span>
                  </div>
                  <ChevronRight className={`w-5 h-5 text-muted-foreground transition-transform ${
                    expandedTip === tip.id ? "rotate-90" : ""
                  }`} />
                </div>
              </CardHeader>
              {expandedTip === tip.id && (
                <CardContent className="pt-0">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {tip.description[lang]}
                  </p>
                </CardContent>
              )}
            </Card>
          ))}
        </div>

        {/* Back Button */}
        <div className="mt-8 text-center">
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

export default function HealthTipsPage() {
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
      <HealthTipsContent />
    </Suspense>
  )
}
