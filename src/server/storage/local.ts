import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, readFile, rm, writeFile, stat } from "node:fs/promises";
import path from "node:path";
import { env } from "@/lib/env";

/**
 * Storage driver interface. Only the local filesystem driver exists today; an S3-compatible
 * driver can implement the same contract later without touching callers.
 */
export interface StorageDriver {
  put(key: string, data: Buffer): Promise<void>;
  get(key: string): Promise<Buffer>;
  remove(key: string): Promise<void>;
  size(key: string): Promise<number>;
}

const root = path.resolve(env.UPLOAD_DIRECTORY);

/** Resolves a key strictly inside the upload root (prevents path traversal). */
function resolveKey(key: string) {
  if (!/^[a-z0-9/_.-]+$/i.test(key) || key.includes("..")) throw new Error("invalid storage key");
  const full = path.resolve(root, key);
  if (!full.startsWith(root + path.sep)) throw new Error("invalid storage key");
  return full;
}

export const localStorage: StorageDriver = {
  async put(key, data) {
    const full = resolveKey(key);
    await mkdir(path.dirname(full), { recursive: true });
    await writeFile(full, data);
  },
  async get(key) {
    return readFile(resolveKey(key));
  },
  async remove(key) {
    await rm(resolveKey(key), { force: true });
  },
  async size(key) {
    return (await stat(resolveKey(key))).size;
  },
};

export const storage: StorageDriver = localStorage;

/** Random, non-guessable key; never derived from the user's filename. */
export function newStorageKey(ext: string) {
  const now = new Date();
  const dir = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  return `${dir}/${randomBytes(16).toString("hex")}.${ext.replace(/[^a-z0-9]/gi, "").slice(0, 5)}`;
}
