const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const { calculateLateFee } = require('./lib/calculator');
const { validateLoanInput, ALLOWED_BOOK_TYPES } = require('./lib/validate');
const { appendHistory, getHistory, clearHistory } = require('./lib/storage');
const {
  MAX_BODY_BYTES,
  escapeHtml,
  sendHtml,
  sendJson,
  parseQuery,
  readBody,
} = require('./lib/http-utils');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const STUDENT_NAME = 'Argyn Temirbekov';
const STUDENT_ID = '251091';
const VARIANT_NUMBER = 1;
const DOMAIN_NAME = 'Library and Book Loans';

function renderFooter() {
  return `<footer class="footer"><span>${escapeHtml(STUDENT_NAME)} · ID: ${escapeHtml(STUDENT_ID)} · Variant ${VARIANT_NUMBER}</span></footer>`;
}

function renderFormPage({ values = {}, errors = {}, statusCode = 200 }) {
  const dueDate = escapeHtml(values.dueDate || '');
  const returnDate = escapeHtml(values.returnDate || '');
  const bookType = values.bookType || '';

  const dueErr = errors.dueDate
    ? `<p class="field-error">${escapeHtml(errors.dueDate)}</p>`
    : '';
  const returnErr = errors.returnDate
    ? `<p class="field-error">${escapeHtml(errors.returnDate)}</p>`
    : '';
  const typeErr = errors.bookType
    ? `<p class="field-error">${escapeHtml(errors.bookType)}</p>`
    : '';

  const regularSelected = bookType === 'regular' ? ' selected' : '';
  const rareSelected = bookType === 'rare' ? ' selected' : '';
  const noneSelected = !ALLOWED_BOOK_TYPES.includes(bookType) ? ' selected' : '';

  const banner =
    statusCode === 400
      ? '<p class="field-error">Please fix the validation errors below.</p>'
      : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Variant 1 — Library Late Fee Calculator</title>
  <link rel="stylesheet" href="/style.css" />
</head>
<body>
  <main class="container">
    <header class="page-header">
      <p class="eyebrow">Variant 1 · ${escapeHtml(DOMAIN_NAME)}</p>
      <h1>Book Loan Late Fee Calculator</h1>
      <p class="subtitle">Regular: 50 KZT/day · Rare: 200 KZT/day · Cap: 5 000 KZT</p>
    </header>
    ${banner}
    <form class="card form-grid" action="/calculate" method="POST">
      <div class="field">
        <label for="dueDate">Due Date</label>
        <input id="dueDate" name="dueDate" type="date" min="1900-01-01" max="2100-12-31" value="${dueDate}" required />
        ${dueErr}
      </div>
      <div class="field">
        <label for="returnDate">Return Date</label>
        <input id="returnDate" name="returnDate" type="date" min="1900-01-01" max="2100-12-31" value="${returnDate}" required />
        ${returnErr}
      </div>
      <div class="field">
        <label for="bookType">Book Type</label>
        <select id="bookType" name="bookType" required>
          <option value=""${noneSelected}>Select book type</option>
          <option value="regular"${regularSelected}>regular (50 KZT / day)</option>
          <option value="rare"${rareSelected}>rare (200 KZT / day)</option>
        </select>
        ${typeErr}
      </div>
      <button type="submit" class="btn">Calculate Fee</button>
    </form>
    <nav class="nav-links" aria-label="Navigation">
      <a href="/api/history">JSON History API</a>
      <a href="/about">About &amp; Variant Info</a>
    </nav>
    ${renderFooter()}
  </main>
</body>
</html>`;
}

function getStatusBadgeClass(status) {
  if (status === 'on time') return 'status-on-time';
  if (status === 'capped') return 'status-capped';
  return 'status-late';
}

function renderResultPage({ input, result, recentHistory }) {
  const badgeClass = getStatusBadgeClass(result.status);
  const historyItems = recentHistory
    .map((item) => {
      const itemInput = item.input || {};
      const itemResult = item.result || {};
      return `<li>${escapeHtml(itemInput.bookType || '')}: due ${escapeHtml(itemInput.dueDate || '')}, returned ${escapeHtml(itemInput.returnDate || '')} → <strong>${escapeHtml(itemResult.fee ?? 0)} KZT</strong> (${escapeHtml(itemResult.status || '')})</li>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Calculation Result — Variant 1</title>
  <link rel="stylesheet" href="/style.css" />
</head>
<body>
  <main class="container">
    <header class="page-header">
      <p class="eyebrow">Variant 1 · ${escapeHtml(DOMAIN_NAME)}</p>
      <h1>Late Fee Result</h1>
    </header>
    <section class="card">
      <p>
        Status:
        <span class="status-badge ${badgeClass}">${escapeHtml(result.status)}</span>
      </p>
      <ul class="summary-list">
        <li>Due Date: <strong>${escapeHtml(input.dueDate)}</strong></li>
        <li>Return Date: <strong>${escapeHtml(input.returnDate)}</strong></li>
        <li>Book Type: <strong>${escapeHtml(input.bookType)}</strong> (${escapeHtml(result.ratePerDay)} KZT/day)</li>
        <li>Overdue Days: <strong>${escapeHtml(result.overdueDays)}</strong></li>
        <li>Fee: <strong>${escapeHtml(result.fee)} KZT</strong> (cap: ${escapeHtml(result.maxFee)} KZT)</li>
      </ul>
    </section>
    <section class="card" style="margin-top: 16px;">
      <h2>Last 10 Calculations</h2>
      <ol class="history-list">
        ${historyItems || '<li>No records yet.</li>'}
      </ol>
    </section>
    <nav class="nav-links" aria-label="Result actions">
      <a href="/">Calculate again</a>
      <a href="/api/history?limit=10">History JSON</a>
      <a href="/about">About</a>
    </nav>
    ${renderFooter()}
  </main>
</body>
</html>`;
}

function renderAboutPage() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>About — Variant 1</title>
  <link rel="stylesheet" href="/style.css" />
</head>
<body>
  <main class="container">
    <header class="page-header">
      <p class="eyebrow">Assignment 1 · Plain Node.js HTTP Server</p>
      <h1>About This Service</h1>
    </header>
    <section class="card">
      <ul class="summary-list">
        <li>Student Name: <strong>${escapeHtml(STUDENT_NAME)}</strong></li>
        <li>Student ID: <strong>${escapeHtml(STUDENT_ID)}</strong></li>
        <li>Variant Number: <strong>${VARIANT_NUMBER}</strong></li>
        <li>Domain: <strong>${escapeHtml(DOMAIN_NAME)}</strong></li>
      </ul>
    </section>
    <nav class="nav-links">
      <a href="/">Calculate again</a>
    </nav>
    ${renderFooter()}
  </main>
</body>
</html>`;
}

function renderErrorPage(statusCode, title, message) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${statusCode} — ${escapeHtml(title)}</title>
  <link rel="stylesheet" href="/style.css" />
</head>
<body>
  <main class="container">
    <header class="page-header">
      <p class="eyebrow">HTTP ${statusCode}</p>
      <h1>${escapeHtml(title)}</h1>
      <p class="subtitle">${escapeHtml(message)}</p>
    </header>
    <nav class="nav-links">
      <a href="/">Back to calculator</a>
    </nav>
    ${renderFooter()}
  </main>
</body>
</html>`;
}

const ROUTES = new Map([
  ['GET /', async (req, res) => {
    const html = await fs.readFile(path.join(PUBLIC_DIR, 'index.a1.html'), 'utf8');
    sendHtml(res, 200, html);
  }],
  ['GET /style.css', async (req, res) => {
    const css = await fs.readFile(path.join(PUBLIC_DIR, 'style.css'), 'utf8');
    res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8' });
    res.end(css);
  }],
  ['POST /calculate', async (req, res) => {
    let parsedBody;
    try {
      const bodyResult = await readBody(req, MAX_BODY_BYTES);
      parsedBody = bodyResult.parsed;
    } catch (err) {
      if (err && err.code === 'BODY_TOO_LARGE') {
        if (!res.headersSent) {
          sendHtml(
            res,
            413,
            renderErrorPage(413, 'Payload Too Large', 'Request body exceeds 10 KB limit.')
          );
        }
        return;
      }
      if (err && err.code === 'REQUEST_ABORTED') {
        return;
      }
      throw err;
    }

    const validation = validateLoanInput(parsedBody);
    if (!validation.ok) {
      sendHtml(
        res,
        400,
        renderFormPage({
          values: validation.values,
          errors: validation.errors,
          statusCode: 400,
        })
      );
      return;
    }

    const result = calculateLateFee(validation.values);
    await appendHistory({ input: validation.values, result });
    const recentHistory = await getHistory(10);

    sendHtml(
      res,
      200,
      renderResultPage({
        input: validation.values,
        result,
        recentHistory,
      })
    );
  }],
  ['GET /api/calculate', async (req, res, urlObj) => {
    const queryObj = parseQuery(urlObj.searchParams);
    const validation = validateLoanInput(queryObj);
    if (!validation.ok) {
      sendJson(res, 400, {
        error: 'ValidationError',
        details: validation.errors,
      });
      return;
    }

    const result = calculateLateFee(validation.values);
    const record = await appendHistory({ input: validation.values, result });

    sendJson(res, 200, {
      input: validation.values,
      result,
      calculatedAt: record.createdAt,
    });
  }],
  ['GET /api/history', async (req, res, urlObj) => {
    const rawLimit = urlObj.searchParams.get('limit');
    let limit = 20;

    if (rawLimit !== null) {
      if (!/^\d+$/.test(rawLimit)) {
        sendJson(res, 400, {
          error: 'ValidationError',
          details: { limit: 'limit must be an integer between 1 and 100' },
        });
        return;
      }
      limit = Number(rawLimit);
      if (limit < 1 || limit > 100) {
        sendJson(res, 400, {
          error: 'ValidationError',
          details: { limit: 'limit must be between 1 and 100' },
        });
        return;
      }
    }

    const items = await getHistory(limit);
    sendJson(res, 200, items);
  }],
  ['DELETE /api/history', async (req, res) => {
    await clearHistory();
    res.writeHead(204);
    res.end();
  }],
  ['GET /about', async (req, res) => {
    sendHtml(res, 200, renderAboutPage());
  }],
]);

const KNOWN_PATHS = new Map([
  ['/', ['GET']],
  ['/style.css', ['GET']],
  ['/calculate', ['POST']],
  ['/api/calculate', ['GET']],
  ['/api/history', ['GET', 'DELETE']],
  ['/about', ['GET']],
]);

const serverA1 = http.createServer((req, res) => {
  const startNs = process.hrtime.bigint();
  const method = (req.method || 'GET').toUpperCase();
  const urlObj = new URL(req.url || '/', 'http://localhost');
  const pathname = urlObj.pathname;

  res.on('finish', () => {
    const durationMs = (Number(process.hrtime.bigint() - startNs) / 1e6).toFixed(1);
    console.log(`${new Date().toISOString()} ${method} ${pathname} ${res.statusCode} ${durationMs}ms`);
  });

  (async () => {
    try {
      const handler = ROUTES.get(`${method} ${pathname}`);
      if (handler) {
        await handler(req, res, urlObj);
        return;
      }

      const allowedMethods = KNOWN_PATHS.get(pathname);
      if (allowedMethods) {
        res.setHeader('Allow', allowedMethods.join(', '));
        if (pathname.startsWith('/api/')) {
          sendJson(res, 405, { error: 'MethodNotAllowed', allowed: allowedMethods });
        } else {
          sendHtml(
            res,
            405,
            renderErrorPage(405, 'Method Not Allowed', `Allowed methods: ${allowedMethods.join(', ')}`)
          );
        }
        return;
      }

      if (pathname.startsWith('/api/')) {
        sendJson(res, 404, { error: 'NotFound', path: pathname });
      } else {
        sendHtml(res, 404, renderErrorPage(404, 'Not Found', 'Requested page does not exist.'));
      }
    } catch (err) {
      console.error('Unhandled serverA1 error:', err);
      if (!res.headersSent) {
        if (pathname.startsWith('/api/')) {
          sendJson(res, 500, { error: 'InternalServerError', message: 'Unexpected serverA1 error' });
        } else {
          sendHtml(
            res,
            500,
            renderErrorPage(500, 'Internal Server Error', 'Something went wrong on the serverA1.')
          );
        }
      }
    }
  })();
});

serverA1.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});

