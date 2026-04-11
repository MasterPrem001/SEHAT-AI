"use client"

import { Suspense, useEffect, useMemo, useState, type FormEvent } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Heart,
  ArrowLeft,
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
  LogOut,
  PenLine,
} from "lucide-react"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import { useRequireDoctor } from "@/hooks/use-require-doctor"

interface Symptom {
  name: string
  duration: string
  severity: string
}

interface MedicineRecommendation {
  name: string
  dosage: string
  duration: string
  type: string
}

interface NearbyDoctor {
  name: string
  specialty: string
  address: string
  phone: string
  distance: string
}

interface MedicalReportData {
  patientInfo: {
    name: string
    date: string
    time: string
    reportId: string
  }
  symptoms: Symptom[]
  diagnosis: {
    condition: string
    icdCode: string
    confidence: number
  }
  severity: {
    level: string
    score: number
    maxScore: number
    description: string
  }
  recommendations: {
    medicines: MedicineRecommendation[]
    homeRemedies: string[]
    warnings: string[]
  }
  nearbyDoctors: NearbyDoctor[]
  explainability: {
    reasoningChain: string[]
    fairnessScore: number
  }
  doctorSuggestion?: string
  doctorNotes?: string
}

interface ReportRow {
  id: string
  patient_id: string
  report_data: unknown
  status: "pending" | "completed"
  doctor_signature_name: string | null
  doctor_signature_mobile: string | null
  signed_at: string | null
  created_at: string
}

const mockReport: MedicalReportData = {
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
    description:
      "Your symptoms suggest a mild viral infection that typically resolves on its own within 7-10 days with proper rest and care.",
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

function formatDateTime(isoValue: string) {
  return new Date(isoValue).toLocaleString("en-IN", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

function DoctorReportContent() {
  const router = useRouter()
  const params = useParams<{ id: string }>()
  const reportIdParam = Array.isArray(params.id) ? params.id[0] : params.id
  const { isCheckingAuth, isAuthenticated, authConfigError, doctorProfile } = useRequireDoctor("/")

  const [isLoadingReport, setIsLoadingReport] = useState(true)
  const [reportRow, setReportRow] = useState<ReportRow | null>(null)
  const [patientName, setPatientName] = useState("Patient")
  const [sigName, setSigName] = useState("")
  const [sigMobile, setSigMobile] = useState("")
  const [doctorSuggestion, setDoctorSuggestion] = useState("")
  const [doctorNotes, setDoctorNotes] = useState("")
  const [isCertified, setIsCertified] = useState(false)
  const [isSigning, setIsSigning] = useState(false)
  const [successMessage, setSuccessMessage] = useState("")
  const [errorMessage, setErrorMessage] = useState("")

  useEffect(() => {
    setSigName(doctorProfile?.full_name ?? "")
    setSigMobile(doctorProfile?.doctor_mobile ?? "")
  }, [doctorProfile])

  useEffect(() => {
    if (!isAuthenticated || !reportIdParam) {
      return
    }

    const fetchReport = async () => {
      setIsLoadingReport(true)
      setErrorMessage("")

      if (reportIdParam.startsWith("mock-")) {
        const mockPatientNames: Record<string, string> = {
          "mock-001": "Anita Sharma",
          "mock-002": "Rahul Verma",
          "mock-003": "Meera Joshi",
        }

        setReportRow({
          id: reportIdParam,
          patient_id: `mock-patient-${reportIdParam.slice(-3)}`,
          report_data: {
            ...mockReport,
            doctorSuggestion: "Continue hydration and monitor temperature twice daily.",
            doctorNotes: "If symptoms worsen after 48 hours, book an in-person follow-up.",
          },
          status: reportIdParam === "mock-002" ? "completed" : "pending",
          doctor_signature_name: reportIdParam === "mock-002" ? "Dr. Demo" : null,
          doctor_signature_mobile: reportIdParam === "mock-002" ? "9999999999" : null,
          signed_at: reportIdParam === "mock-002" ? new Date().toISOString() : null,
          created_at: new Date().toISOString(),
        })
        setPatientName(mockPatientNames[reportIdParam] ?? "Patient")
        setIsLoadingReport(false)
        return
      }

      const supabase = getSupabaseBrowserClient()
      const { data, error } = await supabase
        .from("reports")
        .select("id, patient_id, report_data, status, doctor_signature_name, doctor_signature_mobile, signed_at, created_at")
        .eq("id", reportIdParam)
        .maybeSingle()

      if (error || !data) {
        setErrorMessage(error?.message ?? "Report not found.")
        setIsLoadingReport(false)
        return
      }

      setReportRow(data)

      const { data: patientData, error: patientError } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", data.patient_id)
        .maybeSingle()

      if (patientError) {
        setPatientName("Patient")
      } else {
        setPatientName(patientData?.full_name ?? "Patient")
      }

      setIsLoadingReport(false)
    }

    void fetchReport()
  }, [isAuthenticated, reportIdParam])

  useEffect(() => {
    if (!reportRow || !reportRow.report_data || typeof reportRow.report_data !== "object") {
      setDoctorSuggestion("")
      setDoctorNotes("")
      return
    }

    const parsed = reportRow.report_data as MedicalReportData
    setDoctorSuggestion(parsed.doctorSuggestion ?? "")
    setDoctorNotes(parsed.doctorNotes ?? "")
  }, [reportRow])

  const reportData = useMemo<MedicalReportData>(() => {
    if (!reportRow || !reportRow.report_data || typeof reportRow.report_data !== "object") {
      return {
        ...mockReport,
        patientInfo: {
          ...mockReport.patientInfo,
          name: patientName,
          reportId: reportIdParam?.toUpperCase() ?? mockReport.patientInfo.reportId,
        },
      }
    }

    const parsed = reportRow.report_data as MedicalReportData
    return {
      ...parsed,
      patientInfo: {
        ...parsed.patientInfo,
        name: patientName,
        reportId: reportIdParam?.toUpperCase() ?? parsed.patientInfo.reportId,
        date: parsed.patientInfo.date || new Date(reportRow.created_at).toLocaleDateString("en-IN"),
      },
    }
  }, [patientName, reportIdParam, reportRow])

  const canSign =
    sigName.trim().length > 0 &&
    sigMobile.trim().length > 0 &&
    doctorSuggestion.trim().length > 0 &&
    isCertified &&
    reportRow?.status !== "completed"

  const handleSignOut = async () => {
    const supabase = getSupabaseBrowserClient()
    const { error } = await supabase.auth.signOut()

    if (error) {
      setErrorMessage(error.message)
      return
    }

    router.push("/")
  }

  const handleSignAndSend = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!reportRow) {
      setErrorMessage("Unable to find this report.")
      return
    }

    setErrorMessage("")
    setSuccessMessage("")
    setIsSigning(true)

    const currentReportData =
      reportRow.report_data && typeof reportRow.report_data === "object"
        ? (reportRow.report_data as MedicalReportData)
        : mockReport

    const nextReportData: MedicalReportData = {
      ...currentReportData,
      doctorSuggestion,
      doctorNotes,
    }

    if (reportRow.id.startsWith("mock-")) {
      setReportRow({
        ...reportRow,
        report_data: nextReportData,
        doctor_signature_name: sigName,
        doctor_signature_mobile: sigMobile,
        status: "completed",
        signed_at: new Date().toISOString(),
      })
      setSuccessMessage("Report signed and sent to patient successfully.")
      setIsSigning(false)

      window.setTimeout(() => {
        router.push("/doctor/dashboard")
      }, 2000)
      return
    }

    const supabase = getSupabaseBrowserClient()
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession()

    if (sessionError || !sessionData.session?.user) {
      setErrorMessage(sessionError?.message ?? "Session expired. Please sign in again.")
      setIsSigning(false)
      return
    }

    const { data: updateData, error: updateError } = await supabase
      .from("reports")
      .update({
        doctor_id: sessionData.session.user.id,
        doctor_signature_name: sigName,
        doctor_signature_mobile: sigMobile,
        report_data: nextReportData,
        status: "completed",
        signed_at: new Date().toISOString(),
      })
      .eq("id", reportRow.id)

    if (updateError) {
      setErrorMessage(updateError.message)
      setIsSigning(false)
      return
    }

    void updateData

    setReportRow({
      ...reportRow,
      report_data: nextReportData,
      doctor_signature_name: sigName,
      doctor_signature_mobile: sigMobile,
      status: "completed",
      signed_at: new Date().toISOString(),
    })
    setSuccessMessage("Report signed and sent to patient successfully.")
    setIsSigning(false)

    window.setTimeout(() => {
      router.push("/doctor/dashboard")
    }, 2000)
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
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <Card className="w-full max-w-lg bg-card border-border">
          <CardContent className="pt-6 space-y-4">
            <h2 className="text-xl font-semibold text-card-foreground">Supabase setup required</h2>
            <p className="text-sm text-muted-foreground">{authConfigError}</p>
            <Button onClick={() => router.push("/")} className="w-full">
              Back to login
            </Button>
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
      <header className="border-b border-border sticky top-0 bg-background/95 backdrop-blur z-10 print:hidden">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
              <Heart className="w-6 h-6 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold text-foreground">Sehat AI</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground px-3 py-1.5 rounded-full bg-secondary">
              <Stethoscope className="w-4 h-4 text-primary" />
              <span>{doctorProfile?.full_name ?? "Doctor"}</span>
            </div>
            <Button variant="outline" className="border-border text-foreground" onClick={() => router.push("/doctor/dashboard")}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Button>
            <Button variant="ghost" size="icon" className="text-muted-foreground" onClick={handleSignOut}>
              <LogOut className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        {isLoadingReport ? (
          <div className="space-y-4">
            <div className="h-24 rounded-xl bg-secondary animate-pulse" />
            <div className="h-48 rounded-xl bg-secondary animate-pulse" />
            <div className="h-48 rounded-xl bg-secondary animate-pulse" />
          </div>
        ) : errorMessage && !reportRow ? (
          <Card className="bg-card border-border">
            <CardContent className="pt-6 space-y-4">
              <p className="text-sm text-red-300">{errorMessage}</p>
              <Button onClick={() => router.push("/doctor/dashboard")}>Back to Dashboard</Button>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="text-center mb-8 print:mb-4">
              <div className="flex items-center justify-center gap-3 mb-4">
                <div className="w-14 h-14 rounded-xl bg-primary flex items-center justify-center print:bg-primary/20">
                  <Heart className="w-8 h-8 text-primary-foreground print:text-primary" />
                </div>
              </div>
              <h1 className="text-3xl font-bold text-foreground mb-2">Medical Triage Report</h1>
              <p className="text-muted-foreground">Sehat AI-Powered Health Assessment</p>
            </div>

            <div className="bg-primary/10 border border-primary/30 rounded-xl p-4 mb-6">
              <p className="text-sm text-foreground">
                You are reviewing this report as Dr. {doctorProfile?.full_name ?? "Doctor"}. Sign below to finalise and send to patient.
              </p>
            </div>

            <Card className="bg-card border-border mb-6">
              <CardContent className="pt-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="flex items-center gap-3">
                    <User className="w-5 h-5 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Patient</p>
                      <p className="text-sm font-medium text-card-foreground">{reportData.patientInfo.name}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Calendar className="w-5 h-5 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Date</p>
                      <p className="text-sm font-medium text-card-foreground">{reportData.patientInfo.date}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Clock className="w-5 h-5 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Time</p>
                      <p className="text-sm font-medium text-card-foreground">{reportData.patientInfo.time}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <FileText className="w-5 h-5 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Report ID</p>
                      <p className="text-sm font-medium text-card-foreground">{reportData.patientInfo.reportId}</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className={`border-2 mb-6 ${getSeverityColor(reportData.severity.level)}`}>
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  {getSeverityIcon(reportData.severity.level)}
                  <span>Severity Assessment: {reportData.severity.level.toUpperCase()}</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4 mb-4">
                  <div className="flex-1 h-3 bg-background rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        reportData.severity.level === "mild"
                          ? "bg-green-400"
                          : reportData.severity.level === "moderate"
                            ? "bg-yellow-400"
                            : "bg-red-400"
                      }`}
                      style={{ width: `${(reportData.severity.score / reportData.severity.maxScore) * 100}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium">
                    {reportData.severity.score}/{reportData.severity.maxScore}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">{reportData.severity.description}</p>
              </CardContent>
            </Card>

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
                    <h3 className="text-xl font-semibold text-card-foreground mb-1">{reportData.diagnosis.condition}</h3>
                    <p className="text-sm text-muted-foreground">ICD-10 Code: {reportData.diagnosis.icdCode}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-primary">{reportData.diagnosis.confidence}%</p>
                    <p className="text-xs text-muted-foreground">Confidence</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-card border-border mb-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-card-foreground">
                  <Activity className="w-5 h-5 text-primary" />
                  Reported Symptoms
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3">
                  {reportData.symptoms.map((symptom, index) => (
                    <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-secondary">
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

            <Card className="bg-card border-border mb-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-card-foreground">
                  <Pill className="w-5 h-5 text-primary" />
                  Recommended Over-the-Counter Medicines
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4">
                  {reportData.recommendations.medicines.map((medicine, index) => (
                    <div key={index} className="p-4 rounded-xl bg-secondary border border-border">
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-semibold text-secondary-foreground">{medicine.name}</h4>
                        <span className="px-2 py-0.5 rounded text-xs bg-primary/20 text-primary font-medium">{medicine.type}</span>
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
                    {reportData.recommendations.homeRemedies.map((remedy, index) => (
                      <li key={index} className="flex items-start gap-2 text-sm">
                        <CheckCircle2 className="w-4 h-4 text-green-400 flex-shrink-0 mt-0.5" />
                        <span className="text-muted-foreground">{remedy}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-card border-border mb-6 border-yellow-400/30">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-yellow-400">
                  <AlertTriangle className="w-5 h-5" />
                  When to Seek Immediate Medical Help
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {reportData.recommendations.warnings.map((warning, index) => (
                    <li key={index} className="flex items-start gap-2 text-sm">
                      <AlertCircle className="w-4 h-4 text-yellow-400 flex-shrink-0 mt-0.5" />
                      <span className="text-muted-foreground">{warning}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card className="bg-card border-border mb-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-card-foreground">
                  <MapPin className="w-5 h-5 text-primary" />
                  Nearby Healthcare Providers
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4">
                  {reportData.nearbyDoctors.map((doctor, index) => (
                    <div key={index} className="p-4 rounded-xl bg-secondary border border-border">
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

            <Card className="bg-card border-border mb-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-card-foreground">
                  <Shield className="w-5 h-5 text-primary" />
                  AI Explainability Report
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">Transparency in how Sehat AI arrived at this assessment:</p>
                <div className="space-y-3 mb-6">
                  {reportData.explainability.reasoningChain.map((step, index) => (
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
                    <p className="text-2xl font-bold text-green-400">{reportData.explainability.fairnessScore}%</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="text-center p-6 rounded-xl bg-secondary border border-border">
              <p className="text-sm text-muted-foreground">
                <strong className="text-secondary-foreground">Important Disclaimer:</strong> This report is generated by Sehat AI for preliminary health guidance only. It is not a substitute for professional medical advice, diagnosis, or treatment. Always seek the advice of your physician or other qualified health provider with any questions you may have regarding a medical condition.
              </p>
            </div>

            <Card className="bg-card border-border mt-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-card-foreground">
                  <PenLine className="w-5 h-5 text-primary" />
                  Doctor&apos;s Signature & Authorisation
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSignAndSend} className="space-y-4">
                  <div className="space-y-2">
                    <label htmlFor="sigName" className="text-sm font-medium text-card-foreground">
                      Full Name (as registered)
                    </label>
                    <Input
                      id="sigName"
                      type="text"
                      value={sigName}
                      onChange={(event) => setSigName(event.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="sigMobile" className="text-sm font-medium text-card-foreground">
                      Mobile Number
                    </label>
                    <Input
                      id="sigMobile"
                      type="text"
                      value={sigMobile}
                      onChange={(event) => setSigMobile(event.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="doctorSuggestion" className="text-sm font-medium text-card-foreground">
                      Doctor Suggestion for Patient
                    </label>
                    <Textarea
                      id="doctorSuggestion"
                      placeholder="Add your clinical advice and follow-up suggestion for the patient"
                      value={doctorSuggestion}
                      onChange={(event) => setDoctorSuggestion(event.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="doctorNotes" className="text-sm font-medium text-card-foreground">
                      Doctor Notes
                    </label>
                    <Textarea
                      id="doctorNotes"
                      placeholder="Add additional doctor notes for patient records"
                      value={doctorNotes}
                      onChange={(event) => setDoctorNotes(event.target.value)}
                    />
                  </div>
                  <label className="flex items-start gap-3 text-sm text-muted-foreground">
                    <Checkbox checked={isCertified} onCheckedChange={(checked) => setIsCertified(checked === true)} />
                    <span>
                      I certify that I have reviewed this AI-generated triage report and it reflects my professional assessment.
                    </span>
                  </label>

                  {errorMessage && (
                    <p className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">{errorMessage}</p>
                  )}

                  {successMessage && (
                    <p className="rounded-md border border-green-500/40 bg-green-500/10 px-3 py-2 text-sm text-green-300">{successMessage}</p>
                  )}

                  <Button type="submit" className="bg-primary text-primary-foreground" disabled={!canSign || isSigning}>
                    {isSigning ? "Signing..." : "Sign & Send Report to Patient"}
                  </Button>

                  {reportRow?.status === "completed" && reportRow.signed_at && (
                    <p className="text-sm text-green-400">
                      This report has already been signed on {formatDateTime(reportRow.signed_at)}.
                    </p>
                  )}
                </form>
              </CardContent>
            </Card>

            <div className="flex justify-center gap-4 mt-8 print:hidden">
              <Button variant="outline" className="border-border text-foreground" onClick={() => router.push("/doctor/dashboard")}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Dashboard
              </Button>
              <Button className="bg-primary text-primary-foreground" onClick={() => window.print()}>
                <Printer className="w-4 h-4 mr-2" />
                Print
              </Button>
            </div>
          </>
        )}
      </main>
    </div>
  )
}

export default function DoctorReportPage() {
  return (
    <Suspense
      fallback={
        <div className="h-screen bg-background flex items-center justify-center">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center animate-pulse">
              <FileText className="w-4 h-4 text-primary" />
            </div>
            <span className="text-foreground">Loading Report...</span>
          </div>
        </div>
      }
    >
      <DoctorReportContent />
    </Suspense>
  )
}
