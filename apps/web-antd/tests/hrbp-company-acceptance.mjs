// Run after hrbp-integration.mjs on the dedicated loopback BrowserFixture only.
import assert from 'node:assert/strict';
if (process.env.HRBP_LOCAL_FIXTURE !== '101-701') throw Error('Requires the 101-701 fixture');
const api = 'http://127.0.0.1:33989/admin-api/hrbp/';
async function check(company, route, code = 0, body, opened = company) {
  const response = await fetch(api + route, {
    method: body ? 'POST' : 'GET',
    headers: {
      'Content-Type': 'application/json',
      'visit-tenant-id': String(company),
      'X-Hrbp-Tenant': String(opened),
    },
    body: JSON.stringify(body),
    redirect: 'error',
  });
  assert.equal(response.status, 200, route);
  if (route === 'aggregation/export' && !code) {
    assert.match(response.headers.get('content-type'), /spreadsheetml/);
    assert.equal(Buffer.from(await response.arrayBuffer()).toString('ascii', 0, 2), 'PK');
    return;
  }
  const result = await response.json();
  assert.equal(result.code, code, company + ' ' + route + ' ' + result.msg);
  if (code) assert.equal(result.data, null);
  return result.data;
}
const home = await check(101, 'access/context');
assert.equal(home.userId, 701);
assert.equal(home.tenantId, 101);
assert.ok(home.permissions.includes('hrbp:aggregation:export'));
assert.deepEqual((await check(101, 'access/companies')).map((c) => c.id), [101, 102]);
const other = await check(102, 'access/context');
assert.equal(other.tenantId, 102);
assert.equal(other.userId, 701);
assert.equal(other.employeeId, null);
assert.deepEqual(other.permissions, ['hrbp:employee:query', 'hrbp:scope:all']);
const employee = home.employeeId;
assert.ok(employee);
const daily = (await check(101, 'daily-report/page')).list[0].id;
const period = (await check(101, 'period-report/page')).list[0].id;
const shop = (await check(101, 'shop/page')).list.find((r) => r.name === '前端店甲').id;
const filter = { startDate:'2026-12-15', endDate:'2026-12-15' };
await check(101, 'aggregation/export', 0, filter);
await check(102, 'aggregation/export', 403, filter);
await check(101, 'aggregation/export', 403, filter, 102);
const cases = [
  [101, 'employee/page', 0], [102, 'employee/page', 0],
  [101, 'employee/' + employee + '/employment-history', 0],
  [102, 'employee/' + employee + '/employment-history', 0],
  [101, 'employee/' + employee + '/shop-assignments', 0],
  [102, 'employee/' + employee + '/shop-assignments', 0],
  [101, 'shop/' + shop + '/manager-history', 0], [102, 'shop/page', 403],
  [101, 'daily-report/' + daily, 0], [102, 'daily-report/' + daily, 403],
  [101, 'period-report/' + period, 0], [102, 'period-report/' + period, 403],
  [101, 'daily-report/correction/page', 0], [102, 'daily-report/correction/page', 403],
  [103, 'access/context', 403], [103, 'employee/page', 403],
  [103, 'shop/page', 403], [103, 'daily-report/page', 403],
  [103, 'period-report/page', 403], [103, 'daily-report/correction/page', 403],
];
for (let i = 0; i < 200; i++) {
  const [company, route, code] = cases[i % cases.length];
  const data = await check(company, route, code);
  if (code) continue;
  const records = data.list ?? (Array.isArray(data) ? data : [data]);
  if (company === 102) assert.equal(records.length, 0);
  else assert.ok(records.length);
  for (const record of records) {
    if (record.tenantId != null) assert.equal(record.tenantId, company);
    if (record.employeeId != null) assert.equal(record.employeeId, employee);
  }
}
console.log('PASS 200 requests, three tenant contexts, export boundaries and stale company header');
