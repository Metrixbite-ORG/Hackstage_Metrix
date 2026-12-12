import "server-only";
import { cookies } from "next/headers";
import type { CurrentUser } from "@/lib/auth/session";

export const WORKSPACE_COOKIE = "rise_ws";

export type Workspace =
  | { kind: "personal" }
  | { kind: "talent"; talentProfileId: string }
  | { kind: "org"; organizationId: string; organizationName: string; role: string };

/**
 * Resolves the active workspace from the cookie, validated against the user's real
 * capabilities. The workspace only drives navigation - authorization is checked separately.
 */
export async function getActiveWorkspace(user: CurrentUser): Promise<Workspace> {
  const raw = (await cookies()).get(WORKSPACE_COOKIE)?.value ?? "personal";
  if (raw === "talent" && user.talentProfile) {
    return { kind: "talent", talentProfileId: user.talentProfile.id };
  }
  if (raw.startsWith("org:")) {
    const membership = user.memberships.find((m) => m.organizationId === raw.slice(4));
    if (membership) {
      return {
        kind: "org",
        organizationId: membership.organizationId,
        organizationName: membership.organization.name,
        role: membership.role,
      };
    }
  }
  return { kind: "personal" };
}

export function workspaceHome(ws: Workspace): string {
  if (ws.kind === "talent") return "/app/talent";
  if (ws.kind === "org") return `/app/organizations/${ws.organizationId}`;
  return "/app";
}
