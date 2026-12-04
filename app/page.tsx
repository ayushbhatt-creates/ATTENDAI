import Link from "next/link"
import {
  ScanFace,
  ArrowRight,
  ShieldCheck,
  Zap,
  ChartColumnBig,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldDescription,
} from "@/components/ui/field"

const features = [
  {
    icon: ScanFace,
    title: "Face recognition attendance",
    desc: "Mark a full class present in seconds with on-device facial recognition.",
  },
  {
    icon: Zap,
    title: "Real-time processing",
    desc: "Instant recognition with confidence scoring and manual fallback.",
  },
  {
    icon: ChartColumnBig,
    title: "Deep analytics",
    desc: "Track attendance trends across students, subjects and departments.",
  },
]

export default function LandingPage() {
  return (
    <main className="grid min-h-svh lg:grid-cols-2">
      {/* Brand panel */}
      <section className="relative hidden flex-col justify-between overflow-hidden bg-sidebar p-10 text-sidebar-foreground lg:flex">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <ScanFace className="size-5" />
          </div>
          <div className="grid">
            <span className="font-semibold text-sidebar-foreground">
              AttendAI
            </span>
            <span className="text-xs text-sidebar-foreground/60">
              Smart Attendance System
            </span>
          </div>
        </div>

        <div className="max-w-md space-y-8">
          <div className="space-y-3">
            <h1 className="text-3xl font-semibold leading-tight text-balance text-sidebar-foreground">
              Attendance that takes care of itself.
            </h1>
            <p className="text-sm leading-relaxed text-sidebar-foreground/70 text-pretty">
              An AI-powered attendance platform for colleges — register student
              faces once, then mark accurate attendance automatically for every
              session.
            </p>
          </div>

          <ul className="space-y-5">
            {features.map((f) => (
              <li key={f.title} className="flex gap-3.5">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-sidebar-accent text-sidebar-primary-foreground">
                  <f.icon className="size-[18px]" />
                </span>
                <div className="space-y-0.5">
                  <p className="text-sm font-medium text-sidebar-foreground">
                    {f.title}
                  </p>
                  <p className="text-sm leading-relaxed text-sidebar-foreground/60">
                    {f.desc}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center gap-2 text-xs text-sidebar-foreground/60">
          <ShieldCheck className="size-4" />
          Biometric data is encrypted and never leaves your institution.
        </div>
      </section>

      {/* Login panel */}
      <section className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-sm space-y-8">
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <ScanFace className="size-5" />
            </div>
            <span className="font-semibold">AttendAI</span>
          </div>

          <div className="space-y-1.5">
            <h2 className="text-2xl font-semibold tracking-tight">
              Welcome back
            </h2>
            <p className="text-sm text-muted-foreground">
              Sign in to your faculty account to continue.
            </p>
          </div>

          <form className="space-y-6">
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="email">Email</FieldLabel>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="anita.rao@college.edu"
                  defaultValue="anita.rao@college.edu"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="password">Password</FieldLabel>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  defaultValue="password"
                />
                <FieldDescription>
                  Demo build — any credentials will sign you in.
                </FieldDescription>
              </Field>
            </FieldGroup>

                       <Button 
              className="w-full" 
              nativeButton={false} 
              render={<Link href="/dashboard" />} 
            > 
              Sign in 
              <ArrowRight data-icon="inline-end" /> 
            </Button>

          </form>

          <p className="text-center text-xs text-muted-foreground">
            Need an account?{" "}
            <Link
              href="/dashboard"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Contact your administrator
            </Link>
          </p>
        </div>
      </section>
    </main>
  )
}
