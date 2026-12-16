// Run from apps/web-antd with node tests/hrbp-smoke.mjs. All API responses are fixtures.
import { build } from 'vite';
import { chromium } from 'playwright';
import vue from '@vitejs/plugin-vue';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
const mocks = {
  '@vben/stores':
    "import {reactive} from 'vue';window.store=reactive({tenantId:21,accessCodes:['system:user:update-password']});export const useAccessStore=()=>window.store",
  'ant-design-vue': 'export const message={success:console.log}',
  '#/api/request': `export const requestClient={request:async(url,opts)=>{
window.sent.push({url,opts});
if(url.endsWith('context')&&window.store.visitTenantId===22)return {tenantId:22,permissions:['hrbp:employee:query']};
if(url.endsWith('context')&&window.store.visitTenantId===23)throw Error('无权进入');
if(url.endsWith('context'))return {tenantId:21,employeeId:sessionStorage.actor==='employee'?3:4,permissions:['hrbp:report-template:query','hrbp:report-template:write','hrbp:employee:query','hrbp:employee:write','hrbp:report-task:return','hrbp:report-task:withdraw','hrbp:accounts:query','hrbp:accounts:manage','hrbp:access:query','hrbp:access:write','hrbp:scope:all','hrbp:report-task:query','hrbp:report-task:read','hrbp:target:query','hrbp:aggregation:query','hrbp:ledger:profit','hrbp:ledger:query','hrbp:daily-report:query','hrbp:daily-report:create','hrbp:daily-report:submit']};
if(url.endsWith('report-template/page'))return {list:[{id:11,positionId:4,reportType:'DAILY',name:'销售模板',version:1,effectiveDate:'2026-01-01',status:'DRAFT'}],total:1};
if(url.endsWith('report-template/11'))return {id:11,fields:[{fieldKey:'summary',label:'当日总结',description:'个人只填一次',scope:'PERSONAL',fieldType:'TEXT'},{fieldKey:'sales',label:'销售件数',scope:'SHOP',fieldType:'INTEGER',aggregation:'SUM',required:true}]};
if(url.endsWith('field-policies'))return [{fieldCode:'gross',permission:'hrbp:field:profit'}];
if(url.endsWith('batch-grants'))return [{userId:9,success:true,message:'已更新直接授权'},{userId:10,success:false,message:'无权授权'}];
if(url.endsWith('employee/page')&&window.store.visitTenantId===22)return {list:[{id:5,name:'公司乙员工'}],total:1};
if(url.endsWith('employee/page')&&window.slow)await new Promise(resolve=>window.release=resolve);
if(url.endsWith('employee/page'))return {list:[{id:4,name:window.slow?'过期响应':'公司甲员工',employmentStatus:'PENDING'}],total:1};
if(url.endsWith('accounts/page'))return {list:[{id:4,userId:42,name:'专属测试账号'}],total:1};
if(url.endsWith('report-tasks/page'))return {list:[{id:8,revision:4,version:3,employeeId:3,reportType:'DAILY',reportId:9,canReturn:!!window.enable,canWithdraw:sessionStorage.actor==='employee',status:sessionStorage.returned?'RETURNED':'SUBMITTED'}],total:1};
if(url.endsWith('/8/actions'))sessionStorage.returned=opts.data.action;
if(url.endsWith('daily-report/9'))return {id:9,version:5,employeeId:3,status:'DRAFT',personalFields:{note:'原稿'},template:{fields:[{fieldKey:'note',label:'个人总结',scope:'PERSONAL',fieldType:'TEXT'}]}};

if(url.endsWith('metric-targets/review'))return {comparisons:[{target:600,current:540,completionRate:0.9}]};
if(url.endsWith('profit-snapshots'))return [{id:5,configId:3,confirmedAt:'2026-12-01'}];
if(url.endsWith('profit-snapshots/5'))return {result:{profit:1234}};
if(url.endsWith('page'))return {list:[],total:0};
if(url.endsWith('open'))return {id:9,version:1,status:'DRAFT',businessDate:opts.data.businessDate,template:{fields:[{fieldKey:'note',label:'个人总结',scope:'PERSONAL',fieldType:'TEXT',required:true},{fieldKey:'orders',label:'订单',fieldType:'INTEGER',scope:'SHOP',required:true}]},shops:[{shopId:11,name:'店一'},{shopId:12,name:'店二'}]};
if(url.endsWith('submit')&&window.fail){window.fail=false;throw Error('重试测试')}
return 9;
}}`,
  entry: `import {session,invalidate,filterCompanyMenus} from '#/api/hrbp'; window.old=session();window.changeCompany=id=>{invalidate();window.store.visitTenantId=id};window.menu=()=>filterCompanyMenus([{path:'/hrbp',children:[{path:'employee'},{path:'accounts'}]}]); import {createApp} from 'vue'; import Daily from '${resolve('src/views/hrbp/components/Workspace.vue')}';window.sent=[];window.fail=true;createApp(Daily,{area:location.hash.slice(1)||'daily-report'}).mount('#app')`,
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
  await page.route('http://localhost/**', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<div id="app"></div>' }),
  );
  await page.goto('http://localhost/');
  await page.addScriptTag({
    content: bundle.output.find((o) => o.type === 'chunk').code,
  });
  await page.locator('input[type=date]').fill('2026-12-15');
  await page.getByText('开始填报').click();
  await page.getByLabel('个人总结').fill('周会核对');
  await page.getByLabel('订单').first().fill('0');
  await page.getByLabel('订单').last().fill('12');
  await page.getByText('正式提交').click();
  await page.getByText('重试测试').waitFor();
  await page.getByText('正式提交').click();
  await page.locator('form').waitFor({ state: 'detached' });
  const [a, b] = await page.evaluate(() =>
    window.sent.filter((x) => x.url.endsWith('submit')).map((x) => x.opts),
  );
  assert.equal(a.headers['X-Hrbp-Tenant'], '21');
  assert.equal(a.headers['X-Request-Id'], b.headers['X-Request-Id']);
  assert.deepEqual(
    b.data.shops.map((s) => s.fields.orders),
    [0, 12],
  );
  assert.deepEqual(b.data.personalFields, { note: '周会核对' });
  console.log(
    'PASS: HRBP daily report, two shops, zero, retry, tenant and request headers',
  );
  async function open(area) {
    await page.goto('about:blank');
    await page.goto('http://localhost/#' + area);
    await page.addScriptTag({
      content: bundle.output.find((o) => o.type === 'chunk').code,
    });
  }
  const click = (label) => page.getByText(label, { exact: true }).click();
  const payload = () =>
    page.evaluate(
      () => window.sent.filter((r) => r.opts.method !== 'GET').at(-1).opts.data,
    );
  await open('report-template');
  await page.getByText(/岗位 4/).waitFor();
  await click('发布');
  const preview = page.locator('fieldset[aria-label="一人两店只读预览"]');
  await preview.waitFor();
  assert.equal(await preview.getByText('个人只填一次').count(), 1);
  assert.equal(await preview.locator('input[type=number]').count(), 2);
  assert.equal(await preview.locator('input:enabled').count(), 0);
  await click('确认');
  await page.getByRole('alert').filter({hasText:'销售件数'}).waitFor();
  assert.equal(await page.evaluate(() => window.sent.some((r) => r.url.endsWith('/publish'))), false);
  console.log('PASS: grouped templates, personal and two shop previews, missing metric rejection');
  await open('access');
  await page.getByLabel('账号 ID', { exact: true }).fill('9');
  await page.getByLabel('业务日期').fill('2026-12-15');
  await click('预览权限');
  assert.equal(
    await page.evaluate(() => window.sent.at(-1).opts.params.businessDate),
    '2026-12-15',
  );
  await click('关闭');
  await click('字段策略');
  await click('编辑策略');
  await click('确认');
  assert.deepEqual(await payload(), {
    fieldCode: 'gross',
    permission: 'hrbp:field:profit',
  });
  await click('批量授权');
  await page.getByLabel('账号 ID 列表').fill('9,10,9');
  await page.getByLabel('业务权限').fill('hrbp:daily-report:query');
  page.once('dialog', (dlg) => dlg.accept());
  await click('确认');
  await page.getByText('无权授权').waitFor();
  assert.deepEqual((await payload()).userIds, [9, 10]);
  await open('report-tasks');
  await page.getByLabel('选择任务 8').check();
  await click('批量已阅');
  await click('确认');
  const row = (await payload()).items[0];
  assert.equal(row.id, 8);
  assert.equal(row.revision, 4);
  assert.equal(row.version, 3);
  assert.ok(row.requestId);
  await click('关闭');
  await click('目标与环比复盘');
  await click('查看复盘');
  await page.getByText('90%').waitFor();
  await open('ledger');
  await page.locator('input[type=month]').fill('2026-12');
  await click('历史快照');
  await page.getByText(/查看快照 #5/).click();
  await page.getByText('1234').waitFor();
  console.log(
    'PASS: field policy, partial grants, batch task revision and profit snapshots',
  );
  await open('employee');
  await page.getByText('公司甲员工').waitFor();
  await click('新增');
  assert.equal(await page.locator('form select').inputValue(), 'PENDING');
  await click('关闭');
  await page.evaluate(() => (window.slow = true));
  await click('查询');
  await page.waitForFunction(() => Boolean(window.release));
  await page.evaluate(() => {
    window.changeCompany(22);
    window.release();
  });
  await page.getByText('重新加载授权').waitFor();
  await click('重新加载授权');
  await page.getByText('公司乙员工').waitFor();
  assert.equal(await page.getByText('新增', { exact: true }).count(), 0);
  assert.equal(await page.getByText(/过期响应|公司甲员工/).count(), 0);
  assert.deepEqual(await page.evaluate(() => window.menu()), [
    { path: '/hrbp', children: [{ path: 'employee' }] },
  ]);
  assert.equal(
    await page.evaluate(async () => {
      const before = window.sent.length;
      try {
        await window.old('employee', 'POST', { name: 'stale' });
        return false;
      } catch {
        return window.sent.length === before;
      }
    }),
    true,
  );
  assert.deepEqual(
    await page.evaluate(() => {
      window.changeCompany(23);
      return window.menu();
    }),
    [],
  );
  await open('report-tasks');
  await page.getByLabel('选择任务 8').waitFor();
  assert.equal(await page.getByText(/^(撤回|退回)$/).count(), 0);
  await page.evaluate(() => (window.enable = true));
  await click('查询');
  await click('退回');
  await page.locator('form').getByText('确认', { exact: true }).click();
  await page.getByText('请填写退回意见').waitFor();
  await page.getByLabel('处理意见').fill('核对原值');
  await page.locator('form').getByText('确认', { exact: true }).click();
  assert.equal((await payload()).action, 'RETURN');
  await page.evaluate(() => (sessionStorage.actor = 'employee'));
  await open('report-tasks');
  await click('重新填报');
  await page.getByLabel('个人总结').fill('已核对');
  await click('正式提交');
  assert.equal((await payload()).version, 5);
  assert.equal((await payload()).personalFields.note, '已核对');
  await page.evaluate(() => sessionStorage.removeItem('returned'));
  await open('report-tasks');
  await click('撤回');
  await page.locator('form').getByText('确认', { exact: true }).click();
  assert.equal((await payload()).action, 'WITHDRAW');
  await open('accounts');
  await click('重置为待邀请');
  await click('确认');
  assert.equal(
    await page.evaluate(
      () => window.sent.find((x) => x.opts.method === 'POST').url,
    ),
    '/hrbp/accounts/4/reset',
  );
  console.log(
    'PASS: tenant switch, stale data and old form rejected, read-only menu, disabled return, resubmit, account reset',
  );
} finally {
  await browser.close();
}
