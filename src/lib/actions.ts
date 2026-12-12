import "server-only";
import { z } from "zod";
import { t } from "@/lib/i18n";
import { ForbiddenError, NotFoundError } from "@/server/permissions";

/** Uniform result shape for server actions consumed by client forms. */
export type ActionResult<T = undefined> =
  | { ok: true; data: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export class UserFacingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UserFacingError";
  }
}

export function ok<T>(data: T, message?: string): ActionResult<T> {
  return { ok: true, data, message };
}

/**
 * Wraps a server action body: maps known errors to Romanian messages and never leaks
 * internal details to the client while keeping them in the server log.
 */
export async function runAction<T>(fn: () => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof UserFacingError) return { ok: false, error: err.message };
    if (err instanceof ForbiddenError) return { ok: false, error: t.common.forbidden };
    if (err instanceof NotFoundError) return { ok: false, error: t.common.notFound };
    if (err instanceof z.ZodError) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of err.issues) {
        const key = issue.path.join(".");
        if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
      }
      return { ok: false, error: t.validation.invalid, fieldErrors };
    }
    // Next.js redirect()/notFound() throw control-flow errors that must propagate.
    if (err && typeof err === "object" && "digest" in err) throw err;
    console.error("[action] unexpected error", err);
    return { ok: false, error: t.common.error };
  }
}
