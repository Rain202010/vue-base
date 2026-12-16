<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useAccessStore } from '@vben/stores';
import { message } from 'ant-design-vue';
import {
  requestId,
  session,
  currentCompany,
  edited,
  type Row,
} from '#/api/hrbp';
import Inputs from './Inputs.vue';
import DirectoryTimeline from './DirectoryTimeline.vue';
import ReportFields from './ReportFields.vue';
import TemplatePreview from './TemplatePreview.vue';
import RecordView from './RecordView.vue';
import { titles, labels, words, columns, createFields } from './schema';
const { area } = defineProps<{ area: string }>();
const daily = area === 'daily-report',
  period = area === 'period-report',
  agg = area === 'aggregation',
  ledger = area === 'ledger',
  rule = area === 'kpi-rule',
  template = area === 'report-template';
const targetId = ref<number>(),
  reviewRange = ref<Row>({});
function editTarget(id = 0) {
  run(async () =>
    edit(
      '经营目标',
      'metric-targets/' + id,
      'employeeId metricIdentifier periodStart periodEnd target',
      id ? await call('metric-targets/' + id) : {},
      'PUT',
    ),
  );
}
const checked = ref<number[]>([]),
  exemptionId = ref<number>();
const fullScope = computed(() => permissions.value.includes('hrbp:scope:all'));
function batchTask(op: 'batch-read' | 'remind') {
  const items = rows.value
    .filter((r) => checked.value.includes(r.id))
    .map((r) => ({
      id: r.id,
      revision: r.revision,
      version: r.version,
      requestId: requestId(),
    }));
  if (!items.length) return;
  edit(
    (op === 'remind' ? '催交' : '标为已阅') + ' · ' + items.length + ' 项',
    'report-tasks/' + op,
    '',
    { items, requestId: requestId() },
  );
  details.value = items.map((i) => ({ id: i.id, revision: i.revision }));
}
const task = area === 'report-tasks';
const policyId = ref<number>(),
  attachmentId = ref<number>();
const accessStore = useAccessStore();
const ownUser = ref<number>();
const ownEmployee = ref<number>();
const permissions = ref<string[]>([]);
const summaryOnly = computed(() =>
  agg && permissions.value.includes('hrbp:aggregation:summary-only'),
);
function can(permission: string) {
  return (
    permissions.value.includes(
      'hrbp:' + (task ? 'report-task' : area) + ':' + permission,
    ) || permissions.value.includes('*:*:*')
  );
}
const page = ref(1),
  total = ref(0),
  busy = ref(false),
  error = ref(''),
  title = ref(''),
  keys = ref(''),
  mode = ref(''),
  queue = ref(false);
const rows = ref<Row[]>([]),
  form = ref<Row>({}),
  details = ref<any>(),
  metrics = ref<Row>({});
const query = ref<Row>(period ? { reportType: 'WEEKLY' } : {}),
  filter = agg
    ? 'startDate endDate shopId'
    : daily
      ? 'businessDate'
      : period
        ? 'reportType periodStart periodEnd'
        : area === 'employee'
          ? 'employmentStatus'
          : area === 'hr-event'
            ? 'type'
            : ledger
              ? 'period shopId teamId'
              : area === 'access'
                ? 'userId businessDate'
                : '';
const cols = computed(() =>
  (agg
    ? 'businessDate employeeId shopId name status fields'
    : queue.value
      ? 'reportId reason status'
      : columns[area] || ''
  ).split(' '),
);
const owner = Symbol();
let call = session();
function close() {
  title.value = '';
  mode.value = '';
  error.value = '';
  form.value = {};
  details.value = undefined;
  edited.delete(owner);
}
function reset() {
  close();
  rows.value = [];
  metrics.value = {};
  total.value = 0;
  permissions.value = [];
}
onBeforeUnmount(() => edited.delete(owner));
watch(currentCompany, reset, { flush: 'sync' });
async function run(job: () => Promise<void>) {
  if (busy.value) return;
  busy.value = true;
  error.value = '';
  try {
    await job();
  } catch (e: any) {
    error.value =
      e?.response?.data?.msg ||
      e?.msg ||
      e?.message ||
      '操作未完成，请检查后重试';
  } finally {
    busy.value = false;
  }
}
function conditions() {
  return Object.fromEntries(
    Object.entries(query.value).filter(([, v]) => v !== '' && v != null),
  );
}
async function load() {
  if (agg || area === 'access') return;
  const result = await call(
    queue.value ? 'daily-report/correction/page' : area + '/page',
    'GET',
    queue.value
      ? { pageNo: page.value, pageSize: 15, status: 'PENDING' }
      : { pageNo: page.value, pageSize: 15, ...conditions() },
  );
  checked.value = [];
  rows.value = result.list;
  total.value = result.total;
}
function init() {
  return run(async () => {
    call = session();
    const ctx = await call('access/context');
    if (String(ctx.tenantId) !== String(currentCompany()))
      throw Error('公司不匹配');
    permissions.value = ctx.permissions;
    ownEmployee.value = ctx.employeeId;
    ownUser.value = ctx.userId;
    if (can(rule ? 'create' : 'query')) await load();
  });
}
onMounted(init);
function show(caption: string, result: any) {
  close();
  title.value = caption;
  mode.value = 'view';
  details.value = result;
}
async function employeeProfile(base: string) {
  const [employee, shops] = await Promise.all([call(base), call(base + '/shop-assignments')]);
  const { employmentHistory, ...profile } = employee;
  show('员工档案详情', { profile, employmentHistory, shops });
}
const employeeTabs = [
  ['', '全部'], ['REGULAR', '在职'], ['TRIAL', '试用'],
  ['PENDING', '待入职'], ['RESIGNED', '离职'],
] as const;
function inspect(path: string, caption: string, params: Row = {}) {
  run(async () => show(caption, await call(path, 'GET', params)));
}
let path = '',
  verb = '';
function edit(
  caption: string,
  url: string,
  fields: string,
  data: Row = {},
  method = 'POST',
  kind = 'edit',
) {
  close();
  title.value = caption;
  path = url;
  keys.value = fields;
  verb = method;
  mode.value = kind;
  form.value = JSON.parse(JSON.stringify(data));
}
function create() {
  edit(
    area === 'access'
      ? '替换全部直接授权（清空即撤销）'
      : area === 'performance'
        ? '发起考核'
        : '新增' + (titles[area] ?? ''),
    area === 'performance'
      ? 'performance/open-cycle'
      : area === 'access'
        ? 'access/grants'
        : area,
    area === 'employee' && !permissions.value.includes('hrbp:accounts:write')
      ? createFields.employee!.replace('userId ', '')
      : createFields[area] || '',
    template
      ? { fields: [] }
      : rule
        ? { items: [] }
        : area === 'shop'
          ? { status: 'ACTIVE' }
          : area === 'employee'
            ? { employmentStatus: 'PENDING' }
            : {},
    area === 'access' ? 'PUT' : 'POST',
  );
}
const reportingDaily = ref(daily);
function report(r: Row, correction = false, source = area) {
  reportingDaily.value = source === 'daily-report';
  edit(
    correction ? '申请更正' : task ? '重新填报' : titles[area]!,
    source + '/' + r.id,
    !reportingDaily.value ? 'summary issues plan' : correction ? 'reason' : '',
    r,
    'POST',
    correction ? 'correct' : 'report',
  );
  form.value.personalFields ??= {};
  for (const shop of form.value.shops || []) shop.fields ??= {};
}
function openReport() {
  run(async () => {
    const r = await call(area + '/open', 'POST', conditions());
    if (r.status === 'DRAFT') report(r);
    else show('已提交汇报', r);
  });
}
function policy() {
  run(async () => {
    const url = 'hr-event/policy/' + query.value.type;
    edit('办理规则', url, 'confirmation approverId', await call(url), 'PUT');
  });
}
function save(draft = false) {
  run(async () => {
    const data = form.value;
    let body: Row = data,
      url = path,
      method = verb;
    if (template && url.endsWith('/publish')) {
      const missing = (details.value?.fields ?? []).filter((f: Row) =>
        (f.aggregate || f.aggregation) && !f.metricIdentifier?.trim(),
      );
      if (missing.length)
        throw new Error('缺少指标标识，请返回草稿编辑以下字段：' +
          missing.map((f: Row) => f.label || f.fieldKey).join('、'));
    }
    if (mode.value === 'report') {
      method = draft ? 'PUT' : 'POST';
      url += draft
        ? reportingDaily.value
          ? '/save-draft'
          : '/draft'
        : '/submit';
      if (!reportingDaily.value)
        body = {
          version: data.version,
          summary: data.summary,
          issues: data.issues,
          plan: data.plan,
        };
    } else if (mode.value === 'correct') {
      const { reason, ...proposed } = data;
      url += '/correction-request';
      body = { reason, version: data.version, proposed };
    } else if (mode.value === 'import') {
      body = {
        batchId: data.id,
        rows: data.rows.map((r: Row) => ({
          rowNo: r.rowNo,
          action: r.action,
          targetId: r.targetId,
          reason: r.reason,
          data: r.data,
        })),
      };
    }
    if (task && data.action === 'RETURN' && !data.comment?.trim())
      throw Error('请填写退回意见');
    if (url === 'hr-event' && data.cutoffAt)
      body = { ...data, cutoffAt: new Date(data.cutoffAt).getTime() };
    if (url.startsWith('hr-event/print-template/'))
      body = { title: data.title, fields: data.printFields };
    if (url === 'access/batch-grants') {
      const ids = [...new Set<number>(data.userIds ?? [])];
      if (
        !ids.length ||
        ids.length > 100 ||
        ids.some((id) => !Number.isSafeInteger(id) || id < 1)
      )
        throw Error('请核对账号 ID 列表，每次限 1 至 100 个');
      if (!data.permissions?.length) throw Error('请填写至少一项业务权限');
      if (
        !window.confirm(
          '将替换 ' + ids.length + ' 个账号的直接授权，确认执行？',
        )
      )
        return;
      body = { userIds: ids, permissions: data.permissions };
    }
    if (url.endsWith('/manager-assignment') && (!data.startDate || !data.employeeId))
      throw Error('请选择交接开始日期并填写员工 ID');
    if (area === 'employee' && method === 'PUT' && !data.reason?.trim())
      throw Error('请填写资料纠错原因');
    const result = await call(url, method, body);
    if (
      url === 'access/batch-grants' ||
      url === 'report-tasks/remind' ||
      url === 'report-tasks/batch-read'
    ) {
      show('逐项处理结果', result);
      await load();
      return;
    }
    message.success(draft ? '草稿已保存' : '操作已完成');
    if (url === 'ledger/profit-snapshots') show('已生成利润快照', result);
    else if (url === 'accounts/invite')
      show('一次性邀请凭据（关闭后不再显示）', result);
    else if (url.startsWith('metric-targets/')) show('目标版本', result);
    else if (url === 'aggregation/convert') show('折算结果', result);
    else if (
      url === 'report-tasks/generate' ||
      url === 'report-exemptions' ||
      url === 'report-policy/0'
    )
      show('操作结果', result);
    else if (mode.value === 'import') show('导入结果', result);
    else close();
    if (area === 'employee' && method === 'PUT' && can('query')) {
      await load();
      await employeeProfile(url);
      return;
    }
    if (area === 'shop' && url.startsWith('shop/') && can('query')) {
      const historyPath = url.split('/').slice(0, 2).join('/') + '/manager-history';
      await Promise.all([load(), call(historyPath)]);
      return;
    }
    await load();
  });
}
function summary(type: string) {
  run(async () => {
    const result = await call('aggregation/' + type, 'GET', conditions());
    const names = result.metricLabels ?? {};
    const rename = (obj: Row) =>
      Object.fromEntries(
        Object.entries(obj ?? {}).map(([k, v]) => [
          names[k] ? names[k] + ' (' + k + ')' : k,
          v,
        ]),
      );
    metrics.value = rename(result.metrics);
    if (Object.keys(result.warnings ?? {}).length)
      metrics.value['口径提示'] = result.warnings;
    const details = summaryOnly.value || !Array.isArray(result.details) ? [] : result.details;
    rows.value = details.map((r: Row) => ({
      ...r,
      fields: rename(r.fields),
    }));
  });
}
function configure() {
  run(async () =>
    edit(
      '财务口径',
      'ledger/config',
      'categories requiredFields currency gmvMetric dedup costCategories incomeCategories allocation rates rateSource rateDate effectivePeriod columnMapping',
      await call('ledger/config').then((r) => ({
        ...r,
        requiredFields: r?.required,
      })),
      'PUT',
    ),
  );
}
function upload(e: Event) {
  const input = e.target as HTMLInputElement;
  const f = input.files?.[0];
  input.value = '';
  if (!f) return;
  run(async () => {
    const body = new FormData();
    body.append('file', f);
    const r = await call('ledger/import-preview', 'POST', body);
    for (const line of r.rows)
      line.action = line.status !== 'NEW' ? 'SKIP' : 'ADD';
    edit('确认导入', 'ledger/import-confirm', '', r, 'POST', 'import');
  });
}
type Action = { text: string; fn: () => void };
function actions(r: Row) {
  const result: Action[] = [];
  const base = area + '/' + r.id;
  function add(text: string, fn: () => void, allowed = true) {
    if (allowed) result.push({ text, fn });
  }
  function action(
    text: string,
    permission: string,
    suffix: string,
    fields = '',
    method = 'PUT',
    data: Row = { version: r.version },
  ) {
    add(
      text,
      () => {
        if (area === 'performance' || area === 'ledger')
          run(async () => {
            const snapshot = await call(base);
            edit(text, base + suffix, fields, data, method);
            details.value = snapshot;
          });
        else edit(text, base + suffix, fields, data, method);
      },
      can(permission),
    );
  }
  if (agg) {
    if (r.reportId)
      add('回查日报', () => inspect('daily-report/' + r.reportId, '日报明细'));
    return result;
  }
  if (queue.value) {
    const reviewPath = 'daily-report/correction/' + r.id;
    add('更正详情', () => inspect(reviewPath, '更正详情'));
    if (r.employeeId === ownEmployee.value || !can('correct-approve')) return result;
    for (const [name, op] of [
      ['通过', 'approve'],
      ['驳回', 'reject'],
    ] as const)
      add(name, () =>
        run(async () => {
          const latest = await call(reviewPath);
          if (latest.status !== 'PENDING' || latest.baseVersion !== latest.currentVersion) {
            show('申请已处理或日报已更新，请重新核对', latest);
            return;
          }
          edit(name, reviewPath + '/' + op, 'reviewComment', {}, 'PUT');
          details.value = latest;
        }),
      );
    return result;
  }
  add('详情', () =>
    area === 'employee' ? run(() => employeeProfile(base)) :
    ['accounts', 'report-tasks', 'shop', 'hr-event'].includes(area)
      ? show('详情', r)
      : inspect(base, '详情'),
  );
  if (area === 'employee') {
    action('资料纠错', 'write', '', 'name reason', 'PUT', {
      name: r.name,
      version: r.version,
    });
    add('任职', () => inspect(base + '/employment-history', '任职历史'));
    add('店铺', () => inspect(base + '/shop-assignments', '负责店铺'));
  } else if (area === 'shop') {
    action('编辑', 'write', '', createFields.shop!, 'PUT', r);
    action(
      '交店',
      'write',
      '/manager-assignment',
      'employeeId startDate',
      'POST',
    );
    add('负责人', () => inspect(base + '/manager-history', '交接历史'));
  } else if (template || rule) {
    const right = template ? 'write' : 'create';
    if (r.status === 'DRAFT') {
      const reportRight = r.reportType === 'DAILY' ? 'daily-report' : 'period-report';
      if (template && can('write') && (permissions.value.includes('*:*:*') ||
          (permissions.value.includes('hrbp:scope:all') &&
           permissions.value.includes('hrbp:' + reportRight + ':query'))))
        add('发布影响', () => inspect(base + '/impact', '按草稿生效日核对影响范围'));
      add(
        '编辑',
        () =>
          run(async () =>
            edit('编辑', base, createFields[area]!, await call(base), 'PUT'),
          ),
        can(right),
      );
      const publishData = { version: r.version, effectiveDate: r.effectiveDate };
      if (template) {
        add('发布', () => run(async () => {
          const saved = await call(base);
          edit('发布', base + '/publish', 'effectiveDate', publishData);
          details.value = saved;
        }), can('write') && can('query'));
      } else action('发布', 'publish', '/publish', 'effectiveDate', 'POST', publishData);
    }
    if (template && can('query'))
      add('版本历史', () => inspect(base + '/versions', '已发布模板历史'));
    if (template && r.status === 'PUBLISHED' && !r.endDate)
      action('设置截止日', 'write', '/end-date', 'endDate');
    action('复制', right, '/copy', '', 'POST');
  } else if (area === 'accounts') {
    add(
      '操作日志',
      () => inspect(base + '/logs', '账号操作日志'),
      can('query'),
    );
    if (r.userId && can('manage') && fullScope.value) {
      for (const [op, label] of [
        ['disable', '停用'],
        ['enable', '启用'],
        ['logout', '强制退出'],
        ['reset', '重置为待邀请'],
        ['review', '复核'],
      ] as const) {
        if (op !== 'review') {
          const code =
            op === 'reset'
              ? 'system:user:update-password'
              : 'system:user:update';
          if (
            r.userId === ownUser.value ||
            currentCompany() !== accessStore.tenantId ||
            !accessStore.accessCodes?.some(
              (item) => item === code || item === '*:*:*',
            )
          )
            continue;
        }
        add(label, () => {
          edit(label + ' · 专属账号 ' + r.userId, base + '/' + op, '');
          details.value = { name: r.name, userId: r.userId, employeeId: r.id };
        });
      }
    }
    if (!r.userId) {
      add(
        '绑定账号',
        () =>
          edit('绑定已有账号', 'accounts/bind', 'userId', { employeeId: r.id }),
        can('write'),
      );
      add(
        '新建账号',
        () =>
          edit('开通专属账号', 'accounts/bind', 'username', {
            employeeId: r.id,
          }),
        can('write') && can('create'),
      );
    } else
      add(
        '邀请',
        () =>
          edit('仅为专属账号生成一次性邀请', 'accounts/invite', '', {
            employeeId: r.id,
          }),
        can('write') && can('create'),
      );
  } else if (daily || period) {
    if (r.employeeId !== ownEmployee.value) return result;
    if (r.status === 'DRAFT')
      add(
        '续填',
        () => run(async () => report(await call(base))),
        can(daily ? 'create' : 'write'),
      );
    else if (daily)
      add(
        '更正',
        () => run(async () => report(await call(base), true)),
        can('correct'),
      );
    else add('后续变化', () => inspect(base + '/changes', '提交后变化'));
  } else if (area === 'hr-event') {
    if (r.status === 'DRAFT') action('提交', 'write', '/submit');
    if (r.status === 'PENDING') {
      action('通过', 'approve', '/approve', 'comment');
      action('驳回', 'approve', '/reject', 'comment');
    }
    if (['DRAFT', 'PENDING', 'APPROVED'].includes(r.status))
      action('撤回', 'write', '/cancel', 'comment');
    if (r.status === 'EFFECTIVE')
      action(
        '更正意见',
        'write',
        '/correction',
        'originalValue newValue reason',
        'POST',
        { originalValue: r.approveComment },
      );
    add('打印', () => inspect(base + '/print', '打印快照'));
  } else if (area === 'performance') {
    if (['SELF', 'RETURNED'].includes(r.status))
      action('自评', 'self', '/self-submit', 'comment manual');
    if (['PENDING'].includes(r.status))
      action('通过', 'approve', '/approve', 'comment');
    if (['PENDING'].includes(r.status))
      action('退回', 'approve', '/return', 'reason');
    if (['SELF', 'RETURNED', 'PENDING'].includes(r.status))
      action('刷新', 'manage', '/refresh-metrics', '', 'POST');
    if (['APPROVED'].includes(r.status))
      action('核算', 'calculate', '/calculate-pay', '', 'POST');
    if (['CALCULATED'].includes(r.status))
      action('发布工资', 'calculate', '/publish', '', 'POST');
    if (['APPROVED', 'CALCULATED'].includes(r.status))
      action('修订', 'correct', '/revisions', 'reason', 'POST');
    add('历史', () => inspect(base + '/history', '核算历史'));
  } else if (ledger)
    action(
      '更正',
      'correct',
      '/correction',
      createFields.ledger + ' reason',
      'PUT',
      r,
    );
  else if (task) {
    add('历史', () => inspect(base + '/history', '修订历史'));
    if (r.reportId) {
      add('原文', () =>
        inspect(
          (r.reportType === 'DAILY' ? 'daily-report/' : 'period-report/') +
            r.reportId,
          '原文',
        ),
      );
      if (
        ['DRAFT', 'WITHDRAWN', 'RETURNED'].includes(r.status) &&
        r.employeeId === ownEmployee.value
      ) {
        const source =
          r.reportType === 'DAILY' ? 'daily-report' : 'period-report';
        add(
          '重新填报',
          () =>
            run(async () => {
              const doc = await call(source + '/' + r.reportId);
              if (
                doc.status !== 'DRAFT' ||
                doc.employeeId !== ownEmployee.value
              )
                throw Error('原报告已变化，请刷新');
              report(doc, false, source);
            }),
          permissions.value.includes(
            'hrbp:' +
              source +
              ':' +
              (source === 'daily-report' ? 'create' : 'write'),
          ),
        );
      }
      for (const [op, name] of [
        ['READ', '已阅'],
        ['COMMENT', '点评'],
        ['CONFIRM', '确认'],
        ['WITHDRAW', '撤回'],
        ['RETURN', '退回'],
      ] as const) {
        if (
          (op === 'WITHDRAW' && r.canWithdraw !== true) ||
          (op === 'RETURN' && r.canReturn !== true)
        )
          continue;
        if (
          !['WITHDRAW', 'RETURN'].includes(op) &&
          ['DRAFT', 'WITHDRAWN', 'RETURNED'].includes(r.status)
        )
          continue;
        add(
          name,
          () =>
            edit(
              name,
              base + '/actions',
              ['COMMENT', 'RETURN'].includes(op) ? 'comment' : '',
              {
                version: r.version,
                revision: r.revision,
                action: op,
                requestId: requestId(),
              },
            ),
          can(op.toLowerCase()) &&
            (op === 'WITHDRAW'
              ? r.employeeId === ownEmployee.value
              : r.employeeId !== ownEmployee.value),
        );
      }
    }
    if (['PENDING', 'DRAFT'].includes(r.status))
      add(
        '免交',
        () => edit('免交', 'report-exemptions', 'reason', { taskId: r.id }),
        permissions.value.includes('hrbp:report-policy:exempt'),
      );
  }
  return result;
}
function submitQuery() {
  page.value = 1;
  if (area === 'access') inspect('access/preview', '权限预览', conditions());
  else if (agg) summary('weekly');
  else run(load);
}
function editTaskPolicy(id = 0) {
  run(async () =>
    edit(
      '应交规则',
      'report-policy/' + id,
      'positionId reportType effectiveDate deadline dayOffset zoneId',
      id
        ? await call('report-policy/' + id)
        : { zoneId: 'Asia/Shanghai', dayOffset: 0, deadline: '18:00' },
      'PUT',
    ),
  );
}
function attach(e: Event) {
  const input = e.target as HTMLInputElement;
  const f = input.files?.[0];
  input.value = '';
  if (!f) return;
  run(async () => {
    const body = new FormData();
    body.append('file', f);
    const r = form.value;
    attachmentId.value = await call(
      'report-attachments?' +
        new URLSearchParams({
          reportId: r.id,
          reportType: reportingDaily.value ? 'DAILY' : r.reportType,
          revision: r.version,
        }),
      'POST',
      body,
    );
    message.success('上传完成，附件编号 ' + attachmentId.value);
  });
}
function print() {
  window.print();
}
</script>
<template>
  <main class="hrbp">
    <header>
      <h1>{{ titles[area] }}</h1>
      <span>公司 {{ currentCompany() }}</span
      ><button v-if="!permissions.length" @click="init">重新加载授权</button
      ><span v-if="busy">处理中…</span>
    </header>
    <p v-if="error && !title" role="alert">{{ error }}</p>
    <fieldset :disabled="busy" v-if="permissions.length">
      <div class="toolbar">
        <div v-if="area === 'employee'" class="tools" role="group" aria-label="按任职状态筛选">
          <button v-for="[status, label] in employeeTabs" :key="status"
            :aria-pressed="(query.employmentStatus || '') === status"
            :class="{ primary: (query.employmentStatus || '') === status }"
            @click="query.employmentStatus = status; submitQuery()">{{ label }}</button>
        </div>
        <Inputs
          v-else-if="filter && !queue"
          :keys="filter"
          :model="query"
          :period="period"
        />
        <button v-if="can(rule ? 'create' : 'query')" @click="submitQuery">
          {{ agg ? '周汇总' : area === 'access' ? '预览权限' : '查询' }}
        </button>
        <button
          v-if="
            createFields[area] &&
            can(
              rule || ledger
                ? 'create'
                : area === 'performance'
                  ? 'manage'
                  : 'write',
            )
          "
          class="primary"
          @click="create"
        >
          {{
            area === 'performance'
              ? '发起考核'
              : area === 'access'
                ? '配置权限'
                : '新增'
          }}
        </button>
        <template v-if="area === 'access'">
          <button
            v-if="can('query')"
            @click="inspect('access/field-policies', '字段策略')"
          >
            字段策略
          </button>
          <template v-if="can('write') && fullScope">
            <button
              @click="
                edit(
                  '配置字段策略',
                  'access/field-policies',
                  'fieldCode permission',
                  { permission: 'hrbp:field:' },
                  'PUT',
                )
              "
            >
              配置字段策略
            </button>
            <button
              @click="
                edit(
                  '批量替换直接授权',
                  'access/batch-grants',
                  'userIds permissions',
                  {},
                  'PUT',
                )
              "
            >
              批量授权
            </button>
          </template>
        </template>
        <button
          v-if="template && can('write') && fullScope"
          @click="
            edit(
              '绑定兼岗模板',
              'report-template/supplements',
              'employeeId mainId supplementId startDate endDate',
            )
          "
        >
          兼岗模板
        </button>
        <template v-if="task">
          <button
            v-if="can('read')"
            :disabled="!checked.length"
            @click="batchTask('batch-read')"
          >
            批量已阅
          </button>
          <button
            v-if="can('remind')"
            :disabled="!checked.length"
            @click="batchTask('remind')"
          >
            催交
          </button>
          <template v-if="permissions.includes('hrbp:report-policy:exempt')">
            <input
              type="number"
              placeholder="免交记录编号"
              v-model.number="exemptionId"
            />
            <button
              :disabled="!exemptionId"
              @click="
                edit(
                  '撤销免交',
                  'report-exemptions/' + exemptionId + '/revoke',
                  '',
                  {},
                  'PUT',
                )
              "
            >
              撤销免交
            </button>
          </template>
          <button
            v-if="permissions.includes('hrbp:dashboard:query')"
            @click="inspect('report-dashboard', '团队看板')"
          >
            团队看板
          </button>
          <template v-if="permissions.includes('hrbp:report-policy:update')">
            <button @click="editTaskPolicy()">新增应交规则</button>
            <input
              type="number"
              v-model.number="policyId"
              placeholder="规则编号"
            />
            <button :disabled="!policyId" @click="editTaskPolicy(policyId)">
              编辑规则
            </button>
            <button
              @click="
                edit('生成应交任务', 'report-tasks/generate', 'businessDate')
              "
            >
              生成任务
            </button>
          </template>
        </template>
        <template
          v-if="
            (daily || period) && permissions.includes('hrbp:report-file:read')
          "
        >
          <input
            type="number"
            placeholder="附件编号"
            v-model.number="attachmentId"
          />
          <button
            :disabled="!attachmentId"
            @click="
              run(async () => {
                await call(
                  'report-attachments/' + attachmentId,
                  'GET',
                  {},
                  true,
                );
              })
            "
          >
            下载附件
          </button>
        </template>
        <button
          v-if="agg && can('query')"
          @click="
            edit(
              '汇率确认',
              'aggregation/convert',
              'targetCurrency rates confirmed',
              { ...conditions(), targetCurrency: 'CNY' },
            )
          "
        >
          汇率确认
        </button>
        <button
          v-if="daily && can('query')"
          @click="inspect('daily-report/correction/page', '更正历史')"
        >
          更正历史
        </button>
        <template v-if="area === 'hr-event' && query.type">
          <button v-if="can('configure')" @click="policy">办理规则</button>
          <button
            v-if="can('query')"
            @click="
              inspect(
                'hr-event/print-template/' + query.type + '/versions',
                '版式历史',
              )
            "
          >
            版式历史
          </button>
          <button
            v-if="can('configure')"
            @click="
              edit(
                '发布打印版式',
                'hr-event/print-template/' + query.type + '/versions',
                'title printFields',
                { printFields: ['empNo', 'name', 'effectiveDate', 'reason'] },
              )
            "
          >
            发布版式
          </button>
        </template>
        <button
          v-if="daily && can('query')"
          @click="
            inspect('me/report-context', '本人岗位与应报店铺', conditions())
          "
        >
          本人任职
        </button>
        <button
          v-if="template && can('query')"
          @click="inspect('report-template/metrics', '已发布指标及口径版本')"
        >
          指标口径
        </button>
        <button
          v-if="template && can('write')"
          @click="inspect('report-template/examples', '模板样例')"
        >
          岗位样例
        </button>
        <button
          v-if="
            ((daily && can('create')) || (period && can('write'))) && !queue
          "
          class="primary"
          @click="openReport"
        >
          开始填报
        </button>
        <button
          v-if="daily && can('correct-approve')"
          @click="
            queue = !queue;
            rows = [];
            submitQuery();
          "
        >
          {{ queue ? '返回日报' : '待审核更正' }}
        </button>
        <template v-if="agg">
          <button v-if="can('query')" @click="summary('monthly')">
            月汇总
          </button>
          <button
            v-if="can('export')"
            class="primary"
            @click="
              run(async () => {
                await call('aggregation/export', 'POST', conditions(), true);
              })
            "
          >
            导出 Excel
          </button>
        </template>
        <template v-if="ledger">
          <template v-if="can('profit') && fullScope">
            <button
              :disabled="!query.period"
              @click="
                inspect('ledger/profit-snapshots', '历史利润快照', {
                  period: query.period,
                })
              "
            >
              历史快照
            </button>
            <button
              v-if="can('config')"
              :disabled="!query.period"
              @click="
                edit(
                  '生成利润快照',
                  'ledger/profit-snapshots',
                  'period shopId teamId',
                  conditions(),
                )
              "
            >
              生成快照
            </button>
          </template>
          <button
            v-if="can('profit')"
            @click="inspect('ledger/profit-summary', '利润明细', conditions())"
          >
            利润汇总
          </button>
          <button v-if="can('config')" @click="configure">财务配置</button>
          <template v-if="can('import')"
            ><button
              @click="
                run(async () => {
                  await call('ledger/template/download', 'GET', {}, true);
                })
              "
            >
              下载模板</button
            ><label
              >导入预览<input
                type="file"
                accept=".xlsx"
                @change="upload" /></label
          ></template>
        </template>
      </div>
      <section v-if="agg" class="metrics">
        <div v-for="(v, k) in metrics" :key="k">
          {{ k }}<RecordView :value="v" />
        </div>
      </section>
      <details v-if="task && permissions.includes('hrbp:target:query')">
        <summary>目标与环比复盘</summary>
        <div class="toolbar">
          <Inputs keys="employeeId startDate endDate" :model="reviewRange" />
          <button
            v-if="permissions.includes('hrbp:aggregation:query')"
            @click="inspect('metric-targets/review', '目标复盘', reviewRange)"
          >
            查看复盘
          </button>
          <input
            type="number"
            v-model.number="targetId"
            placeholder="目标编号"
          />
          <button
            :disabled="!targetId"
            @click="inspect('metric-targets/' + targetId, '目标详情')"
          >
            查看目标
          </button>
          <template v-if="permissions.includes('hrbp:target:update')">
            <button @click="editTarget()">新增目标</button>
            <button :disabled="!targetId" @click="editTarget(targetId)">
              修订目标
            </button>
          </template>
        </div>
      </details>
      <p v-if="summaryOnly">当前权限仅可查看汇总指标。</p>
      <div class="scroll" v-else-if="area !== 'access'">
        <table>
          <thead>
            <tr>
              <th v-if="task">选择</th>
              <th>编号</th>
              <th v-for="k in cols" :key="k">{{ labels[k] || k }}</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <template v-for="(r, i) in rows" :key="r.id ?? i">
            <tr v-if="template && (!i || rows[i - 1]?.positionId !== r.positionId ||
                rows[i - 1]?.reportType !== r.reportType)">
              <th :colspan="cols.length + 2" scope="rowgroup">
                岗位 {{ r.positionId }} · {{ words[r.reportType] || r.reportType }}
              </th>
            </tr>
            <tr>
              <td v-if="task">
                <input
                  type="checkbox"
                  :aria-label="'选择任务 ' + r.id"
                  :value="r.id"
                  v-model="checked"
                />
              </td>
              <td>{{ r.id ?? i + 1 }}</td>
              <td v-for="k in cols" :key="k">
                <RecordView
                  v-if="typeof r[k] === 'object'"
                  :value="r[k]"
                /><template v-else>{{
                  k === 'employmentStatus' && r[k] === 'PENDING'
                    ? '待入职'
                    : (words[r[k]] ?? r[k] ?? '—')
                }}</template>
              </td>
              <td>
                <div class="tools">
                  <button v-for="a in actions(r)" :key="a.text" @click="a.fn">
                    {{ a.text }}
                  </button>
                </div>
              </td>
            </tr>
            </template>
          </tbody>
        </table>
        <p v-if="!busy && !rows.length">当前范围暂无记录</p>
      </div>
      <footer v-if="total > 15">
        <button
          :disabled="page <= 1"
          @click="
            page--;
            run(load);
          "
        >
          上一页</button
        >{{ page }} / {{ Math.ceil(total / 15)
        }}<button
          :disabled="page * 15 >= total"
          @click="
            page++;
            run(load);
          "
        >
          下一页
        </button>
      </footer>
    </fieldset>
    <div v-if="title" class="mask">
      <form @submit.prevent="save()" @input="edited.add(owner)">
        <header>
          <h2>{{ title }}</h2>
          <button type="button" :disabled="busy" @click="close">关闭</button>
        </header>
        <fieldset :disabled="busy">
          <div v-if="title === '模板样例'">
            <button
              type="button"
              v-for="(example, i) in details"
              :key="i"
              @click="
                edit(
                  '复制样例',
                  'report-template',
                  createFields[area]!,
                  example,
                )
              "
            >
              {{ example.name }} · {{ words[example.reportType] }}
            </button>
          </div>
          <div v-else-if="title === '历史利润快照'">
            <button
              v-for="snapshot in details.list ?? details"
              type="button"
              :key="snapshot.id"
              @click="
                inspect(
                  'ledger/profit-snapshots/' + snapshot.id,
                  '利润快照明细',
                )
              "
            >
              查看快照 #{{ snapshot.id }} {{ snapshot.confirmedAt }} · 口径
              {{ snapshot.configId }}
            </button>
            <p v-if="!(details.list ?? details).length">此月份暂无利润快照</p>
          </div>
          <div v-else-if="title === '字段策略'">
            <p v-if="!details.length">尚未配置字段策略</p>
            <div v-for="ruleRow in details" :key="ruleRow.fieldCode">
              <RecordView :value="ruleRow" />
              <button
                type="button"
                v-if="can('write') && fullScope"
                @click="
                  edit(
                    '配置字段策略',
                    'access/field-policies',
                    'fieldCode permission',
                    ruleRow,
                    'PUT',
                  )
                "
              >
                编辑策略
              </button>
            </div>
          </div>
          <TemplatePreview v-else-if="template && title === '发布' && details?.fields"
            :fields="details.fields" />
          <template v-else-if="title === '员工档案详情' && details">
            <RecordView :value="details.profile" />
            <DirectoryTimeline caption="任职历史" :entries="details.employmentHistory ?? []" />
            <DirectoryTimeline caption="负责店铺" :entries="details.shops" />
          </template>
          <DirectoryTimeline v-else-if="['任职历史', '负责店铺', '交接历史'].includes(title) && Array.isArray(details)"
            :caption="title" :entries="details" />
          <RecordView v-else-if="details != null" :value="details" />
          <button v-if="title === '打印快照'" type="button" @click="print">
            打印
          </button>
          <template v-if="mode !== 'view'">
            <p v-if="rule && keys.includes('items')">
              提交率指标可填
              SUBMISSION_RATE:DAILY、SUBMISSION_RATE:WEEKLY、SUBMISSION_RATE:MONTHLY。目标完成率填
              TARGET_RATE:指标标识。结果按百分数取值，允许超额，未确认时留空。
            </p>
            <p
              v-if="area === 'employee' && form.employmentStatus === 'PENDING'"
            >
              待入职先建档，须在人事事项中办理入职并生效后才能正式任职。
            </p>
            <p v-if="task && ['WITHDRAW', 'RETURN'].includes(form.action)">
              原报告将恢复为草稿，员工可从原汇报页面继续填报。退回必须填写意见。
            </p>
            <p v-if="area === 'accounts' && path.endsWith('/reset')">
              此操作将停用专属账号，须重新邀请激活。不会生成可见密码。
            </p>
            <details v-if="template && keys.includes('fields') && form.fields?.length">
              <summary>预览填报效果</summary>
              <TemplatePreview :fields="form.fields" />
            </details>
            <Inputs
              :model="form"
              :keys="keys"
              :employee-create="area === 'employee'"
              :event-form="area === 'hr-event'"
            />
            <label
              v-if="
                mode === 'report' &&
                permissions.includes('hrbp:report-file:upload')
              "
              >附件（最多 5 MB）<input type="file" @change="attach"
            /></label>
            <template v-if="mode === 'report' || mode === 'correct'">
              <p>
                {{ form.businessDate || form.periodStart }}
                {{ form.periodEnd }} · {{ form.template?.name }}
              </p>
              <RecordView
                v-if="!reportingDaily"
                :value="form.metrics ?? form.snapshot" />
              <template v-else>
                <ReportFields
                  :fields="form.template.fields"
                  :model="form.personalFields"
                  scope="PERSONAL"
                />
                <fieldset v-for="shop in form.shops" :key="shop.shopId">
                  <legend>{{ shop.name || shop.shopId }}</legend>
                  <ReportFields
                    :fields="form.template.fields"
                    :model="shop.fields"
                    scope="SHOP"
                  />
                </fieldset> </template
            ></template>
            <fieldset
              v-for="r in mode === 'import' ? form.rows : []"
              :key="r.rowNo"
            >
              <legend>
                第 {{ r.rowNo }} 行 · {{ r.status }} {{ r.message }}
              </legend>
              <RecordView :value="r.data" /><select v-model="r.action">
                <option value="SKIP">跳过</option>
                <option value="CORRECT">更正</option>
                <option value="ADD">新增</option>
              </select>
              <template v-if="r.action === 'CORRECT'"
                ><input
                  v-model.number="r.targetId"
                  type="number"
                  placeholder="原记录 ID"
                  required /><input
                  v-model="r.reason"
                  placeholder="更正原因"
                  required
              /></template>
            </fieldset>
            <p v-if="!keys && mode === 'edit'">确认执行此操作？</p>
            <footer>
              <button
                v-if="mode === 'report'"
                type="button"
                @click="save(true)"
              >
                保存草稿
              </button>
              <button
                v-if="
                  mode !== 'report' ||
                  !reportingDaily ||
                  permissions.includes('hrbp:daily-report:submit')
                "
                class="primary"
                type="submit"
              >
                {{ mode === 'report' ? '正式提交' : '确认' }}
              </button>
            </footer>
          </template>
        </fieldset>
        <p v-if="error" role="alert">{{ error }}</p>
      </form>
    </div>
  </main>
</template>
<style scoped>
.hrbp {
  margin: 20px;
  background: hsl(var(--card));
  padding: 24px;
  border-radius: 12px;
  font-size: 14px;
}
header,
footer,
.toolbar,
.tools,
.metrics {
  display: flex;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
}
header {
  justify-content: space-between;
  border-bottom: 1px solid #8194ad33;
  padding-bottom: 16px;
}
h1,
h2 {
  font-weight: 600;
  font-size: 20px;
  margin: 0;
}
.toolbar {
  margin: 22px 0;
  align-items: end;
}
.tools {
  gap: 6px;
  min-width: 110px;
}
.metrics > div {
  background: #20977512;
  padding: 16px;
  border-radius: 8px;
  margin-bottom: 12px;
}
.scroll {
  overflow: auto;
}
table {
  width: 100%;
  text-align: left;
}
th {
  background: #859ab815;
  font-weight: 500;
}
th,
td {
  padding: 12px;
  white-space: nowrap;
  border-bottom: 1px solid #8194ad33;
}
.hrbp :deep(button) {
  border: 1px solid #8697a85c;
  border-radius: 6px;
  padding: 7px 14px;
  cursor: pointer;
}
.tools button {
  padding: 2px;
  border: none;
  color: #188878;
}
.hrbp :deep(button:hover) {
  border-color: #188878;
}
button.primary {
  background: #147968;
  color: white;
}
fieldset:disabled,
button:disabled {
  opacity: 0.65;
  cursor: wait;
}
.mask {
  position: fixed;
  inset: 0;
  z-index: 1100;
  background: #17273566;
  display: grid;
  justify-content: end;
}
form {
  padding: 24px;
  width: min(760px, 100vw);
  height: 100dvh;
  overflow: auto;
  background: hsl(var(--card));
}
.hrbp :deep(.inputs) {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
  gap: 12px;
}
.hrbp :deep(.wide) {
  grid-column: 1/-1;
}
.hrbp :deep(label) {
  display: grid;
  gap: 6px;
}
.hrbp :deep(input),
.hrbp :deep(select),
.hrbp :deep(textarea) {
  padding: 7px;
  border: 1px solid #8697a85c;
  border-radius: 5px;
  background: hsl(var(--card));
  min-width: 0;
}
form :deep(fieldset) {
  margin: 15px 0;
  min-width: 0;
}
form :deep(legend) {
  font-weight: 600;
  margin-bottom: 10px;
  color: #188878;
}
footer {
  justify-content: flex-end;
  margin-top: 20px;
}
p {
  padding: 16px 0;
  color: #8795a5;
}
[role='alert'] {
  color: #bd3737;
}
@media print {
  .hrbp > *:not(.mask),
  .mask button {
    display: none;
  }
  .mask,
  form {
    position: static;
    width: 100%;
    height: auto;
    overflow: visible;
    display: block;
  }
}
</style>
