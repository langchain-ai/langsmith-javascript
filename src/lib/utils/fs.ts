/**
 * File system abstraction (Node.js version).
 *
 * This file is swapped with fs.browser.ts for browser builds
 * via the package.json browser field.
 */

import * as nodeFs from "node:fs";
import * as nodeFsPromises from "node:fs/promises";
import * as nodePath from "node:path";
import { homedir } from "node:os";
import { randomUUID } from "node:crypto";

export function resolveConfigPath(filePath: string): string {
  const expanded =
    filePath === "~" || filePath.startsWith("~/") || filePath.startsWith("~\\")
      ? nodePath.join(homedir(), filePath.slice(1))
      : filePath;
  const absolute = nodePath.resolve(expanded);
  return nodeFs.existsSync(absolute) ? nodeFs.realpathSync(absolute) : absolute;
}

export function homeDirectory(): string {
  return homedir();
}

export const path = nodePath;

/**
 * Node's `fs/promises` and `path`, for code that only runs on Node (building a
 * Docker context for a sandbox snapshot). The browser build swaps in stubs
 * that throw, so a bundler for another platform never sees a `node:` import.
 */
export const nodeFsPromisesModule = nodeFsPromises;
export const nodePathModule = nodePath;

// ---------------------------------------------------------------------------
// Async operations (used by trace dump fallback)
// ---------------------------------------------------------------------------

export async function mkdir(dir: string): Promise<void> {
  await nodeFsPromises.mkdir(dir, { recursive: true });
}

export async function writeFileAtomic(
  filePath: string,
  content: string,
): Promise<void> {
  const tempPath = `${filePath}.${randomUUID()}.tmp`;
  const file = await nodeFsPromises.open(tempPath, "wx", 0o600);
  try {
    try {
      await file.writeFile(content, "utf8");
      await file.sync();
    } finally {
      await file.close();
    }
    await nodeFsPromises.rename(tempPath, filePath);
  } finally {
    await nodeFsPromises.rm(tempPath, { force: true });
  }
}

export async function readdir(dir: string): Promise<string[]> {
  return nodeFsPromises.readdir(dir);
}

export async function stat(filePath: string): Promise<{ size: number }> {
  return nodeFsPromises.stat(filePath);
}

export async function unlink(filePath: string): Promise<void> {
  await nodeFsPromises.unlink(filePath);
}

// ---------------------------------------------------------------------------
// Sync operations (used by prompt cache)
// ---------------------------------------------------------------------------

export function existsSync(p: string): boolean {
  return nodeFs.existsSync(p);
}

export function mkdirSync(dir: string): void {
  nodeFs.mkdirSync(dir, { recursive: true });
}

export function writeFileSync(filePath: string, content: string): void {
  nodeFs.writeFileSync(filePath, content);
}

export function renameSync(oldPath: string, newPath: string): void {
  nodeFs.renameSync(oldPath, newPath);
}

export function unlinkSync(filePath: string): void {
  nodeFs.unlinkSync(filePath);
}

export function readFileSync(filePath: string): string {
  return nodeFs.readFileSync(filePath, "utf-8");
}

// ---------------------------------------------------------------------------
// Lock primitives (used by the OAuth refresh directory lock)
// ---------------------------------------------------------------------------

export async function mkdirExclusive(dir: string): Promise<void> {
  // Non-recursive mkdir throws EEXIST if the directory already exists, which
  // is the atomic test-and-set the cross-process lock relies on.
  await nodeFsPromises.mkdir(dir, { mode: 0o700 });
}

export function statMtimeMs(filePath: string): number | undefined {
  try {
    return nodeFs.statSync(filePath).mtimeMs;
  } catch {
    return undefined;
  }
}

export async function rmRecursive(filePath: string): Promise<void> {
  // On Windows, deletes fail with EBUSY/EPERM while another process (e.g. the
  // Python or Go SDK reading an OAuth lock file) has the file open. Node
  // retries those errors with a short linear backoff (~150ms total).
  await nodeFsPromises.rm(filePath, {
    recursive: true,
    force: true,
    maxRetries: 5,
    retryDelay: 10,
  });
}
