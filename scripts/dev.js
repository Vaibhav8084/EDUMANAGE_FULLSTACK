const { spawn } = require('node:child_process');
const path = require('node:path');

const rootDir = path.resolve(__dirname, '..');
const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';

const processes = [];
let shuttingDown = false;

function pipePrefixed(stream, prefix, target) {
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      if (line.length > 0) {
        target.write(`${prefix} ${line}\n`);
      }
    }
  });
  stream.on('end', () => {
    if (buffer.length > 0) {
      target.write(`${prefix} ${buffer}\n`);
    }
  });
}

function startService(name, prefixArgs, label) {
  const child = spawn(npmCommand, prefixArgs, {
    cwd: rootDir,
    shell: process.platform === 'win32',
    env: process.env,
  });

  pipePrefixed(child.stdout, `[${label}]`, process.stdout);
  pipePrefixed(child.stderr, `[${label}]`, process.stderr);

  child.on('exit', (code, signal) => {
    if (!shuttingDown) {
      shuttingDown = true;
      console.log(`\n[${label}] exited (code=${code}, signal=${signal || 'none'}). Stopping other services...`);
      shutdown(code || 0);
    }
  });

  processes.push(child);
  return child;
}

function shutdown(exitCode = 0) {
  for (const child of processes) {
    if (!child.killed) {
      try {
        if (process.platform === 'win32') {
          spawn('taskkill', ['/pid', String(child.pid), '/f', '/t'], { stdio: 'ignore' });
        } else {
          child.kill('SIGTERM');
        }
      } catch {
        // Ignore already-exited processes
      }
    }
  }
  setTimeout(() => process.exit(exitCode), 250);
}

process.on('SIGINT', () => {
  if (!shuttingDown) {
    shuttingDown = true;
    shutdown(0);
  }
});

process.on('SIGTERM', () => {
  if (!shuttingDown) {
    shuttingDown = true;
    shutdown(0);
  }
});

console.log('Starting Full Stack Student Management System (Express API + Vite React)...\n');
startService('backend', ['run', 'dev', '--prefix', 'backend'], 'API');
startService('frontend', ['run', 'dev', '--prefix', 'frontend'], 'WEB');
