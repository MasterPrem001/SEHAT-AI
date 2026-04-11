"use client"

import { useState, useRef, useEffect, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { 
  Heart, 
  Send, 
  Plus, 
  History, 
  FileText, 
  Menu, 
  X,
  Bot,
  User,
  Sparkles,
} from "lucide-react"
import { LanguageSwitcher } from "@/components/language-switcher"
import { useRequireAuth } from "@/hooks/use-require-auth"

interface Message {
  id: string
  role: "user" | "assistant"
  content: string
  timestamp: Date
}

interface ChatSession {
  id: string
  title: string
  date: string
  preview: string
}

type ChatLanguage = "en" | "hi" | "mr"

const mockHistory: ChatSession[] = [
  { id: "1", title: "Headache symptoms", date: "Today", preview: "I have been experiencing frequent headaches..." },
  { id: "2", title: "Cold and cough", date: "Yesterday", preview: "Running nose and mild cough for 2 days..." },
  { id: "3", title: "Back pain inquiry", date: "Mar 15", preview: "Lower back pain after sitting for long hours..." },
  { id: "4", title: "Fever consultation", date: "Mar 10", preview: "Mild fever with body aches..." },
]

const chatCopy: Record<ChatLanguage, {
  checkingSession: string
  medicalConsultation: string
  generateReport: string
  newChat: string
  recentConversations: string
  placeholder: string
  disclaimer: string
  loading: string
}> = {
  en: {
    checkingSession: "Checking session...",
    medicalConsultation: "Medical Consultation",
    generateReport: "Generate Report",
    newChat: "New Chat",
    recentConversations: "Recent Conversations",
    placeholder: "Describe your symptoms...",
    disclaimer: "Sehat AI provides preliminary guidance only. Consult a healthcare professional for medical advice.",
    loading: "Loading Sehat AI...",
  },
  hi: {
    checkingSession: "सत्र जांचा जा रहा है...",
    medicalConsultation: "चिकित्सा परामर्श",
    generateReport: "रिपोर्ट बनाएं",
    newChat: "नई चैट",
    recentConversations: "हाल की बातचीत",
    placeholder: "अपने लक्षण बताएं...",
    disclaimer: "सेहत AI केवल प्रारंभिक मार्गदर्शन देता है। चिकित्सा सलाह के लिए डॉक्टर से परामर्श करें।",
    loading: "सेहत AI लोड हो रहा है...",
  },
  mr: {
    checkingSession: "सेशन तपासले जात आहे...",
    medicalConsultation: "वैद्यकीय सल्लामसलत",
    generateReport: "अहवाल तयार करा",
    newChat: "नवीन चॅट",
    recentConversations: "अलीकडील संवाद",
    placeholder: "तुमची लक्षणे सांगा...",
    disclaimer: "सेहत AI केवळ प्राथमिक मार्गदर्शन देते. वैद्यकीय सल्ल्यासाठी डॉक्टरांचा सल्ला घ्या.",
    loading: "सेहत AI लोड होत आहे...",
  },
}

function normalizeLang(lang: string): ChatLanguage {
  if (lang === "hi" || lang === "mr") {
    return lang
  }

  return "en"
}

function getInitialMessages(lang: ChatLanguage): Message[] {
  const introByLang: Record<ChatLanguage, string> = {
    en: "Hello! I'm Sehat AI, your medical triage assistant. I'm here to help understand your symptoms and provide preliminary health guidance.\n\nPlease describe your symptoms in detail. Include information like:\n• What symptoms are you experiencing?\n• When did they start?\n• How severe are they on a scale of 1-10?\n• Any other relevant health conditions?\n\nRemember, I provide preliminary guidance only. Always consult a healthcare professional for proper diagnosis.",
    hi: "नमस्ते! मैं सेहत AI हूँ, आपका मेडिकल ट्रायेज असिस्टेंट। मैं आपके लक्षण समझने और प्रारंभिक स्वास्थ्य मार्गदर्शन देने में मदद कर सकता हूँ।\n\nकृपया अपने लक्षण विस्तार से बताएं:\n• आपको कौन-कौन से लक्षण हैं?\n• ये कब से शुरू हुए?\n• 1-10 के पैमाने पर कितने गंभीर हैं?\n• कोई अन्य संबंधित स्वास्थ्य समस्या?\n\nध्यान दें: यह प्रारंभिक मार्गदर्शन है। सही निदान के लिए डॉक्टर से परामर्श करें।",
    mr: "नमस्कार! मी सेहत AI आहे, तुमचा वैद्यकीय ट्रायेज सहाय्यक. तुमची लक्षणे समजून प्राथमिक आरोग्य मार्गदर्शन देण्यासाठी मी येथे आहे.\n\nकृपया तुमची लक्षणे सविस्तर सांगा:\n• तुम्हाला कोणती लक्षणे आहेत?\n• ती कधीपासून सुरू झाली?\n• 1-10 मध्ये ती किती तीव्र आहेत?\n• इतर संबंधित आरोग्य समस्या आहेत का?\n\nटीप: हे प्राथमिक मार्गदर्शन आहे. योग्य निदानासाठी डॉक्टरांचा सल्ला घ्या.",
  }

  return [
    {
      id: "welcome",
      role: "assistant",
      content: introByLang[lang],
      timestamp: new Date(),
    },
  ]
}

function ChatContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const activeLang = normalizeLang(searchParams.get("lang") || "en")
  const copy = chatCopy[activeLang]
  const { isCheckingAuth, isAuthenticated, authConfigError } = useRequireAuth("/")
  
  const [messages, setMessages] = useState<Message[]>(() => getInitialMessages(activeLang))
  const [input, setInput] = useState("")
  const [isTyping, setIsTyping] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [sessionId] = useState(() => `session-${Date.now()}`)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  useEffect(() => {
    setMessages((prevMessages) => {
      if (prevMessages.length === 1 && prevMessages[0]?.id === "welcome") {
        return getInitialMessages(activeLang)
      }

      return prevMessages
    })
  }, [activeLang])

  if (isCheckingAuth) {
    return (
      <div className="h-screen bg-background flex items-center justify-center">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center animate-pulse">
            <Sparkles className="w-4 h-4 text-primary" />
          </div>
          <span className="text-foreground">{copy.checkingSession}</span>
        </div>
      </div>
    )
  }

  if (authConfigError) {
    return (
      <div className="h-screen bg-background flex items-center justify-center px-6">
        <div className="max-w-lg rounded-xl border border-border bg-card p-6 space-y-3">
          <h2 className="text-xl font-semibold text-card-foreground">Supabase setup required</h2>
          <p className="text-sm text-muted-foreground">{authConfigError}</p>
          <Button onClick={() => router.push("/")} className="w-full">Back to login</Button>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return null
  }

  const sendMessage = async (userMessage: string, currentMessages: Message[]) => {
    setIsTyping(true)
    const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:8000"

    // Build conversation history (exclude the welcome message)
    const history = currentMessages
      .filter((m) => m.id !== "welcome")
      .map((m) => ({ role: m.role, content: m.content }))

    try {
      const res = await fetch(`${backendUrl}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMessage,
          session_id: sessionId,
          conversation_history: history,
          language: activeLang,
        }),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: res.statusText }))
        throw new Error(err.detail || "Backend error")
      }

      const data = await res.json()
      const reply: string = data.reply

      // Check if the LLM has finished collecting symptoms
      let triageData: Record<string, unknown> | null = null
      try {
        const jsonMatch = reply.match(/\{[\s\S]*"done"\s*:\s*true[\s\S]*\}/)
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0])
          if (parsed.done && Array.isArray(parsed.symptoms)) {
            triageData = parsed
          }
        }
      } catch {
        // not JSON — normal chat reply
      }

      if (triageData) {
        // Run triage and store result, then navigate to report
        try {
          const triageRes = await fetch(`${backendUrl}/triage`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              symptoms: triageData.symptoms,
              session_id: sessionId,
            }),
          })
          if (triageRes.ok) {
            const triageResult = await triageRes.json()
            localStorage.setItem("sehat_triage", JSON.stringify(triageResult))
          }
        } catch {
          // triage failed silently — report page will fall back to mock
        }

        const doneMessage: Message = {
          id: Date.now().toString(),
          role: "assistant",
          content: activeLang === "hi"
            ? "मैंने आपके लक्षण एकत्र कर लिए हैं। आपकी रिपोर्ट तैयार की जा रही है..."
            : activeLang === "mr"
              ? "मी तुमची लक्षणे गोळा केली आहेत. तुमचा अहवाल तयार होत आहे..."
              : "I've collected your symptoms. Generating your triage report...",
          timestamp: new Date(),
        }
        setMessages((prev) => [...prev, doneMessage])
        setIsTyping(false)
        setTimeout(() => router.push(`/report?lang=${activeLang}`), 1500)
        return
      }

      const assistantMessage: Message = {
        id: Date.now().toString(),
        role: "assistant",
        content: reply,
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, assistantMessage])
    } catch (err) {
      const errorText = err instanceof Error ? err.message : "Unknown error"
      const errorMessage: Message = {
        id: Date.now().toString(),
        role: "assistant",
        content: `⚠️ Could not reach the backend: ${errorText}. Make sure the backend is running on ${backendUrl}.`,
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsTyping(false)
    }
  }

  const handleSend = () => {
    if (!input.trim() || isTyping) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input,
      timestamp: new Date(),
    }

    const updatedMessages = [...messages, userMessage]
    setMessages(updatedMessages)
    setInput("")
    void sendMessage(input, updatedMessages)
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleGenerateReport = () => {
    router.push(`/report?lang=${activeLang}`)
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Desktop Sidebar */}
      <aside 
        className={`hidden md:flex flex-col bg-sidebar border-r border-sidebar-border transition-all duration-300 flex-shrink-0 h-screen sticky top-0 ${
          sidebarOpen ? "w-72" : "w-0"
        } overflow-hidden`}
      >
        <div className="p-4 border-b border-sidebar-border">
          <div className="flex items-center justify-between">
            <Link href={`/home?lang=${activeLang}`} className="flex items-center gap-3 cursor-pointer hover:opacity-80 transition-opacity">
              <div className="w-9 h-9 rounded-lg bg-sidebar-primary flex items-center justify-center">
                <Heart className="w-5 h-5 text-sidebar-primary-foreground" />
              </div>
              <span className="font-semibold text-sidebar-foreground">Sehat AI</span>
            </Link>
          </div>
        </div>

        <div className="p-3">
          <Button 
            className="w-full justify-start gap-3 bg-sidebar-accent text-sidebar-accent-foreground hover:bg-sidebar-accent/80"
            onClick={() => setMessages(getInitialMessages(activeLang))}
          >
            <Plus className="w-5 h-5" />
            {copy.newChat}
          </Button>
        </div>

        <div className="flex-1 min-h-0 overflow-hidden">
          <div className="px-3 py-2">
            <div className="flex items-center gap-2 text-xs text-sidebar-foreground/60 uppercase tracking-wider font-medium mb-2">
              <History className="w-4 h-4" />
              {copy.recentConversations}
            </div>
          </div>
          <ScrollArea className="h-full max-h-[calc(100vh-280px)]">
            <div className="px-3 space-y-1">
              {mockHistory.map((chat) => (
                <button
                  key={chat.id}
                  className="w-full p-3 rounded-lg text-left hover:bg-sidebar-accent transition-colors group"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-sidebar-foreground truncate">{chat.title}</p>
                      <p className="text-xs text-sidebar-foreground/60 truncate mt-1">{chat.preview}</p>
                    </div>
                    <span className="text-xs text-sidebar-foreground/40 flex-shrink-0 ml-2">{chat.date}</span>
                  </div>
                </button>
              ))}
            </div>
          </ScrollArea>
        </div>

        <div className="p-3 border-t border-sidebar-border space-y-1">
          <Button 
            variant="ghost" 
            className="w-full justify-start gap-3 text-sidebar-foreground hover:bg-sidebar-accent"
            onClick={handleGenerateReport}
          >
            <FileText className="w-5 h-5" />
            {copy.generateReport}
          </Button>
          <LanguageSwitcher variant="full" />
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-background/80" onClick={() => setMobileSidebarOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-72 bg-sidebar border-r border-sidebar-border">
            <div className="p-4 border-b border-sidebar-border flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-sidebar-primary flex items-center justify-center">
                  <Heart className="w-5 h-5 text-sidebar-primary-foreground" />
                </div>
                <span className="font-semibold text-sidebar-foreground">Sehat AI</span>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setMobileSidebarOpen(false)}>
                <X className="w-5 h-5 text-sidebar-foreground" />
              </Button>
            </div>
            <div className="p-3">
              <Button 
                className="w-full justify-start gap-3 bg-sidebar-accent text-sidebar-accent-foreground"
                onClick={() => {
                  setMessages(getInitialMessages(activeLang))
                  setMobileSidebarOpen(false)
                }}
              >
                <Plus className="w-5 h-5" />
                {copy.newChat}
              </Button>
            </div>
            <ScrollArea className="h-[calc(100vh-180px)]">
              <div className="px-3 space-y-1">
                {mockHistory.map((chat) => (
                  <button
                    key={chat.id}
                    className="w-full p-3 rounded-lg text-left hover:bg-sidebar-accent transition-colors"
                    onClick={() => setMobileSidebarOpen(false)}
                  >
                    <p className="text-sm font-medium text-sidebar-foreground truncate">{chat.title}</p>
                    <p className="text-xs text-sidebar-foreground/60 truncate mt-1">{chat.preview}</p>
                  </button>
                ))}
              </div>
            </ScrollArea>
          </aside>
        </div>
      )}

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Chat Header */}
        <header className="h-16 flex-shrink-0 border-b border-border flex items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <Button 
              variant="ghost" 
              size="icon" 
              className="md:hidden"
              onClick={() => setMobileSidebarOpen(true)}
            >
              <Menu className="w-5 h-5 text-foreground" />
            </Button>
            <Button 
              variant="ghost" 
              size="icon" 
              className="hidden md:flex"
              onClick={() => setSidebarOpen(!sidebarOpen)}
            >
              <Menu className="w-5 h-5 text-foreground" />
            </Button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-primary" />
              </div>
              <span className="font-medium text-foreground">{copy.medicalConsultation}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground px-3 py-1 rounded-full bg-secondary">
              {activeLang === "hi" ? "हिन्दी" : activeLang === "mr" ? "मराठी" : "English"}
            </span>
            <LanguageSwitcher />
            <Button 
              onClick={handleGenerateReport}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
              size="sm"
            >
              <FileText className="w-4 h-4 mr-2" />
              {copy.generateReport}
            </Button>
          </div>
        </header>

        {/* Messages Area */}
        <div className="flex-1 min-h-0 overflow-y-auto">
          <div className="max-w-3xl mx-auto px-4 py-6">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex gap-4 mb-6 ${
                  message.role === "user" ? "flex-row-reverse" : ""
                }`}
              >
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${
                  message.role === "assistant" 
                    ? "bg-primary/20" 
                    : "bg-accent/20"
                }`}>
                  {message.role === "assistant" ? (
                    <Bot className="w-5 h-5 text-primary" />
                  ) : (
                    <User className="w-5 h-5 text-accent" />
                  )}
                </div>
                <div className={`flex-1 ${message.role === "user" ? "text-right" : ""}`}>
                  <div className={`inline-block max-w-full rounded-2xl px-4 py-3 ${
                    message.role === "assistant"
                      ? "bg-card text-card-foreground"
                      : "bg-primary text-primary-foreground"
                  }`}>
                    <div className="text-sm whitespace-pre-wrap leading-relaxed prose prose-invert prose-sm max-w-none">
                      {message.content.split('\n').map((line, i) => {
                        if (line.startsWith('**') && line.endsWith('**')) {
                          return <p key={i} className="font-semibold mt-3 mb-1">{line.replace(/\*\*/g, '')}</p>
                        }
                        if (line.startsWith('•') || line.startsWith('-') || line.match(/^\d\./)) {
                          return <p key={i} className="ml-2 my-0.5">{line}</p>
                        }
                        return line ? <p key={i} className="my-1">{line}</p> : <br key={i} />
                      })}
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            ))}
            
            {isTyping && (
              <div className="flex gap-4 mb-6">
                <div className="w-9 h-9 rounded-lg bg-primary/20 flex items-center justify-center">
                  <Bot className="w-5 h-5 text-primary" />
                </div>
                <div className="bg-card rounded-2xl px-4 py-3">
                  <div className="flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input Area */}
        <div className="flex-shrink-0 border-t border-border p-4">
          <div className="max-w-3xl mx-auto">
            <div className="flex items-center gap-3 bg-card rounded-2xl border border-border p-2">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyPress}
                placeholder={copy.placeholder}
                className="flex-1 border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 text-foreground placeholder:text-muted-foreground"
              />
              <Button 
                onClick={handleSend}
                disabled={!input.trim() || isTyping}
                size="icon"
                className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl"
              >
                <Send className="w-5 h-5" />
              </Button>
            </div>
            <p className="text-xs text-center text-muted-foreground mt-3">
              {copy.disclaimer}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function ChatPage() {
  return (
    <Suspense fallback={
      <div className="h-screen bg-background flex items-center justify-center">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center animate-pulse">
            <Sparkles className="w-4 h-4 text-primary" />
          </div>
          <span className="text-foreground">{chatCopy.en.loading}</span>
        </div>
      </div>
    }>
      <ChatContent />
    </Suspense>
  )
}
