"use client";
import Link from "next/link";
import { ArrowLeft, Check, ChevronsUpDown, Plus } from "lucide-react";
import { t } from "@/lib/i18n";
import { Avatar } from "@/components/ui/primitives";
import { Dropdown, DropdownContent, DropdownItem, DropdownLabel, DropdownSeparator, DropdownTrigger } from "@/components/ui/overlays";
import { START_PATH } from "@/config/navigation";

export type OrgOption = { id: string; name: string; roleLabel: string; logoUrl: string | null };

/** Organization switcher shown in the org workspace. Individuals never "switch" - they use the feed. */
export function OrgSwitcher({ options, activeId, dark }: { options: OrgOption[]; activeId: string; dark?: boolean }) {
  const current = options.find((o) => o.id === activeId) ?? options[0];
  if (!current) return null;
  return (
    <div className="flex flex-col gap-2">
      <Link href={START_PATH} className={`flex items-center gap-1.5 px-1 text-xs font-semibold ${dark ? "text-white/60 hover:text-white" : "text-ink-muted hover:text-brand-700"}`}>
        <ArrowLeft className="size-3.5" /> {t.shell.backToRise}
      </Link>
      <Dropdown>
        <DropdownTrigger
          className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors ${dark ? "border-white/10 bg-white/5 hover:bg-white/10" : "border-line bg-canvas hover:bg-muted"}`}
          aria-label={t.shell.myOrganizations}
        >
          <Avatar name={current.name} src={current.logoUrl} size="sm" className="rounded-lg" />
          <span className="min-w-0 flex-1">
            <span className={`block truncate text-sm font-bold ${dark ? "text-white" : "text-ink"}`}>{current.name}</span>
            <span className={`block truncate text-xs ${dark ? "text-white/55" : "text-ink-muted"}`}>{current.roleLabel}</span>
          </span>
          <ChevronsUpDown className={`size-4 ${dark ? "text-white/40" : "text-ink-faint"}`} />
        </DropdownTrigger>
        <DropdownContent align="start" className="w-64">
          <DropdownLabel>{t.shell.myOrganizations}</DropdownLabel>
          {options.map((o) => (
            <DropdownItem key={o.id} asChild>
              <Link href={`/app/organizations/${o.id}`}>
                <Avatar name={o.name} src={o.logoUrl} size="xs" className="rounded-md" />
                <span className="min-w-0 flex-1 truncate font-semibold">{o.name}</span>
                {o.id === current.id && <Check className="text-brand-600" />}
              </Link>
            </DropdownItem>
          ))}
          <DropdownSeparator />
          <DropdownItem asChild>
            <Link href="/app/organizations/new">
              <Plus /> {t.nav.createOrganization}
            </Link>
          </DropdownItem>
        </DropdownContent>
      </Dropdown>
    </div>
  );
}
