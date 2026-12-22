/**
 * Runs the codemod over directories or files, formats what it changed with the repository's dprint, and prints a
 * per-rule report. Run it from the repository root:
 *
 *   node scripts/frontend-base-codemod/src/cli.ts [--check] [--dry-run] [--no-format] [--report <file>] [paths...]
 *
 * With no paths it processes `src`. (The first run also took `plugins`, which has since moved under `src/widgets`.)
 *
 *   --check      change nothing; exit 1 if any file would change (the idempotency check)
 *   --dry-run    change nothing; print what would change
 *   --no-format  write the transformed files without running dprint on them
 *   --report     also write the report as JSON to this file
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { RULES, type RuleName, scanMarkers } from './context.ts';
import { collectFiles } from './files.ts';
import { parserFor } from './parser.ts';
import { transformSource } from './transform.ts';

interface Args {
  paths: string[];
  check: boolean;
  dryRun: boolean;
  format: boolean;
  report: string | null;
}

function parseArgs(argv: string[]): Args {
  const args: Args = { paths: [], check: false, dryRun: false, format: true, report: null };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--check') {
      args.check = true;
      args.dryRun = true;
    } else if (arg === '--dry-run') {
      args.dryRun = true;
    } else if (arg === '--no-format') {
      args.format = false;
    } else if (arg === '--report') {
      i += 1;
      args.report = argv[i];
    } else if (arg === '--help' || arg === '-h') {
      console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('*/')[0]);
      process.exit(0);
    } else if (arg.startsWith('--')) {
      throw new Error(`Unknown option ${arg}`);
    } else {
      args.paths.push(arg);
    }
  }
  if (args.paths.length === 0) {
    args.paths = ['src'];
  }
  return args;
}

/** Formats files with the repository's own dprint and config. */
function runDprint(repoRoot: string, files: string[], configArgs: string[], fmtArgs: string[]) {
  const dprint = path.join(repoRoot, 'node_modules', '.bin', 'dprint');
  for (let i = 0; i < files.length; i += 200) {
    execFileSync(dprint, [...configArgs, 'fmt', ...fmtArgs, '--', ...files.slice(i, i + 200)], {
      cwd: repoRoot,
      stdio: ['ignore', 'ignore', 'inherit'],
    });
  }
}

const sortByCount = (entries: Iterable<[string, number]>) =>
  [...entries].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

function main() {
  const repoRoot = process.cwd();
  if (!fs.existsSync(path.join(repoRoot, 'src')) || !fs.existsSync(path.join(repoRoot, 'package.json'))) {
    throw new Error('Run this from the repository root.');
  }
  const args = parseArgs(process.argv.slice(2));
  const slotsRenamed = fs.existsSync(path.join(repoRoot, 'src', 'slots'))
    && !fs.existsSync(path.join(repoRoot, 'src', 'plugin-slots'));
  const options = { repoRoot, slotsRenamed };

  const { files, skipped } = collectFiles(repoRoot, args.paths);
  const perRule = new Map<RuleName, { files: number; markers: number; }>(
    RULES.map((rule) => [rule, { files: 0, markers: 0 }]),
  );
  const changedFiles: string[] = [];

  for (const file of files) {
    const source = fs.readFileSync(path.join(repoRoot, file), 'utf8');
    const result = transformSource(source, path.join(repoRoot, file), options);
    if (!result.changed) {
      continue;
    }
    changedFiles.push(file);
    for (const rule of result.changedRules) {
      perRule.get(rule)!.files += 1;
    }
    for (const marker of result.markers) {
      perRule.get(marker.rule)!.markers += 1;
    }
    if (!args.dryRun) {
      fs.writeFileSync(path.join(repoRoot, file), result.output);
    }
  }

  if (!args.dryRun && args.format && changedFiles.length > 0) {
    // The same two passes as `npm run lint:fix`: messages files have their own config.
    const messages = changedFiles.filter((file) => /(^|\/)messages\.(ts|js)$/.test(file));
    const others = changedFiles.filter((file) => !messages.includes(file));
    if (others.length > 0) {
      runDprint(repoRoot, others, [], []);
    }
    if (messages.length > 0) {
      runDprint(repoRoot, messages, ['--config', 'dprint.messages.json'], ['--excludes-override', 'none']);
    }
  }

  // Every file this run wrote must still parse, formatter and all.
  let reparsed = 0;
  if (!args.dryRun) {
    for (const file of changedFiles) {
      try {
        parserFor(file).parse(fs.readFileSync(path.join(repoRoot, file), 'utf8'));
        reparsed += 1;
      } catch (error) {
        throw new Error(`${file} does not parse after the codemod: ${(error as Error).message}`);
      }
    }
  }

  // Markers present in every processed file, whether this run or an earlier one added them.
  const byText = new Map<string, number>();
  const byArea = new Map<string, Map<string, number>>();
  let markerTotal = 0;
  for (const file of files) {
    const content = fs.readFileSync(path.join(repoRoot, file), 'utf8');
    for (const [area, text] of scanMarkers(content)) {
      markerTotal += 1;
      byText.set(text, (byText.get(text) ?? 0) + 1);
      const areaMap = byArea.get(area) ?? new Map<string, number>();
      areaMap.set(text, (areaMap.get(text) ?? 0) + 1);
      byArea.set(area, areaMap);
    }
  }

  const lines: string[] = [];
  lines.push(`Processed ${files.length} files, changed ${changedFiles.length}${args.dryRun ? ' (dry run)' : ''}.`);
  if (skipped.length > 0) {
    lines.push(`Skipped (owned by other chunks): ${skipped.join(', ')}`);
  }
  if (!args.dryRun) {
    lines.push(`Re-parsed the ${reparsed} changed files after formatting: all parse.`);
  }
  lines.push('', 'Per rule (files changed, markers added this run):');
  for (const [rule, counts] of perRule) {
    lines.push(
      `  ${rule.padEnd(24)} ${String(counts.files).padStart(5)} files ${String(counts.markers).padStart(5)} markers`,
    );
  }
  lines.push('', `Markers present in the processed files: ${markerTotal}`);
  for (const [text, count] of sortByCount(byText)) {
    lines.push(`  ${String(count).padStart(5)}  ${text}`);
  }
  lines.push('', 'Markers by area:');
  for (const [area, texts] of [...byArea].sort((a, b) => a[0].localeCompare(b[0]))) {
    const total = [...texts.values()].reduce((sum, count) => sum + count, 0);
    lines.push(`  ${area}: ${total}`);
    for (const [text, count] of sortByCount(texts)) {
      lines.push(`    ${String(count).padStart(5)}  ${text}`);
    }
  }
  console.log(lines.join('\n'));

  if (args.report) {
    const report = {
      processed: files.length,
      changed: changedFiles,
      skipped,
      perRule: Object.fromEntries(perRule),
      markers: Object.fromEntries(byText),
      markersByArea: Object.fromEntries([...byArea].map(([area, texts]) => [area, Object.fromEntries(texts)])),
    };
    fs.writeFileSync(args.report, `${JSON.stringify(report, null, 2)}\n`);
  }

  if (args.check && changedFiles.length > 0) {
    console.error(`\n--check: ${changedFiles.length} files would change:\n  ${changedFiles.join('\n  ')}`);
    process.exit(1);
  }
}

main();
