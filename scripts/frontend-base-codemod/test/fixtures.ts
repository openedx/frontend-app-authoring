/**
 * Runs every fixture under `fixtures/`: `<name>.input.<ext>.txt` must become `<name>.output.<ext>.txt` after the
 * transform and the repository's dprint, and the output must come back unchanged from a second run.
 *
 * The first line of an input fixture says where the file is supposed to live, which decides the marker area and
 * whether it counts as a test, plus any options:
 *
 *   // fixture: src/course-outline/CourseOutline.test.tsx slotsRenamed
 *
 * Set UPDATE_FIXTURES=1 to (re)write the expected outputs.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { transformSource } from '../src/transform.ts';

const here = path.dirname(new URL(import.meta.url).pathname);
const fixturesDir = path.join(here, 'fixtures');
const repoRoot = path.resolve(here, '..', '..', '..');
const fakeRoot = '/repo';

function format(source: string, relPath: string): string {
  const dprint = path.join(repoRoot, 'node_modules', '.bin', 'dprint');
  return execFileSync(dprint, ['fmt', '--stdin', relPath], { cwd: repoRoot, input: source, encoding: 'utf8' });
}

function readFixture(file: string) {
  const content = fs.readFileSync(file, 'utf8');
  const [header, ...rest] = content.split('\n');
  const match = /^\/\/ fixture: (\S+)(.*)$/.exec(header);
  if (!match) {
    throw new Error(`${file}: the first line must be "// fixture: <path> [options]"`);
  }
  return { relPath: match[1], slotsRenamed: match[2].includes('slotsRenamed'), header, source: rest.join('\n') };
}

const inputs = fs.readdirSync(fixturesDir).filter((name) => /\.input\.[jt]sx?\.txt$/.test(name)).sort();

for (const inputName of inputs) {
  const name = inputName.replace(/\.input\..*$/, '');
  void test(name, () => {
    const input = readFixture(path.join(fixturesDir, inputName));
    const options = { repoRoot: fakeRoot, slotsRenamed: input.slotsRenamed };
    const filePath = path.join(fakeRoot, input.relPath);

    const first = transformSource(input.source, filePath, options);
    const actual = first.changed ? format(first.output, input.relPath) : input.source;

    const outputFile = path.join(fixturesDir, inputName.replace('.input.', '.output.'));
    if (process.env.UPDATE_FIXTURES) {
      fs.writeFileSync(outputFile, `${input.header}\n${actual}`);
    }
    const expected = fs.readFileSync(outputFile, 'utf8').split('\n').slice(1).join('\n');
    assert.equal(actual, expected);

    // Idempotent: running again over the result changes nothing.
    const second = transformSource(actual, filePath, options);
    assert.equal(second.changed, false, `a second run changed ${name}:\n${second.output}`);
  });
}
