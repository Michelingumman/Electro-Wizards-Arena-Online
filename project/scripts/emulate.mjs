import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { delimiter, join } from 'node:path';

const task = process.argv[2];
if (task !== 'dev' && task !== 'test') throw Error('Expected dev or test');
const command = task === 'dev'
  ? 'vite --mode arena --host 127.0.0.1 --port 5173 --strictPort'
  : 'playwright test';

// Oracle's Windows javapath launcher may leave a separate java.exe listening
// after Firebase CLI stops the launcher. Give the CLI the real JDK binary.
if (process.platform === 'win32') {
  const java = spawnSync('java', ['-XshowSettings:properties', '-version'], { encoding: 'utf8' });
  const home = java.stderr?.match(/java\.home = (.+)/)?.[1].trim();
  if (home && existsSync(join(home, 'bin', 'java.exe'))) {
    process.env.PATH = join(home, 'bin') + delimiter + process.env.PATH;
  }
}

const result = spawnSync(
  `firebase emulators:exec --project demo-electro-arena --only auth,firestore "${command}"`,
  { shell: true, stdio: 'inherit' }
);
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
