import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { PassThrough } from 'node:stream';
import { createApp } from '../server/app.js';
import { calculateRiskScore, maskEmail } from '../server/services/xposedService.js';

function invokeApp(app, method, path, { headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const socket = new PassThrough();
    const req = new http.IncomingMessage(socket);
    req.method = method;
    req.url = path;
    req.headers = {};
    for (const [k, v] of Object.entries(headers)) {
      req.headers[k.toLowerCase()] = v;
    }

    let rawBody = null;
    if (body !== undefined) {
      rawBody = Buffer.from(typeof body === 'string' ? body : JSON.stringify(body));
      req.headers['content-type'] = req.headers['content-type'] || 'application/json';
      req.headers['content-length'] = String(rawBody.length);
    }

    const res = new http.ServerResponse(req);
    const chunks = [];
    res.assignSocket(socket);
    res.write = (chunk) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      return true;
    };
    const origEnd = res.end.bind(res);
    res.end = (chunk, ...rest) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      origEnd(undefined, ...rest);
      const text = Buffer.concat(chunks).toString('utf8');
      let json = null;
      try {
        json = text ? JSON.parse(text) : null;
      } catch {
        json = null;
      }
      resolve({ status: res.statusCode, text, json });
      return res;
    };

    res.on('error', reject);
    app(req, res);

    process.nextTick(() => {
      if (rawBody) req.push(rawBody);
      req.push(null);
    });
  });
}

test('maskEmail masks local part while preserving domain', () => {
  assert.equal(maskEmail('alex.mercer@example.com'), 'al*********@example.com');
  assert.equal(maskEmail('a@test.io'), 'a**@test.io');
});

test('calculateRiskScore returns safe for zero breaches and scales for critical data classes', () => {
  const safe = calculateRiskScore([], []);
  assert.equal(safe.riskScore, 0);
  assert.equal(safe.severity, 'safe');

  const risky = calculateRiskScore(
    [
      {
        Name: 'TestBreach',
        BreachDate: '2024',
        IsSensitive: true,
        DataClasses: ['Passwords', 'Credit cards', 'Email addresses'],
      },
    ],
    [{ Source: 'Pastebin', Id: '123', EmailCount: 10 }]
  );
  assert.ok(risky.riskScore >= 50);
  assert.ok(risky.recommendations.length >= 3);
});

test('Express API supports XposedOrNot email analytics, domain lookup, metrics, pulse, Pwned Passwords, and watchlist CRUD', async () => {
  const mockFetch = async (url) => {
    const u = String(url);
    if (u.includes('api.xposedornot.com/v1/breach-analytics?email=test%40example.com')) {
      return new Response(
        JSON.stringify({
          BreachMetrics: {
            risk: [{ risk_label: 'High', risk_score: 78 }],
            passwords_strength: [{ EasyToCrack: 1, PlainText: 1, StrongHash: 0, Unknown: 0 }],
            yearwise_details: [{ y2013: 1, y2016: 1 }],
          },
          ExposedBreaches: {
            breaches_details: [
              {
                breach: 'Adobe',
                details: 'Adobe breach details',
                domain: 'adobe.com',
                industry: 'Information Technology',
                logo: 'https://xposedornot.com/static/logos/Adobe.png',
                password_risk: 'easytocrack',
                verified: 'Yes',
                xposed_data: 'Email addresses;Passwords',
                xposed_date: '2013',
                xposed_records: 152403035,
                added: '2023-11-08T06:30:03+00:00',
              },
            ],
          },
          ExposedPastes: null,
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    }
    if (u.includes('api.xposedornot.com/v1/breaches?domain=adobe.com')) {
      return new Response(
        JSON.stringify({
          status: 'success',
          exposedBreaches: [
            {
              breachID: 'Adobe',
              breachedDate: '2013-10-01T00:00:00+00:00',
              addedDate: '2023-11-08T06:30:03+00:00',
              domain: 'adobe.com',
              industry: 'Information Technology',
              logo: 'https://xposedornot.com/static/logos/Adobe.png',
              passwordRisk: 'easytocrack',
              verified: true,
              sensitive: false,
              exposedData: ['Email addresses', 'Passwords'],
              exposedRecords: 152403035,
              exposureDescription: 'Adobe breach description',
            },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    }
    if (u.includes('api.xposedornot.com/v1/breaches')) {
      return new Response(
        JSON.stringify({
          status: 'success',
          exposedBreaches: [
            {
              breachID: 'MockSite',
              breachedDate: '2023-05-01T00:00:00+00:00',
              domain: 'mocksite.com',
              industry: 'Tech',
              exposedRecords: 500000,
              exposureDescription: 'Mock breach record',
              exposedData: ['Email addresses', 'Passwords'],
              verified: true,
              sensitive: false,
            },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    }
    if (u.includes('api.xposedornot.com/v1/metrics')) {
      return new Response(
        JSON.stringify({
          Breaches_Count: 806,
          Breaches_Records: 11736152445,
          Pastes_Count: '5,193,759,555',
          Pastes_Records: 835955029,
          Last_Breach_Added: '2026-12-09T04:08:22+00:00',
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    }
    if (u.includes('api.xposedornot.com/v1/xon-pulse')) {
      return new Response(
        JSON.stringify({
          status: 'success',
          data: [{ title: 'TestPulse', date: '2026-Dec-01', summary: 'Pulse summary', url: 'https://xposedornot.com' }],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    }
    if (u.includes('api.pwnedpasswords.com/range/5BAA6?mode=ntlm')) {
      return new Response('B4B9B02E6F09A9BD760F388B67351E2B:99\r\n', { status: 200 });
    }
    if (u.includes('api.pwnedpasswords.com/range/5BAA6')) {
      return new Response('1E4C9B93F3F0682250B6CF8331B7EE68FD8:13803562\r\n', { status: 200 });
    }
    return new Response('', { status: 404 });
  };

  const app = createApp({ fetchImpl: mockFetch });

  // 1. Health
  const healthRes = await invokeApp(app, 'GET', '/api/health');
  assert.equal(healthRes.status, 200);
  assert.match(healthRes.json.provider, /XposedOrNot/);

  // 2. Live Email Check via XposedOrNot breach-analytics
  const emailRes = await invokeApp(app, 'POST', '/api/check-email', {
    body: { email: 'test@example.com' },
  });
  assert.equal(emailRes.status, 200);
  assert.equal(emailRes.json.mode, 'live');
  assert.equal(emailRes.json.riskScore, 78);
  assert.equal(emailRes.json.breaches[0].Name, 'Adobe');
  assert.equal(emailRes.json.passwordStrength.PlainText, 1);
  assert.equal(emailRes.json.yearwise.length, 2);

  // 3. Domain lookup
  const domainRes = await invokeApp(app, 'GET', '/api/domain-breaches/adobe.com');
  assert.equal(domainRes.status, 200);
  assert.equal(domainRes.json.breaches[0].Name, 'Adobe');

  // 4. Metrics & Pulse
  const metricsRes = await invokeApp(app, 'GET', '/api/metrics');
  assert.equal(metricsRes.status, 200);
  assert.equal(metricsRes.json.metrics.Breaches_Count, 806);

  const pulseRes = await invokeApp(app, 'GET', '/api/pulse');
  assert.equal(pulseRes.status, 200);
  assert.equal(pulseRes.json.items[0].title, 'TestPulse');

  // 5. Breaches catalog
  const catalogRes = await invokeApp(app, 'GET', '/api/breaches');
  assert.equal(catalogRes.status, 200);
  assert.equal(catalogRes.json.breaches[0].Name, 'MockSite');

  // 6. Password k-Anonymity (SHA-1 & NTLM)
  const sha1Res = await invokeApp(app, 'GET', '/api/password-range/5baa6');
  assert.equal(sha1Res.status, 200);
  assert.equal(sha1Res.json.mode, 'sha1');

  const ntlmRes = await invokeApp(app, 'GET', '/api/password-range/5baa6?mode=ntlm');
  assert.equal(ntlmRes.status, 200);
  assert.equal(ntlmRes.json.mode, 'ntlm');

  // 7. Watchlist CRUD
  const addWatchRes = await invokeApp(app, 'POST', '/api/watchlist', {
    body: { email: 'test@example.com', label: 'Primary' },
  });
  assert.equal(addWatchRes.status, 201);
  const itemId = addWatchRes.json.item._id;
  const firstStepId = addWatchRes.json.item.remediationSteps[0].id;

  const toggleRes = await invokeApp(
    app,
    'PATCH',
    `/api/watchlist/${itemId}/remediation/${firstStepId}`
  );
  assert.equal(toggleRes.status, 200);
  assert.equal(toggleRes.json.item.remediationSteps[0].completed, true);

  const delRes = await invokeApp(app, 'DELETE', `/api/watchlist/${itemId}`);
  assert.equal(delRes.status, 200);
});
