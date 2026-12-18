const { URLSearchParams } = require('node:url');

const MAX_BODY_BYTES = 10 * 1024;

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function sendHtml(res, statusCode, html, extraHeaders = {}) {
  res.writeHead(statusCode, {
    'Content-Type': 'text/html; charset=utf-8',
    ...extraHeaders,
  });
  res.end(html);
}

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    ...extraHeaders,
  });
  res.end(JSON.stringify(payload));
}

function parseQuery(searchParams) {
  const obj = {};
  for (const [key, value] of searchParams.entries()) {
    obj[key] = value;
  }
  return obj;
}

function readBody(req, maxBytes = MAX_BODY_BYTES) {
  return new Promise((resolve, reject) => {
    let totalBytes = 0;
    const chunks = [];
    let settled = false;

    function finishWithError(err) {
      if (settled) return;
      settled = true;
      reject(err);
    }

    req.on('data', (chunk) => {
      if (settled) return;
      totalBytes += chunk.length;
      if (totalBytes > maxBytes) {
        const err = new Error('Payload too large');
        err.code = 'BODY_TOO_LARGE';
        settled = true;
        reject(err);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (settled) return;
      settled = true;
      const rawText = Buffer.concat(chunks).toString('utf8');
      const params = new URLSearchParams(rawText);
      const parsed = {};
      for (const [key, value] of params.entries()) {
        parsed[key] = value;
      }
      resolve({ rawText, parsed });
    });

    req.on('error', (err) => {
      finishWithError(err);
    });

    req.on('aborted', () => {
      const err = new Error('Request aborted');
      err.code = 'REQUEST_ABORTED';
      finishWithError(err);
    });
  });
}

module.exports = {
  MAX_BODY_BYTES,
  escapeHtml,
  sendHtml,
  sendJson,
  parseQuery,
  readBody,
};
