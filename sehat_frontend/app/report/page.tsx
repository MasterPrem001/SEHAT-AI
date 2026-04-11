"use client"

import { Suspense, useMemo } from "react"
import { useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { 
  Heart, 
  ArrowLeft, 
  Download, 
  Share2, 
  Printer,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  Pill,
  Stethoscope,
  Activity,
  FileText,
  Phone,
  MapPin,
  Clock,
  User,
  Calendar,
  Shield,
  BadgeCheck
} from "lucide-react"
import { useRequireAuth } from "@/hooks/use-require-auth"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"

// Mock report data - In real app, this would come from the chat analysis
const mockReport = {
  patientInfo: {
    name: "Patient",
    date: "--",
    time: "--",
    reportId: "SAI-REPORT",
  },
  symptoms: [
    { name: "Running nose", duration: "2 days", severity: "Mild" },
    { name: "Cough", duration: "3 days", severity: "Mild" },
    { name: "Mild fever", duration: "1 day", severity: "Mild" },
    { name: "Body ache", duration: "2 days", severity: "Moderate" },
  ],
  diagnosis: {
    condition: "Common Cold (Upper Respiratory Tract Infection)",
    icdCode: "J00",
    confidence: 85,
  },
  severity: {
    level: "Mild",
    score: 3,
    maxScore: 10,
    description: "Your symptoms suggest a mild viral infection that typically resolves on its own within 7-10 days with proper rest and care.",
  },
  recommendations: {
    medicines: [
      {
        name: "Paracetamol 500mg",
        dosage: "1 tablet every 6 hours as needed for fever",
        duration: "3-5 days",
        type: "OTC",
      },
      {
        name: "Cetirizine 10mg",
        dosage: "1 tablet at bedtime",
        duration: "5 days",
        type: "OTC",
      },
      {
        name: "Cough Syrup (Dextromethorphan)",
        dosage: "10ml three times a day",
        duration: "5 days",
        type: "OTC",
      },
    ],
    homeRemedies: [
      "Stay hydrated - drink plenty of warm fluids",
      "Get adequate rest and sleep",
      "Gargle with warm salt water for sore throat",
      "Use steam inhalation for nasal congestion",
      "Eat light, nutritious meals",
    ],
    warnings: [
      "If fever exceeds 102°F (39°C) or persists beyond 3 days",
      "If you experience difficulty breathing",
      "If symptoms worsen or new symptoms develop",
      "If you have underlying health conditions",
    ],
  },
  nearbyDoctors: [
    {
      name: "Dr. Sharma Medical Clinic",
      specialty: "General Physician",
      address: "123 Main Street, Near Bus Stand",
      phone: "+91 98765 43210",
      distance: "0.8 km",
    },
    {
      name: "City Health Center",
      specialty: "Multi-Specialty",
      address: "456 Hospital Road, City Center",
      phone: "+91 98765 43211",
      distance: "1.2 km",
    },
    {
      name: "Dr. Patel Family Clinic",
      specialty: "Family Medicine",
      address: "789 Park Avenue",
      phone: "+91 98765 43212",
      distance: "2.0 km",
    },
  ],
  explainability: {
    reasoningChain: [
      "Symptom Analysis: Running nose + Cough + Mild fever pattern detected",
      "Duration Assessment: Symptoms within typical viral infection timeline (1-3 days)",
      "Severity Calculation: No severe symptoms (high fever, breathing difficulty) identified",
      "Diagnosis Mapping: Symptom cluster matches Common Cold with 85% confidence",
      "Treatment Protocol: Mild severity allows OTC medication recommendation",
    ],
    fairnessScore: 92,
  },
}

function getSeverityColor(level: string) {
  switch (level.toLowerCase()) {
    case "mild":
      return "text-green-400 bg-green-400/10 border-green-400/30"
    case "moderate":
      return "text-yellow-400 bg-yellow-400/10 border-yellow-400/30"
    case "severe":
      return "text-red-400 bg-red-400/10 border-red-400/30"
    default:
      return "text-muted-foreground bg-muted border-border"
  }
}

function getSeverityIcon(level: string) {
  switch (level.toLowerCase()) {
    case "mild":
      return <CheckCircle2 className="w-5 h-5" />
    case "moderate":
      return <AlertCircle className="w-5 h-5" />
    case "severe":
      return <AlertTriangle className="w-5 h-5" />
    default:
      return <Activity className="w-5 h-5" />
  }
}

interface TriageResult {
  condition: string
  description: string
  severity: string
  requires_emergency: boolean
  medicines: string[]
  refer_to: string
  red_flags: string[]
  other_possibilities: string[]
}

function ReportContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const lang = searchParams.get("lang") || "en"
  const { isCheckingAuth, isAuthenticated, authConfigError } = useRequireAuth("/")
  const [triage, setTriage] = useState<TriageResult | null>(null)
  const [isLoadingDoctorVerification, setIsLoadingDoctorVerification] = useState(true)

  useEffect(() => {
    const raw = localStorage.getItem("sehat_triage")
    if (raw) {
      try {
        setTriage(JSON.parse(raw) as TriageResult)
      } catch {
        // ignore malformed data
      }
    }
  }, [])

  // Merge real triage data over the mock where available
  const report = useMemo(() => ({
    ...mockReport,
    diagnosis: triage
      ? { condition: triage.condition, icdCode: "—", confidence: null as number | null }
      : mockReport.diagnosis,
    severity: triage
      ? {
          level: triage.severity,
          score: triage.severity === "mild" ? 3 : triage.severity === "moderate" ? 6 : 9,
          maxScore: 10,
          description: triage.description,
        }
      : mockReport.severity,
    symptoms: triage
      ? triage.other_possibilities.length > 0
        ? [{ name: triage.condition, duration: "—", severity: triage.severity }, ...triage.other_possibilities.map((p) => ({ name: p, duration: "—", severity: "—" }))]
        : [{ name: triage.condition, duration: "—", severity: triage.severity }]
      : mockReport.symptoms,
    recommendations: triage
      ? {
          medicines: triage.medicines.map((m) => ({ name: m, dosage: "As directed", duration: "As needed", type: "Rx" })),
          homeRemedies: mockReport.recommendations.homeRemedies,
          warnings: triage.red_flags.length > 0 ? triage.red_flags : mockReport.recommendations.warnings,
        }
      : mockReport.recommendations,
    referTo: triage ? triage.refer_to : "General Physician",
    requiresEmergency: triage ? triage.requires_emergency : false,
  }), [triage])
  const [doctorVerification, setDoctorVerification] = useState<{
    status: "pending" | "completed"
    doctor_signature_name: string | null
    signed_at: string | null
    doctor_suggestion: string | null
    doctor_notes: string | null
  }>({
    status: "pending",
    doctor_signature_name: null,
    signed_at: null,
    doctor_suggestion: null,
    doctor_notes: null,
  })

  useEffect(() => {
    if (!isAuthenticated) {
      return
    }

    const fetchLatestReportVerification = async () => {
      setIsLoadingDoctorVerification(true)
      const supabase = getSupabaseBrowserClient()

      const { data: sessionData, error: sessionError } = await supabase.auth.getSession()

      if (sessionError || !sessionData.session?.user) {
        setIsLoadingDoctorVerification(false)
        return
      }

      const { data, error } = await supabase
        .from("reports")
        .select("status, doctor_signature_name, signed_at, report_data")
        .eq("patient_id", sessionData.session.user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle()

      if (!error && data) {
        const suggestion =
          data.report_data && typeof data.report_data === "object" && "doctorSuggestion" in data.report_data
            ? String((data.report_data as { doctorSuggestion?: string }).doctorSuggestion ?? "")
            : ""
        const notes =
          data.report_data && typeof data.report_data === "object" && "doctorNotes" in data.report_data
            ? String((data.report_data as { doctorNotes?: string }).doctorNotes ?? "")
            : ""

        setDoctorVerification({
          status: data.status,
          doctor_signature_name: data.doctor_signature_name,
          signed_at: data.signed_at,
          doctor_suggestion: suggestion || null,
          doctor_notes: notes || null,
        })
      }

      setIsLoadingDoctorVerification(false)
    }

    void fetchLatestReportVerification()
  }, [isAuthenticated])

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

  const handlePrint = () => {
    window.print()
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border sticky top-0 bg-background/95 backdrop-blur z-10 print:hidden">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => router.push(`/chat?lang=${lang}`)}
            >
              <ArrowLeft className="w-5 h-5 text-foreground" />
            </Button>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center">
                <Heart className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="font-semibold text-foreground">Sehat AI Report</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="border-border text-foreground">
              <Share2 className="w-4 h-4 mr-2" />
              Share
            </Button>
            <Button variant="outline" size="sm" className="border-border text-foreground">
              <Download className="w-4 h-4 mr-2" />
              Download
            </Button>
            <Button 
              size="sm" 
              className="bg-primary text-primary-foreground"
              onClick={handlePrint}
            >
              <Printer className="w-4 h-4 mr-2" />
              Print
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Report Header */}
        <div className="text-center mb-8 print:mb-4">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="w-14 h-14 rounded-xl bg-primary flex items-center justify-center print:bg-primary/20">
              <Heart className="w-8 h-8 text-primary-foreground print:text-primary" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-2">Medical Triage Report</h1>
          <p className="text-muted-foreground">Sehat AI-Powered Health Assessment</p>
        </div>

        {/* Patient Info Card */}
        <Card className="bg-card border-border mb-6">
          <CardContent className="pt-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="flex items-center gap-3">
                <User className="w-5 h-5 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Patient</p>
                  <p className="text-sm font-medium text-card-foreground">{report.patientInfo.name}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Calendar className="w-5 h-5 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Date</p>
                  <p className="text-sm font-medium text-card-foreground">{report.patientInfo.date}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Clock className="w-5 h-5 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Time</p>
                  <p className="text-sm font-medium text-card-foreground">{report.patientInfo.time}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <FileText className="w-5 h-5 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Report ID</p>
                  <p className="text-sm font-medium text-card-foreground">{report.patientInfo.reportId}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Severity Assessment */}
        <Card className={`border-2 mb-6 ${getSeverityColor(report.severity.level)}`}>
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              {getSeverityIcon(report.severity.level)}
              <span>Severity Assessment: {report.severity.level.toUpperCase()}</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4 mb-4">
              <div className="flex-1 h-3 bg-background rounded-full overflow-hidden">
                <div 
                  className={`h-full rounded-full ${
                    report.severity.level === "mild" ? "bg-green-400" :
                    report.severity.level === "moderate" ? "bg-yellow-400" : "bg-red-400"
                  }`}
                  style={{ width: `${(report.severity.score / report.severity.maxScore) * 100}%` }}
                />
              </div>
              <span className="text-sm font-medium">{report.severity.score}/{report.severity.maxScore}</span>
            </div>
            <p className="text-sm text-muted-foreground">{report.severity.description}</p>
          </CardContent>
        </Card>

        {/* Diagnosis */}
        <Card className="bg-card border-border mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-3 text-card-foreground">
              <Stethoscope className="w-5 h-5 text-primary" />
              Preliminary Diagnosis
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xl font-semibold text-card-foreground mb-1">
                  {report.diagnosis.condition}
                </h3>
                <p className="text-sm text-muted-foreground">ICD-10 Code: {report.diagnosis.icdCode}</p>
              </div>
              <div className="text-right">
                {report.diagnosis.confidence != null && (
                  <>
                    <p className="text-2xl font-bold text-primary">{report.diagnosis.confidence}%</p>
                    <p className="text-xs text-muted-foreground">Confidence</p>
                  </>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Symptoms */}
        <Card className="bg-card border-border mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-3 text-card-foreground">
              <Activity className="w-5 h-5 text-primary" />
              Reported Symptoms
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3">
              {report.symptoms.map((symptom, index) => (
                <div 
                  key={index}
                  className="flex items-center justify-between p-3 rounded-lg bg-secondary"
                >
                  <div>
                    <p className="font-medium text-secondary-foreground">{symptom.name}</p>
                    <p className="text-sm text-muted-foreground">Duration: {symptom.duration}</p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${getSeverityColor(symptom.severity)}`}>
                    {symptom.severity}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Medicine Recommendations */}
        <Card className="bg-card border-border mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-3 text-card-foreground">
              <Pill className="w-5 h-5 text-primary" />
              Recommended Over-the-Counter Medicines
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4">
              {report.recommendations.medicines.map((medicine, index) => (
                <div 
                  key={index}
                  className="p-4 rounded-xl bg-secondary border border-border"
                >
                  <div className="flex items-start justify-between mb-2">
                    <h4 className="font-semibold text-secondary-foreground">{medicine.name}</h4>
                    <span className="px-2 py-0.5 rounded text-xs bg-primary/20 text-primary font-medium">
                      {medicine.type}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="text-muted-foreground">Dosage: </span>
                      <span className="text-secondary-foreground">{medicine.dosage}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Duration: </span>
                      <span className="text-secondary-foreground">{medicine.duration}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6">
              <h4 className="font-semibold text-card-foreground mb-3">Home Remedies</h4>
              <ul className="space-y-2">
                {report.recommendations.homeRemedies.map((remedy, index) => (
                  <li key={index} className="flex items-start gap-2 text-sm">
                    <CheckCircle2 className="w-4 h-4 text-green-400 flex-shrink-0 mt-0.5" />
                    <span className="text-muted-foreground">{remedy}</span>
                  </li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>

        {/* When to Seek Help */}
        <Card className="bg-card border-border mb-6 border-yellow-400/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-3 text-yellow-400">
              <AlertTriangle className="w-5 h-5" />
              When to Seek Immediate Medical Help
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {report.recommendations.warnings.map((warning, index) => (
                <li key={index} className="flex items-start gap-2 text-sm">
                  <AlertCircle className="w-4 h-4 text-yellow-400 flex-shrink-0 mt-0.5" />
                  <span className="text-muted-foreground">{warning}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        {/* Nearby Doctors */}
        <Card className="bg-card border-border mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-3 text-card-foreground">
              <MapPin className="w-5 h-5 text-primary" />
              Nearby Healthcare Providers
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4">
              {report.nearbyDoctors.map((doctor, index) => (
                <div 
                  key={index}
                  className="p-4 rounded-xl bg-secondary border border-border"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h4 className="font-semibold text-secondary-foreground">{doctor.name}</h4>
                      <p className="text-sm text-muted-foreground">{doctor.specialty}</p>
                    </div>
                    <span className="text-sm text-primary font-medium">{doctor.distance}</span>
                  </div>
                  <div className="flex items-center gap-4 text-sm">
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <MapPin className="w-4 h-4" />
                      <span>{doctor.address}</span>
                    </div>
                  </div>
                  <div className="mt-3">
                    <a 
                      href={`tel:${doctor.phone}`}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary/10 text-primary text-sm font-medium hover:bg-primary/20 transition-colors"
                    >
                      <Phone className="w-4 h-4" />
                      {doctor.phone}
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Explainability Report */}
        <Card className="bg-card border-border mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-3 text-card-foreground">
              <Shield className="w-5 h-5 text-primary" />
              AI Explainability Report
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Transparency in how Sehat AI arrived at this assessment:
            </p>
            <div className="space-y-3 mb-6">
              {report.explainability.reasoningChain.map((step, index) => (
                <div key={index} className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 text-xs font-medium text-primary">
                    {index + 1}
                  </div>
                  <p className="text-sm text-muted-foreground">{step}</p>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between p-4 rounded-lg bg-secondary">
              <div>
                <p className="text-sm font-medium text-secondary-foreground">Fairness Confidence Score</p>
                <p className="text-xs text-muted-foreground">Bias detection and mitigation applied</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-green-400">{report.explainability.fairnessScore}%</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {isLoadingDoctorVerification ? (
          <Card className="bg-card border-border mb-6">
            <CardContent className="pt-6">
              <div className="h-16 rounded-lg bg-secondary animate-pulse" />
            </CardContent>
          </Card>
        ) : doctorVerification.status === "completed" && doctorVerification.doctor_signature_name ? (
          <Card className="border-green-400/30 bg-green-400/5 mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-green-400">
                <BadgeCheck className="w-5 h-5" />
                Verified by Doctor
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-card-foreground mb-1">
                Dr. {doctorVerification.doctor_signature_name}, signed on{" "}
                {doctorVerification.signed_at
                  ? new Date(doctorVerification.signed_at).toLocaleDateString("en-IN", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })
                  : "-"}
              </p>
              <p className="text-xs text-muted-foreground">
                This report has been reviewed and authorised by a registered medical professional.
              </p>
              {doctorVerification.doctor_suggestion && (
                <div className="mt-3 rounded-lg border border-green-400/20 bg-background/40 p-3">
                  <p className="text-xs text-green-400 font-medium mb-1">Doctor Suggestion</p>
                  <p className="text-sm text-card-foreground">{doctorVerification.doctor_suggestion}</p>
                </div>
              )}
              {doctorVerification.doctor_notes && (
                <div className="mt-3 rounded-lg border border-green-400/20 bg-background/40 p-3">
                  <p className="text-xs text-green-400 font-medium mb-1">Doctor Notes</p>
                  <p className="text-sm text-card-foreground">{doctorVerification.doctor_notes}</p>
                </div>
              )}
            </CardContent>
          </Card>
        ) : (
          <Card className="bg-card border-border mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-card-foreground">
                <Clock className="w-5 h-5 text-primary" />
                Awaiting Doctor Review
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                This AI-generated report is pending review by a registered doctor. You will be notified once signed.
              </p>
            </CardContent>
          </Card>
        )}

        {/* Disclaimer */}
        <div className="text-center p-6 rounded-xl bg-secondary border border-border">
          <p className="text-sm text-muted-foreground">
            <strong className="text-secondary-foreground">Important Disclaimer:</strong> This report is generated by Sehat AI for preliminary health guidance only. 
            It is not a substitute for professional medical advice, diagnosis, or treatment. 
            Always seek the advice of your physician or other qualified health provider with any questions you may have regarding a medical condition.
          </p>
        </div>

        {/* Actions */}
        <div className="flex justify-center gap-4 mt-8 print:hidden">
          <Button 
            variant="outline" 
            className="border-border text-foreground"
            onClick={() => router.push(`/chat?lang=${lang}`)}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Chat
          </Button>
          <Button className="bg-primary text-primary-foreground">
            <Download className="w-4 h-4 mr-2" />
            Download PDF
          </Button>
        </div>
      </main>
    </div>
  )
}

export default function ReportPage() {
  return (
    <Suspense fallback={
      <div className="h-screen bg-background flex items-center justify-center">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center animate-pulse">
            <FileText className="w-4 h-4 text-primary" />
          </div>
          <span className="text-foreground">Generating Report...</span>
        </div>
      </div>
    }>
      <ReportContent />
    </Suspense>
  )
}
