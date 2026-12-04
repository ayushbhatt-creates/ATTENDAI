
"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  ScanFace,
  Users,
  GraduationCap,
  BookOpen,
  ClipboardList,
  ChartColumnBig,
  FileText,
  Settings,
  ShieldCheck,
  History,
} from "lucide-react"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

const nav = [
  {
    label: "Overview",
    items: [
      { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { title: "Mark Attendance", href: "/mark-attendance", icon: ScanFace },
    ],
  },
  {
    label: "Manage",
    items: [
      { title: "Students", href: "/students", icon: Users },
      { title: "Classes", href: "/classes", icon: GraduationCap },
      { title: "Subjects", href: "/subjects", icon: BookOpen },
      { title: "Records", href: "/records", icon: ClipboardList },
      {
        title: "Attendance History",
        href: "/attendance-history",
        icon: History,
      },
    ],
  },
  {
    label: "Insights",
    items: [
      { title: "Analytics", href: "/analytics", icon: ChartColumnBig },
      { title: "Reports", href: "/reports", icon: FileText },
      { title: "Settings", href: "/settings", icon: Settings },
    ],
  },
]

export function AppSidebar() {
  const pathname = usePathname()

  return (
    <Sidebar variant="inset" collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center gap-2.5 px-1.5 py-1.5">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <ScanFace className="size-5" />
          </div>
          <div className="grid group-data-[collapsible=icon]:hidden">
            <span className="text-sm font-semibold text-sidebar-foreground">
              AttendAI
            </span>
            <span className="text-xs text-sidebar-foreground/60">
              Smart Attendance
            </span>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="gap-0 px-1">
        {nav.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const active =
                    pathname === item.href ||
                    pathname.startsWith(item.href + "/")
                  const Icon = item.icon

                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        isActive={active}
                        tooltip={item.title}
                        render={
                          <Link href={item.href}>
                            <Icon />
                            <span>{item.title}</span>
                          </Link>
                        }
                      />
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter>
        <div className="flex items-center gap-2 rounded-lg bg-sidebar-accent/50 px-2.5 py-2 group-data-[collapsible=icon]:hidden">
          <ShieldCheck className="size-4 shrink-0 text-sidebar-primary-foreground" />
          <p className="text-xs text-sidebar-foreground/70 leading-snug">
            Faces encrypted &amp; stored securely
          </p>
        </div>
      </SidebarFooter>
    </Sidebar>
  )
}
