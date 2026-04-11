"use client"

import { Suspense, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Toaster } from "@/components/ui/toaster"
import { useToast } from "@/hooks/use-toast"
import {
  Heart,
  LogOut,
  Stethoscope,
  Users,
  Clock,
  CheckCircle2,
  FileText,
} from "lucide-react"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import { useRequireDoctor } from "@/hooks/use-require-doctor"
import { FindNearbyDoctor } from "@/components/find-nearby-doctor"

interface ReportRow {
  id: string
  status: "pending" | "completed"
  created_at: string
  patient_id: string
  doctor_signature_name: string | null
  signed_at: string | null
}

interface ProfileRow {
  id: string
  full_name: string | null
}

interface ReportWithPatientName extends ReportRow {
  patientName: string
}

interface DashboardStats {
  totalPatients: number
  pendingReports: number
  completedReports: number
}

const mockReports: ReportWithPatientName[] = [
  {
    id: "mock-001",
    status: "pending",
    created_at: new Date().toISOString(),
    patient_id: "mock-patient-001",
    doctor_signature_name: null,
    signed_at: null,
    patientName: "Anita Sharma",
  },
  {
    id: "mock-002",
    status: "completed",
    created_at: new Date(Date.now() - 86400000).toISOString(),
    patient_id: "mock-patient-002",
    doctor_signature_name: "Dr. Demo",
    signed_at: new Date(Date.now() - 3600000).toISOString(),
    patientName: "Rahul Verma",
  },
  {
    id: "mock-003",
    status: "pending",
    created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    patient_id: "mock-patient-003",
    doctor_signature_name: null,
    signed_at: null,
    patientName: "Meera Joshi",
  },
]

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

function DoctorDashboardContent() {
  const router = useRouter()
  const { toast } = useToast()
  const { isCheckingAuth, isAuthenticated, authConfigError, doctorProfile } = useRequireDoctor("/")

  const [stats, setStats] = useState<DashboardStats>({
    totalPatients: 0,
    pendingReports: 0,
    completedReports: 0,
  })
  const [reports, setReports] = useState<ReportWithPatientName[]>([])
  const [isLoadingStats, setIsLoadingStats] = useState(true)
  const [isLoadingReports, setIsLoadingReports] = useState(true)

  const applyMockData = () => {
    const mockPatients = new Set(mockReports.map((report) => report.patient_id))
    setReports(mockReports)
    setStats({
      totalPatients: mockPatients.size,
      pendingReports: mockReports.filter((report) => report.status === "pending").length,
      completedReports: mockReports.filter((report) => report.status === "completed").length,
    })
    setIsLoadingStats(false)
    setIsLoadingReports(false)
  }

  useEffect(() => {
    if (!isAuthenticated) {
      return
    }

    const fetchDashboardData = async () => {
      setIsLoadingStats(true)
      setIsLoadingReports(true)

      const supabase = getSupabaseBrowserClient()
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession()

      if (sessionError || !sessionData.session?.user) {
        toast({
          title: "Unable to verify session",
          description: sessionError?.message ?? "Please sign in again.",
          variant: "destructive",
        })
        applyMockData()
        return
      }

      const doctorId = sessionData.session.user.id

      const [{ data: totalPatientsRows, error: totalPatientsError }, { count: pendingCount, error: pendingError }, { count: completedCount, error: completedError }, { data: reportsData, error: reportsError }] = await Promise.all([
        supabase
          .from("reports")
          .select("patient_id")
          .or(`doctor_id.eq.${doctorId},doctor_id.is.null`),
        supabase
          .from("reports")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending"),
        supabase
          .from("reports")
          .select("id", { count: "exact", head: true })
          .eq("status", "completed"),
        supabase
          .from("reports")
          .select("id, status, created_at, patient_id, doctor_signature_name, signed_at")
          .order("created_at", { ascending: false }),
      ])

      if (totalPatientsError || pendingError || completedError || reportsError) {
        toast({
          title: "Loaded mock dashboard data",
          description:
            totalPatientsError?.message ||
            pendingError?.message ||
            completedError?.message ||
            reportsError?.message ||
            "Supabase tables not available yet.",
        })
        applyMockData()
        return
      }

      const uniquePatients = new Set((totalPatientsRows ?? []).map((row) => row.patient_id))

      setStats({
        totalPatients: uniquePatients.size,
        pendingReports: pendingCount ?? 0,
        completedReports: completedCount ?? 0,
      })

      const reportRows: ReportRow[] = reportsData ?? []
      if (reportRows.length === 0) {
        applyMockData()
        return
      }

      const patientIds = Array.from(new Set(reportRows.map((row) => row.patient_id)))

      let profileMap = new Map<string, string>()

      if (patientIds.length > 0) {
        const { data: profileData, error: profileError } = await supabase
          .from("profiles")
          .select("id, full_name")
          .in("id", patientIds)

        if (profileError) {
          toast({
            title: "Unable to load patient names",
            description: profileError.message,
            variant: "destructive",
          })
        } else {
          profileMap = new Map((profileData as ProfileRow[]).map((row) => [row.id, row.full_name ?? "Patient"]))
        }
      }

      setReports(
        reportRows.map((row) => ({
          ...row,
          patientName: profileMap.get(row.patient_id) ?? "Patient",
        })),
      )

      setIsLoadingStats(false)
      setIsLoadingReports(false)
    }

    void fetchDashboardData()
  }, [isAuthenticated, toast])

  const handleSignOut = async () => {
    const supabase = getSupabaseBrowserClient()
    const { error } = await supabase.auth.signOut()

    if (error) {
      toast({
        title: "Sign out failed",
        description: error.message,
        variant: "destructive",
      })
      return
    }

    router.push("/")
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
      <header className="border-b border-border sticky top-0 bg-background/95 backdrop-blur z-10">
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
            <Button variant="ghost" size="icon" className="text-muted-foreground" onClick={handleSignOut}>
              <LogOut className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8">
        <div className="mb-6">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Doctor Dashboard</h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Card className="bg-card border-border">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Total Patients</p>
                  {isLoadingStats ? (
                    <div className="h-8 w-16 rounded bg-secondary animate-pulse" />
                  ) : (
                    <p className="text-3xl font-bold text-card-foreground">{stats.totalPatients}</p>
                  )}
                </div>
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Users className="w-6 h-6 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card border-border">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Reports Pending</p>
                  {isLoadingStats ? (
                    <div className="h-8 w-16 rounded bg-secondary animate-pulse" />
                  ) : (
                    <p className="text-3xl font-bold text-card-foreground">{stats.pendingReports}</p>
                  )}
                </div>
                <div className="w-12 h-12 rounded-xl bg-yellow-400/10 flex items-center justify-center">
                  <Clock className="w-6 h-6 text-yellow-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card border-border">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Reports Completed</p>
                  {isLoadingStats ? (
                    <div className="h-8 w-16 rounded bg-secondary animate-pulse" />
                  ) : (
                    <p className="text-3xl font-bold text-card-foreground">{stats.completedReports}</p>
                  )}
                </div>
                <div className="w-12 h-12 rounded-xl bg-green-400/10 flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6 text-green-400" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="mb-8">
          <FindNearbyDoctor />
        </div>

        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-card-foreground">Patient Reports</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingReports ? (
              <div className="space-y-3">
                <div className="h-10 w-full rounded bg-secondary animate-pulse" />
                <div className="h-10 w-full rounded bg-secondary animate-pulse" />
                <div className="h-10 w-full rounded bg-secondary animate-pulse" />
              </div>
            ) : reports.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center py-12">
                <div className="w-14 h-14 rounded-xl bg-secondary flex items-center justify-center mb-3">
                  <FileText className="w-7 h-7 text-muted-foreground" />
                </div>
                <p className="text-card-foreground font-medium">No reports yet.</p>
                <p className="text-sm text-muted-foreground">Reports will appear here once patients complete consultations.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px]">
                  <thead>
                    <tr className="border-b border-border text-left">
                      <th className="py-3 pr-4 text-sm font-medium text-muted-foreground">Patient Name</th>
                      <th className="py-3 pr-4 text-sm font-medium text-muted-foreground">Report ID</th>
                      <th className="py-3 pr-4 text-sm font-medium text-muted-foreground">Date</th>
                      <th className="py-3 pr-4 text-sm font-medium text-muted-foreground">Status</th>
                      <th className="py-3 text-sm font-medium text-muted-foreground">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reports.map((row) => (
                      <tr key={row.id} className="border-b border-border/60">
                        <td className="py-3 pr-4 text-sm text-card-foreground">{row.patientName}</td>
                        <td className="py-3 pr-4 text-sm text-muted-foreground">{row.id.slice(0, 8).toUpperCase()}</td>
                        <td className="py-3 pr-4 text-sm text-muted-foreground">{formatDate(row.created_at)}</td>
                        <td className="py-3 pr-4 text-sm">
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                              row.status === "pending"
                                ? "bg-yellow-400/20 text-yellow-400"
                                : "bg-green-400/20 text-green-400"
                            }`}
                          >
                            {row.status}
                          </span>
                        </td>
                        <td className="py-3">
                          {row.status === "pending" ? (
                            <Button size="sm" onClick={() => router.push(`/doctor/report/${row.id}`)}>
                              Review & Sign
                            </Button>
                          ) : (
                            <Button variant="ghost" size="sm" onClick={() => router.push(`/doctor/report/${row.id}`)}>
                              View
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      <Toaster />
    </div>
  )
}

export default function DoctorDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center animate-pulse">
              <Heart className="w-6 h-6 text-primary-foreground" />
            </div>
            <span className="text-foreground">Loading dashboard...</span>
          </div>
        </div>
      }
    >
      <DoctorDashboardContent />
    </Suspense>
  )
}
