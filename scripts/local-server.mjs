import { createServer } from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const project = new URL('../', import.meta.url);
const build = new URL('dist/server/index.js', project);
const sql = new URL('drizzle/0000_leaderboard.sql', project);
const dataDir = new URL('.local-dev/', project);
const dbFile = new URL('leaderboard.sqlite', dataDir);
const port = Number(process.env.NECRONAUT_PORT || 8787);
const host = '127.0.0.1';

if (!Number.isInteger(port) || port < 1024 || port > 65535) {
  throw new Error('NECRONAUT_PORT must be an integer from 1024 to 65535.');
}

const origin = 'http://' + host + ':' + port;

let source;

try {
  source = await readFile(build);
} catch (error) {
  if (error.code === 'ENOENT') {
    console.error('Build missing: run npm run build first.');
    process.exit(1);
  }
  throw error;
}

const worker = (
  await import(
    'data:text/javascript;base64,' + source.toString('base64')
  )
).default;

await mkdir(dataDir, { recursive: true });

const db = new DatabaseSync(fileURLToPath(dbFile));
db.exec(await readFile(sql, 'utf8'));

const env = {
  DB: {
    prepare(query) {
      const stmt = db.prepare(query);

      const command = (params = []) => ({
        bind: (...args) => command(args),
        all: async () => ({ results: stmt.all(...params) }),
        first: async () => stmt.get(...params) ?? null,
        run: async () => stmt.run(...params),
      });

      return command();
    },
  },
};

const server = createServer(async (req, res) => {
  try {
    if (![host + ':' + port, 'localhost:' + port].includes(req.headers.host)) {
      res.writeHead(403);
      res.end('Local server only');
      return;
    }

    const url = new URL(req.url, origin);

    if (url.origin !== origin) {
      res.writeHead(403);
      res.end('Local server only');
      return;
    }

    const headers = new Headers();

    for (let i = 0; i < req.rawHeaders.length; i += 2) {
      headers.append(req.rawHeaders[i], req.rawHeaders[i + 1]);
    }

    const options = {
      method: req.method,
      headers,
    };

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      options.body = Readable.toWeb(req);
      options.duplex = 'half';
    }

    const response = await worker.fetch(
      new Request(url, options),
      env
    );

    res.writeHead(
      response.status,
      Object.fromEntries(response.headers)
    );

    res.end(
      response.body
        ? Buffer.from(await response.arrayBuffer())
        : undefined
    );

  } catch (error) {
    console.error('Local request error:', error.message);

    if (!res.headersSent) res.writeHead(500);

    res.end('Local server error');
  }
});

server.on('error', (error) => {
  console.error('Local server could not start:', error.message);
  db.close();
  process.exitCode = 1;
});

server.listen(port, host, () => {
  console.log('NECRONAUT: VOIDVEIN — local development');
  console.log('Open: ' + origin + '/');
  console.log('Leaderboard: separate local SQLite database');
  console.log('Stop: Ctrl+C. Rebuild and restart after source changes.');
});

let stopping = false;

function stop() {
  if (stopping) return;
  stopping = true;
  server.close(() => db.close());
  server.closeIdleConnections();
}

process.on('SIGINT', stop);
process.on('SIGTERM', stop);