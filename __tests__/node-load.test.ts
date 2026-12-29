import { execFileSync } from 'child_process';
import { mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

// The published entry point is the compiled output in lib/. Node has to be able
// to load it both with require() and with import, as the README usage shows.
describe('compiled package loads in Node.js', () => {
  const root = join(__dirname, '..');
  let outDir: string;

  beforeAll(() => {
    outDir = mkdtempSync(join(tmpdir(), 'json-to-json-schema-'));
    execFileSync(
      process.execPath,
      [require.resolve('typescript/bin/tsc'), '-p', 'tsconfig.json', '--outDir', outDir],
      { cwd: root, stdio: 'pipe' },
    );
  });

  afterAll(() => {
    rmSync(outDir, { recursive: true, force: true });
  });

  const expected = {
    type: 'array',
    items: { type: 'object', properties: { a: { type: 'integer' } }, additionalProperties: false },
  };

  test('require() loads the compiled entry point', () => {
    const entry = join(outDir, 'index.js');
    const script = `const { convert } = require(${JSON.stringify(
      entry,
    )}); console.log(JSON.stringify(convert([{}, { a: 1 }])));`;
    const stdout = execFileSync(process.execPath, ['-e', script], { cwd: root, encoding: 'utf8' });
    expect(JSON.parse(stdout)).toEqual(expected);
  });

  test('import loads the compiled entry point', () => {
    const entry = join(outDir, 'index.js');
    const script = `import { convert } from ${JSON.stringify(
      entry,
    )}; console.log(JSON.stringify(convert([{}, { a: 1 }])));`;
    const stdout = execFileSync(process.execPath, ['--input-type=module', '-e', script], {
      cwd: root,
      encoding: 'utf8',
    });
    expect(JSON.parse(stdout)).toEqual(expected);
  });
});
