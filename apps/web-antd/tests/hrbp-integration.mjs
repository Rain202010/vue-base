// Writes fixture records to the isolated local HRBP integration server, never use a shared database.
if (process.env.HRBP_LOCAL_FIXTURE !== '101-701')
  throw Error('Requires local test fixture 101-701');
import { build } from 'vite';
import { chromium } from 'playwright';
import vue from '@vitejs/plugin-vue';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
const mocks = {
  '@vben/stores': 'export const useAccessStore=()=>({tenantId:101})',
  'ant-design-vue': 'export const message={success:console.log}',
  '#/api/request': `export const requestClient={request:async(url,opts)=>{
 const res=await fetch('/admin-api'+url+'?'+new URLSearchParams(opts.params),{method:opts.method,headers:{...opts.headers,'Content-Type':'application/json'},body:JSON.stringify(opts.data)});
 const out=await res.json();if(out.code!==0)throw Error(out.msg); return out.data;
}}`,
  entry: `import {createApp} from 'vue';import Workspace from '${resolve('src/views/hrbp/components/Workspace.vue')}';createApp(Workspace,{area:location.hash.slice(1)}).mount('#app')`,
};
const bundle = await build({
  configFile: false,
  logLevel: 'error',
  resolve: { alias: { '#/api/hrbp': resolve('src/api/hrbp/index.ts') } },
  plugins: [
    {
      name: 'fixtures',
      enforce: 'pre',
      resolveId(id) {
        if (Object.hasOwn(mocks, id)) return '\0' + id;
      },
      load(id) {
        if (id.startsWith('\0')) return mocks[id.slice(1)];
      },
    },
    vue(),
  ],
  build: {
    write: false,
    rollupOptions: { input: 'entry', output: { format: 'iife' } },
  },
});
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  page.on('pageerror', console.error);
  const base = 'http://127.0.0.1:33989/';
  const check = await page.request.get(base + 'admin-api/hrbp/access/context');
  const { data } = await check.json();
  assert.equal(data.tenantId, 101);
  assert.equal(data.userId, 701);
  await page.route(base + 'ui', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<div id="app"></div>' }),
  );
  async function open(area) {
    await page.goto('about:blank');
    await page.goto(base + 'ui#' + area);
    await page.addScriptTag({
      content: bundle.output.find((o) => o.type === 'chunk').code,
    });
    await page
      .getByText(area === 'aggregation' ? '周汇总' : '查询', { exact: true })
      .waitFor();
  }
  const button = (name) =>
    page.getByRole('button', { name, exact: true }).first().click();
  const set = async (fields) => {
    for (const [name, value] of Object.entries(fields)) {
      const el = page
        .locator('form')
        .getByLabel(name, { exact: name !== '任职状态' });
      if ((await el.evaluate((x) => x.tagName)) === 'SELECT')
        await el.selectOption(value);
      else await el.fill(value);
    }
  };
  const save = async () => {
    await button('确认');
    await page.locator('form').waitFor({ state: 'detached' });
  };
  try {
    await open('employee');
    await page.waitForTimeout(250);
    if (!(await page.getByText('UI701').count())) {
      await button('新增');
      await set({
        名称: '前端联调',
        工号: 'UI701',
        '账号 ID': '701',
        '部门 ID': '101',
        '岗位 ID': '101',
        开始日期: '2026-01-01',
        任职状态: 'REGULAR',
      });
      await save();
    }
    await page.getByText('UI701').waitFor();
    console.log('employee passed');
    const id = (
      await page
        .locator('tbody tr')
        .filter({ hasText: 'UI701' })
        .locator('td')
        .first()
        .innerText()
    ).trim();
    await open('shop');
    await page.waitForTimeout(250);
    for (const name of ['前端店甲', '前端店乙']) {
      if (!(await page.getByText(name).count())) {
        await button('新增');
        await set({ 名称: name, 平台: 'TEMU' });
        await save();
        await page
          .locator('tbody tr')
          .filter({ hasText: name })
          .getByText('交店')
          .click();
        await set({ '员工 ID': id, 开始日期: '2026-01-01' });
        await save();
      }
    }
    console.log('shops passed');
    await open('employee');
    await button('在职');
    const current = page.locator('tbody tr').filter({ hasText: 'UI701' });
    await current.waitFor();
    await current.getByText('资料纠错').click();
    await set({ 名称: '前端联调', 原因: '隔离验收核对档案' });
    await button('确认');
    await page.getByText('员工档案详情').waitFor();
    await page.getByRole('region', {name:'任职历史'}).getByText(/岗位 101/).waitFor();
    await page.getByRole('region', {name:'负责店铺'}).getByText('前端店甲').waitFor();
    await button('关闭');
    await button('离职');
    await page.getByText('当前范围暂无记录').waitFor();
    await button('全部');
    await current.waitFor();
    await open('shop');
    const first = page.locator('tbody tr').filter({ hasText: '前端店甲' });
    await first.getByText('交店').click();
    await set({ '员工 ID': id, 开始日期: '2026-01-01' });
    await button('确认');
    await page.getByRole('alert').filter({hasText:/2026-01-01.*重叠/}).waitFor();
    assert.equal(await page.locator('form').getByLabel('开始日期').inputValue(), '2026-01-01');
    assert.equal(await page.locator('form').getByLabel('员工 ID').inputValue(), id);
    await button('关闭');
    await first.getByText('负责人').click();
    await page.locator('form').getByText('前端联调').waitFor();
    await button('关闭');
    const stopped = page.locator('tbody tr').filter({hasText:'停运验收店'});
    if (!(await stopped.count())) {
      await button('新增');
      await set({ 名称:'停运验收店', 平台:'TEMU', 站点:'MX' });
      await save();
    }
    if (!(await stopped.getByText('停运', {exact:true}).count())) {
      await stopped.getByText('编辑').click();
      await page.locator('form').getByLabel('状态').selectOption('STOPPED');
      await save();
    }
    await stopped.getByText('停运', {exact:true}).waitFor();
    await stopped.getByText('MX').waitFor();
    console.log('employee history, status filters, correction, conflict retention and shop stop passed');
    await open('report-template');
    await page.waitForTimeout(250);
    if (!(await page.getByText('前端日报').count())) {
      await button('岗位样例');
      await button('美客多 · 日报');
      await set({ 名称: '前端日报', '岗位 ID': '101', 生效日期: '2026-01-01' });
      await save();
    }
    await page.waitForTimeout(300);
    if (await page.getByText('发布', { exact: true }).count()) {
      await button('发布');
      await save();
    }
    await page.getByText('已发布').first().waitFor();
    console.log('template passed');
    await open('daily-report');
    await page.locator('input[type=date]').fill('2026-12-15');
    await page.waitForTimeout(250);
    if (
      !(await page
        .locator('tbody')
        .getByText('已提交', { exact: true })
        .count())
    ) {
      await button('开始填报');
      await page.waitForTimeout(250);
      for (const input of await page.locator('form textarea').all())
        await input.fill('前端联调测试');
      for (const input of await page.locator('form input[type=number]').all())
        await input.fill('12');
      await button('正式提交');
      await page
        .locator('tbody')
        .getByText('已提交', { exact: true })
        .waitFor();
    }
    console.log('daily passed');
    await open('aggregation');
    await page.getByLabel('开始日期').fill('2026-12-14');
    await page.getByLabel('结束日期').fill('2026-12-20');
    await button('周汇总');
    await page.getByText('前端店甲').first().waitFor();
    await button('回查日报');
    await page.getByText('日报明细').waitFor();
    console.log('aggregation passed');
    await open('report-template');
    await page.waitForTimeout(250);
    if (!(await page.getByText('前端周报').count())) {
      await button('岗位样例');
      await button('通用 · 周报');
      await set({ 名称: '前端周报', '岗位 ID': '101', 生效日期: '2026-01-01' });
      await save();
    }
    await page.waitForTimeout(300);
    if (await page.getByText('发布', { exact: true }).count()) {
      await button('发布');
      await save();
    }
    await open('period-report');
    await page.waitForTimeout(250);
    if (
      !(await page
        .locator('tbody')
        .getByText('已提交', { exact: true })
        .count())
    ) {
      await page.getByLabel('周期开始').fill('2026-12-14');
      await page.getByLabel('周期结束').fill('2026-12-20');
      await button('开始填报');
      await page.getByLabel('工作总结').fill('联调周会');
      await button('正式提交');
      await page
        .locator('tbody')
        .getByText('已提交', { exact: true })
        .waitFor();
    }
    await button('后续变化');
    await page.getByText('提交后变化').waitFor();
    console.log('weekly report passed');
    const api = base + 'admin-api/hrbp/daily-report/';
    const daily = (await (await page.request.get(api + 'page?businessDate=2026-12-15')).json()).data.list[0];
    const source = (await (await page.request.get(api + daily.id)).json()).data;
    const headers = { 'X-Hrbp-Tenant': '101' };
    const request = await page.request.post(api + daily.id + '/correction-request', {
      headers,
      data: { version: source.version, reason: '隔离环境验证', proposed: source },
    });
    const pending = await request.json();
    assert.equal(pending.code, 0);
    const review = api + 'correction/' + pending.data;
    const detail = (await (await page.request.get(review)).json()).data;
    assert.equal(detail.status, 'PENDING');
    assert.ok(detail.impact.periods.some((p) => p.type === 'WEEKLY'));
    assert.ok(!('payrollPeriods' in detail.impact));
    assert.equal((await (await page.request.put(review + '/approve', { headers, data: {} })).json()).code, 403);
    await open('daily-report');
    await button('待审核更正');
    await button('更正详情');
    await page.getByText(/更正仅更新日报/).first().waitFor();
    assert.equal(await page.getByRole('button', { name: '通过', exact: true }).count(), 0);
    console.log('correction impact and self-approval denial passed');
  } catch (e) {
    throw e;
  }
} finally {
  await browser.close();
}
