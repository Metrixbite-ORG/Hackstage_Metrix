"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { OrganizationRole } from "@/generated/prisma/enums";
import { labels, t } from "@/lib/i18n";
import type { ActionResult } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { Card } from "@/components/ui/primitives";
import { addTeamMember, removeTeamMember } from "./team-actions";

function useRun() {
  const router = useRouter();
  const [pending, start] = useTransition();
  return {
    pending,
    run: (fn: () => Promise<ActionResult>) =>
      start(async () => {
        const res = await fn();
        if (res.ok) {
          if (res.message) toast.success(res.message);
        } else toast.error(res.fieldErrors ? Object.values(res.fieldErrors)[0] : res.error);
        router.refresh();
      }),
  };
}

export function AddMemberForm({ organizationId }: { organizationId: string }) {
  const { pending, run } = useRun();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<OrganizationRole>("RECRUITER");
  return (
    <Card className="p-5">
      <p className="mb-3 font-bold">{t.organizations.addMember}</p>
      <div className="grid gap-3 sm:grid-cols-[1fr_220px_auto] sm:items-end">
        <Field label={t.auth.email} htmlFor="m-email" hint={t.organizations.addMemberHint}>
          <Input id="m-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t.auth.emailPlaceholder} />
        </Field>
        <Field label={t.organizations.role} htmlFor="m-role">
          <Select id="m-role" value={role} onChange={(e) => setRole(e.target.value as OrganizationRole)}>
            {Object.values(OrganizationRole)
              .filter((r) => r !== "OWNER")
              .map((r) => (
                <option key={r} value={r}>
                  {labels.organizationRole[r]}
                </option>
              ))}
          </Select>
        </Field>
        <Button
          disabled={pending || !email}
          onClick={() =>
            run(async () => {
              const res = await addTeamMember(organizationId, { email, role });
              if (res.ok) setEmail("");
              return res;
            })
          }
        >
          <UserPlus /> {t.common.save}
        </Button>
      </div>
    </Card>
  );
}

export function RemoveMemberButton({ organizationId, memberId }: { organizationId: string; memberId: string }) {
  const { pending, run } = useRun();
  return (
    <Button
      size="iconSm"
      variant="ghost"
      aria-label={t.organizations.removeMember}
      disabled={pending}
      onClick={() => {
        if (confirm(`${t.organizations.removeMember}?`)) run(() => removeTeamMember(organizationId, memberId));
      }}
    >
      <Trash2 className="text-danger-600" />
    </Button>
  );
}
