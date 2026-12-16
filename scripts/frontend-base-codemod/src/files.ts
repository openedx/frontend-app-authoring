/**
 * Which files the codemod processes.
 */
import fs from 'node:fs';
import path from 'node:path';
import { SKIPPED_PATHS, SKIPPED_SEGMENTS, SOURCE_EXTENSIONS } from './tables.ts';

export function toRelative(repoRoot: string, file: string): string {
  return path.relative(repoRoot, path.resolve(repoRoot, file)).split(path.sep).join('/');
}

/** Whether a path (relative to the repository root, with a trailing `/` for directories) is left alone. */
export function isSkipped(relPath: string): boolean {
  if (relPath.split('/').some((segment) => SKIPPED_SEGMENTS.includes(segment))) {
    return true;
  }
  return SKIPPED_PATHS.some((skipped) => (skipped.endsWith('/') ? relPath.startsWith(skipped) : relPath === skipped));
}

export function isSource(file: string): boolean {
  return SOURCE_EXTENSIONS.includes(path.extname(file)) && !file.endsWith('.d.ts');
}

/** The source files under the given directories and files, minus skipped ones (listed apart when named). */
export function collectFiles(repoRoot: string, inputs: string[]): { files: string[]; skipped: string[]; } {
  const files: string[] = [];
  const skipped: string[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const full = path.join(dir, entry.name);
      const rel = toRelative(repoRoot, full);
      if (entry.isDirectory()) {
        if (!isSkipped(`${rel}/`)) {
          walk(full);
        }
      } else if (isSource(entry.name) && !isSkipped(rel)) {
        files.push(rel);
      }
    }
  };
  for (const input of inputs) {
    const full = path.resolve(repoRoot, input);
    const rel = toRelative(repoRoot, input);
    if (!fs.existsSync(full)) {
      throw new Error(`No such file or directory: ${input}`);
    }
    if (fs.statSync(full).isDirectory()) {
      walk(full);
    } else if (isSkipped(rel)) {
      skipped.push(rel);
    } else if (isSource(rel)) {
      files.push(rel);
    }
  }
  return { files: [...new Set(files)], skipped };
}
