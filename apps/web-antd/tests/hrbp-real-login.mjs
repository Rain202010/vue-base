// Full local qseq-server and web-antd. Credentials are never stored in the repository.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';
const origin = process.env.HRBP_HK === '1' ? 'http://127.0.0.1:33993' : 'http://127.0.0.1:33992';
const lines = fs.readFileSync(process.env.HRBP_ACCEPT_USERS, 'utf8').trim().split('\n');
assert.equal(lines.length, 12);
const browser = await chromium.launch({channel:'chrome',headless:true});
const results = [];
const assetRoot = process.env.HRBP_STATIC_CACHE;
async function verify(line) {
  const [name, tenant, role, user, password] = line.split('\t');
  const page = await browser.newPage();
  page.setDefaultTimeout(90000);
  await page.route('**/*', async route => {
    const url = route.request().url();
    if (!url.startsWith(origin+'/')) return route.abort();
    const path = new URL(url).pathname;
    if (assetRoot && /^\/(js|css|static|jpg|jse)\/[a-zA-Z0-9_./-]+$/.test(path) && !path.includes('..')) {
      return route.fulfill({path: assetRoot + path});
    }
    return route.continue();
  });
  const failures = [];
  page.on('pageerror', err => failures.push(err.name));
  const checks = [];
  page.on('response', res => checks.push((async () => {
    const path = new URL(res.url()).pathname;
    if (!path.startsWith('/admin-api/')) return;
    const data = await res.json().catch(() => null);
    if (data?.code !== 0) failures.push(path);
  })()));
  try {
    await page.goto(origin+'/#/auth/login');
    await page.locator('input[type=search]').click();
    await page.getByText(name,{exact:true}).last().click();
    await page.getByPlaceholder('请输入用户名').fill(user);
    const input = page.getByPlaceholder('请输入密码');
    await input.fill(password);
    const authorized = page.waitForResponse(r=>r.url().endsWith('/hrbp/access/context'));
    await input.press('Enter');
    const context = (await (await authorized).json()).data;
    assert.equal(String(context.tenantId),tenant);
    assert.equal(context.permissions.includes('hrbp:aggregation:export'),role==='HRBP');
    assert.equal(context.permissions.includes('hrbp:ledger:profit'),false);
    await page.locator('main.hrbp').getByText('公司 '+tenant,{exact:true}).waitFor();
    await page.waitForLoadState('networkidle');
    const path = new URL(page.url()).hash;
    if (['HRBP','ASSISTANT'].includes(role)) {
      await page.locator('tbody').getByText(name+'HRBP',{exact:true}).waitFor();
      assert.equal(await page.locator('tbody').getByText((name==='卫途'?'鹰鹄':'卫途')+'HRBP',{exact:true}).count(),0);
      assert.equal(await page.locator('main.hrbp').getByText('新增',{exact:true}).count(),role==='HRBP'?1:0);
    }
    if (role === 'OWNER') {
      assert.equal(path, '#/hrbp/aggregation');
      const main = page.locator('main.hrbp');
      const dates = main.locator('input[type=date]');
      await dates.nth(0).fill('2026-12-14');
      await dates.nth(1).fill('2026-12-20');
      for (const [label, route] of [['周汇总', 'weekly'], ['月汇总', 'monthly']]) {
        const res = page.waitForResponse(r => r.url().includes('/aggregation/' + route + '?'));
        await main.getByText(label, { exact: true }).click();
        const {data} = await (await res).json();
        assert.ok(!('details' in data) && !('sources' in data));
        assert.equal(Number(data.metrics.contacts), 5);
        assert.equal(Number(data.metrics.orders), 7);
        await main.locator('.metrics').getByText('7', { exact: true }).waitFor();
        await main.getByText('当前权限仅可查看汇总指标。').waitFor();
        assert.equal(await main.locator('[role=alert], table').count(), 0);
        assert.equal(await main.getByText('导出 Excel').count(), 0);
      }
    }
    if (role==='FINANCE') assert.equal(path,'#/hrbp/ledger');
    if (role === 'EMPLOYEE') {
      const refreshed = page.waitForResponse(r => r.url().includes('/hrbp/daily-report/page'));
      await Promise.all(checks);
      await page.reload();
      assert.equal((await (await refreshed).json()).code, 0);
      await page.locator('main.hrbp').getByText('公司 '+tenant,{exact:true}).waitFor();
      assert.equal(new URL(page.url()).hash,'#/hrbp/daily-report');
      await page.waitForLoadState('networkidle');
      await Promise.all(checks);
      await page.goto(origin+'/#/hrbp/ledger');
      await page.waitForLoadState('networkidle');
      assert.equal(await page.locator('main.hrbp').getByText('财务台账',{exact:true}).count(),0);
    }
    await Promise.all(checks);
    assert.deepEqual(failures,[]);
    console.log('PASS',tenant,role,path);
    results.push(true);
  } catch (error) {
    console.error('FAIL',tenant,role,new URL(page.url()).hash,failures,error.message.split('\n')[0]);
  } finally { await page.close(); }
}
try {
  for (let i=0;i<lines.length;i+=2) await Promise.all(lines.slice(i,i+2).map(verify));
  assert.equal(results.length,12);
} finally {await browser.close();}
