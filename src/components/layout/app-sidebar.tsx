"use client";
import { useState } from "react";
import {
  Briefcase,
  Building2,
  Calendar,
  CalendarCheck,
  Camera,
  Compass,
  Heart,
  Home,
  Images,
  LayoutDashboard,
  Megaphone,
  Menu,
  MessageSquare,
  PartyPopper,
  PenSquare,
  PlayCircle,
  Scale,
  Search,
  Send,
  Settings,
  Shield,
  Sparkles,
  Store,
  Target,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";
import { START_PATH, type NavGroup, type NavIcon } from "@/config/navigation";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/overlays";
import { NavLink } from "./nav-link";
import { Logo } from "./logo";

export const NAV_ICONS: Record<NavIcon, LucideIcon> = {
  home: Home,
  compass: Compass,
  heart: Heart,
  briefcase: Briefcase,
  "calendar-check": CalendarCheck,
  settings: Settings,
  user: User,
  images: Images,
  "pen-square": PenSquare,
  store: Store,
  target: Target,
  send: Send,
  sparkles: Sparkles,
  search: Search,
  calendar: Calendar,
  users: Users,
  building: Building2,
  "layout-dashboard": LayoutDashboard,
  shield: Shield,
  message: MessageSquare,
  camera: Camera,
  scale: Scale,
  megaphone: Megaphone,
  play: PlayCircle,
  party: PartyPopper,
};

function NavGroups({ groups, onNavigate, dark }: { groups: NavGroup[]; onNavigate?: () => void; dark?: boolean }) {
  return (
    <div className="flex flex-col gap-4">
      {groups.map((g, i) => (
        <div key={i} className="flex flex-col gap-0.5">
          {g.title && <p className={`px-3 pb-1 text-[11px] font-bold tracking-wider uppercase ${dark ? "text-white/40" : "text-ink-faint"}`}>{g.title}</p>}
          {g.items.map((item) => {
            const Icon = NAV_ICONS[item.icon];
            return (
              <NavLink key={item.href} href={item.href} variant={dark ? "dark" : "side"} exact={item.exact} onNavigate={onNavigate}>
                <Icon aria-hidden />
                {item.label}
              </NavLink>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/** Organization workspace sidebar (desktop). */
export function OrgSidebar({ groups, switcher }: { groups: NavGroup[]; switcher: React.ReactNode }) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col bg-night text-white lg:flex">
      <div className="flex h-16 items-center justify-between px-5">
        <Logo href={START_PATH} inverted />
        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold tracking-wider text-white/70 uppercase">Pro</span>
      </div>
      <div className="px-3 pb-4">{switcher}</div>
      <nav className="flex-1 overflow-y-auto px-3 pb-6" aria-label={t.nav.workspaceNav}>
        <NavGroups groups={groups} dark />
      </nav>
      <p className="border-t border-white/10 px-5 py-3 text-[11px] font-semibold text-white/40">{t.shell.orgWorkspace}</p>
    </aside>
  );
}

export function OrgMobileNav({ groups, switcher }: { groups: NavGroup[]; switcher: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="lg:hidden" aria-label={t.nav.openMenu}>
          <Menu className="size-5" />
        </Button>
      </DialogTrigger>
      <DialogContent title={t.nav.workspace} className="top-4 translate-y-0">
        <div className="mb-4">{switcher}</div>
        <NavGroups groups={groups} onNavigate={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
