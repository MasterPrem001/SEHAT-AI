"use client"

import { useState } from "react"
import { useRouter, usePathname, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Settings, Check, Globe } from "lucide-react"

const languages = [
  { code: "en", label: "English", native: "English" },
  { code: "hi", label: "Hindi", native: "हिन्दी" },
  { code: "mr", label: "Marathi", native: "मराठी" },
]

interface LanguageSwitcherProps {
  variant?: "icon" | "full"
}

export function LanguageSwitcher({ variant = "icon" }: LanguageSwitcherProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const currentLang = searchParams.get("lang") || "en"
  const [open, setOpen] = useState(false)

  const handleLanguageChange = (langCode: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set("lang", langCode)
    router.push(`${pathname}?${params.toString()}`)
    setOpen(false)
  }

  const currentLanguage = languages.find(l => l.code === currentLang)

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        {variant === "full" ? (
          <Button variant="ghost" className="justify-start gap-3 text-sidebar-foreground hover:bg-sidebar-accent w-full">
            <Settings className="w-5 h-5" />
            <span>Settings</span>
            <span className="ml-auto text-xs text-muted-foreground">{currentLanguage?.native}</span>
          </Button>
        ) : (
          <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground">
            <Settings className="w-5 h-5" />
          </Button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56 bg-popover border-border">
        <div className="px-3 py-2 border-b border-border">
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            <Globe className="w-4 h-4" />
            Change Language
          </div>
          <p className="text-xs text-muted-foreground mt-1">Select your preferred language</p>
        </div>
        {languages.map((language) => (
          <DropdownMenuItem
            key={language.code}
            onClick={() => handleLanguageChange(language.code)}
            className="cursor-pointer flex items-center justify-between px-3 py-2.5 hover:bg-accent focus:bg-accent"
          >
            <div className="flex flex-col">
              <span className="text-sm text-foreground">{language.native}</span>
              <span className="text-xs text-muted-foreground">{language.label}</span>
            </div>
            {currentLang === language.code && (
              <Check className="w-4 h-4 text-primary" />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
