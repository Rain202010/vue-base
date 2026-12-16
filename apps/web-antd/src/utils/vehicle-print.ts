import type { VehicleReservationApi } from '#/api/vehicle/reservation';
import type { VisitorReservationApi } from '#/api/vehicle/visitor';

import { formatDateTime } from '@vben/utils';

import { maskIdCard, maskPhone } from './data-mask';

export type PrintTemplateType = 'vehicle' | 'visitor';
export type PrintPaperSize = '80mm' | 'A4' | 'A5';

export interface PrintFieldDefinition {
  key: string;
  label: string;
}

export interface VehiclePrintTemplate {
  columns: 1 | 2;
  fields: string[];
  fontSize: number;
  footer: string;
  /**
   * @deprecated 纸张方向由打印对话框中的用户选择决定，页面不做声明也不参与排版；
   * 此字段仅为兼容已保存的旧模板保留。
   */
  orientation: 'landscape' | 'portrait';
  paperSize: PrintPaperSize;
  showBorder: boolean;
  showPrintTime: boolean;
  showSignature: boolean;
  subtitle: string;
  title: string;
}

const STORAGE_PREFIX = 'vehicle-print-template:';
const DATE_TIME_FIELDS = new Set([
  'approveTime',
  'createTime',
  'estimatedArrivalTime',
]);

/**
 * 纸张物理尺寸与页边距（宽高为纵向时的尺寸，80mm 热敏纸只有宽度、高度由驱动决定）。
 * 版面按纸张短边可用宽度排版，打印时只要缩放为 100%，就不会被驱动二次缩放。
 */
const PAPER_CONFIG: Record<
  PrintPaperSize,
  {
    heightMm?: number;
    label: string;
    marginMm: number;
    widthMm: number;
  }
> = {
  A4: { heightMm: 297, label: 'A4', marginMm: 8, widthMm: 210 },
  A5: { heightMm: 210, label: 'A5', marginMm: 0, widthMm: 148 },
  '80mm': { label: '80mm热敏纸', marginMm: 3, widthMm: 80 },
};

/** A4 竖版内容区宽度，作为版面缩放的基准 */
const DESIGN_WIDTH_MM = 194;

export const vehiclePrintFields: PrintFieldDefinition[] = [
  { key: 'id', label: '预约编号' },
  { key: 'plateNumber', label: '车牌号' },
  { key: 'driverName', label: '司机姓名' },
  { key: 'phone', label: '联系电话' },
  { key: 'purpose', label: '车辆用途' },
  { key: 'estimatedArrivalTime', label: '预计进场时间' },
  { key: 'approveDeptName', label: '审批部门' },
  { key: 'approveTime', label: '审批时间' },
  { key: 'approveRemark', label: '审批意见' },
  { key: 'createTime', label: '申请时间' },
];

export const visitorPrintFields: PrintFieldDefinition[] = [
  { key: 'id', label: '预约编号' },
  { key: 'name', label: '访客姓名' },
  { key: 'phone', label: '联系电话' },
  { key: 'idCard', label: '身份证号' },
  { key: 'visitDeptName', label: '拜访部门' },
  { key: 'reason', label: '来访事由' },
  { key: 'visitCompany', label: '来访单位' },
  { key: 'companions', label: '随访人员' },
  { key: 'createTime', label: '预约时间' },
];

const defaultTemplates: Record<PrintTemplateType, VehiclePrintTemplate> = {
  vehicle: {
    columns: 2,
    fields: vehiclePrintFields.map((field) => field.key),
    fontSize: 14,
    footer: '请遵守厂区车辆管理规定，服从门卫指引。',
    orientation: 'portrait',
    paperSize: 'A5',
    showBorder: true,
    showPrintTime: true,
    showSignature: true,
    subtitle: '车辆入场凭证',
    title: '车辆预约申请单',
  },
  visitor: {
    columns: 1,
    fields: visitorPrintFields.map((field) => field.key),
    fontSize: 14,
    footer: '本单仅限本人当次来访使用，离场时请配合门卫登记。',
    orientation: 'portrait',
    paperSize: 'A5',
    showBorder: true,
    showPrintTime: true,
    showSignature: false,
    subtitle: '临时来访凭证',
    title: '访客单',
  },
};

export function getDefaultPrintTemplate(type: PrintTemplateType) {
  return structuredClone(defaultTemplates[type]);
}

export function getPrintTemplate(type: PrintTemplateType) {
  const defaults = getDefaultPrintTemplate(type);
  try {
    const saved = localStorage.getItem(`${STORAGE_PREFIX}${type}`);
    if (!saved) return defaults;
    return { ...defaults, ...JSON.parse(saved) } as VehiclePrintTemplate;
  } catch {
    return defaults;
  }
}

export function savePrintTemplate(
  type: PrintTemplateType,
  template: VehiclePrintTemplate,
) {
  localStorage.setItem(`${STORAGE_PREFIX}${type}`, JSON.stringify(template));
}

export function resetPrintTemplate(type: PrintTemplateType) {
  const template = getDefaultPrintTemplate(type);
  savePrintTemplate(type, template);
  return template;
}

function escapeHtml(value: unknown) {
  return String(value ?? '-')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function formatPrintValue(key: string, row: Record<string, unknown>) {
  if (key === 'idCard') return maskIdCard(row[key] as string);
  if (key === 'phone') return maskPhone(row[key] as string);
  if (key === 'companions') {
    return Array.isArray(row[key]) && row[key].length > 0
      ? row[key].join('、')
      : '-';
  }
  if (DATE_TIME_FIELDS.has(key)) {
    return row[key] ? formatDateTime(row[key] as number | string) : '-';
  }
  return row[key] || '-';
}

export function printReservation(
  type: PrintTemplateType,
  source:
    | VehicleReservationApi.VehicleReservation
    | VisitorReservationApi.VisitorReservation,
) {
  const row = source as unknown as Record<string, unknown>;
  const value = (key: string) => escapeHtml(formatPrintValue(key, row));
  const blank = '<span class="handwrite-space">&nbsp;</span>';
  const registrationTime = escapeHtml(
    row.createTime
      ? formatDateTime(row.createTime as number | string)
      : new Date().toLocaleString('zh-CN', { hour12: false }),
  );
  const visitorNames =
    type === 'visitor'
      ? [row.name, ...(Array.isArray(row.companions) ? row.companions : [])]
          .filter(Boolean)
          .slice(0, 6)
      : [];
  const visitorRows = Array.from({ length: 6 }, (_, index) => {
    let rightCells = '';
    switch (index) {
      case 0: {
        rightCells = `<th>受访人</th><td class="generated">${blank}</td>`;
        break;
      }
      case 1: {
        rightCells = `<th>事由</th><td>${value('reason')}</td>`;
        break;
      }
      case 2: {
        rightCells = `<th rowspan="3">受访人签名</th><td rowspan="3">${blank}</td>`;
        break;
      }
      case 5: {
        rightCells = `<th rowspan="2">门卫签名</th><td rowspan="2">${blank}</td>`;
        break;
      }
    }
    return `<tr>
      ${index === 0 ? '<th rowspan="6">访客姓名</th>' : ''}
      <td class="generated">${escapeHtml(visitorNames[index] ?? '')}</td>
      ${index === 0 ? '<th rowspan="6">身份证号码</th>' : ''}
      <td class="generated">${index === 0 ? value('idCard') : ''}</td>
      ${rightCells}
    </tr>`;
  }).join('');
  const visitorCount = Math.max(1, visitorNames.length);
  const formHtml =
    type === 'vehicle'
      ? `<h1>滕州东方钢帘线有限公司物流车辆登记单</h1>
      <div class="registration-time"><span>登记时间：</span><span>${registrationTime}</span></div>
      <table class="registration-form four-column">
        <colgroup><col class="label-col"><col class="value-col"><col class="label-col"><col class="value-col"></colgroup>
        <tr class="section"><th colspan="2">车辆信息</th><th colspan="2">业务部门信息</th></tr>
        <tr><th>司机姓名</th><td class="generated">${value('driverName')}</td><th>对接部门</th><td class="generated">${value('approveDeptName')}</td></tr>
        <tr><th>车牌号</th><td class="generated">${value('plateNumber')}</td><th rowspan="2">对接内容</th><td rowspan="2">${blank}</td></tr>
        <tr><th>联系电话</th><td class="generated">${value('phone')}</td></tr>
        <tr><th>进厂事由</th><td class="generated">${value('purpose')}</td><th rowspan="2">业务对接人<br>签名</th><td rowspan="2">${blank}</td></tr>
        <tr><th>发证号</th><td>${blank}</td></tr>
        <tr><th>门卫签名</th><td>${blank}</td><th>出厂时间</th><td>${blank}</td></tr>
        <tr class="notes"><th>备　注</th><td colspan="3">${blank}</td></tr>
      </table>
      <div class="safety-notice">提示：　1.厂区全域严禁吸烟，吸烟仅可至指定吸烟点，违者按厂规处罚；<br>
      　　　　2.车辆进厂限速 5km/h，按指定路线行驶、定点停放，禁止随意停靠；<br>
      　　　　3.进厂车辆货物不得私自装卸，须经对接部门确认后方可作业。</div>`
      : `<h1>滕州东方钢帘线有限公司访客登记单</h1>
      <div class="registration-time"><span>登记时间：</span><span>${registrationTime}</span></div>
      <table class="registration-form visitor-form">
        <colgroup><col><col><col><col><col><col></colgroup>
        <tr class="section"><th colspan="4">来客信息</th><th colspan="2">访问信息</th></tr>
        <tr><th>来访单位</th><td colspan="3" class="generated">${value('visitCompany') === '-' ? blank : value('visitCompany')}</td><th>到访部门</th><td class="generated">${value('visitDeptName')}</td></tr>
        ${visitorRows}
        <tr><th>手机号码</th><td colspan="3" class="generated">${value('phone')}</td></tr>
        <tr><th>来访人数</th><td class="generated">${visitorCount}</td><th>发证号</th><td>${blank}</td><th>出厂时间</th><td>${blank}</td></tr>
        <tr class="notes"><th>备　注</th><td colspan="5">${blank}</td></tr>
      </table>
      <div class="safety-notice">厂区内禁止吸烟，吸烟请至吸烟点。</div>`;
  const isQqBrowser = /QQBrowser|\bQQ\//i.test(navigator.userAgent);

  const template = getPrintTemplate(type);
  const paper = PAPER_CONFIG[template.paperSize];
  /*
   * 版面按纸张「短边」（纵向）可用宽度排版。
   * 对于 A5 等小纸，@page margin 设为 0（避免与打印机硬件边距叠加导致裁切），
   * 改用 body padding 提供视觉边距。
   */
  const shortSideMm = Math.min(paper.widthMm, paper.heightMm ?? paper.widthMm);
  // body padding（mm），用于 marginMm=0 时的视觉边距
  const bodyPaddingMm = paper.marginMm === 0 ? 5 : 0;
  const contentWidthMm = shortSideMm - paper.marginMm * 2 - bodyPaddingMm * 2;
  const contentWidth = `${contentWidthMm}mm`;
  // 打印图高度上限 = 纸张短边可用高度（纵向时大于内容自然高度不生效，横向时保证单页完整）
  const snapshotMaxHeight = paper.heightMm
    ? `min(100vh, ${contentWidthMm}mm)`
    : '100vh';
  /*
   * 按可用宽度等比缩放字号和宽度尺寸，保持 A4 版式比例。
   * 行高单独放大（heightScale），让内容在纵向填满小纸页面。
   */
  const layoutScale = Math.min(
    1,
    Math.max(0.6, contentWidthMm / DESIGN_WIDTH_MM),
  );
  // 小纸纵向填充因子：行高最多放大 1.45 倍填满页面
  const isSmallPaper = paper.widthMm < 180;
  const heightScale = isSmallPaper
    ? Math.min(1.45, 210 / (layoutScale * 240))
    : 1;
  const fs = (base: number) => `${(base * layoutScale).toFixed(1)}px`;
  const mm = (base: number) => `${(base * layoutScale).toFixed(2)}mm`;
  const mh = (base: number) => `${(base * layoutScale * heightScale).toFixed(2)}mm`;
  const pageRule =
    paper.marginMm === 0
      ? `size: ${paper.label} portrait; margin: 0;`
      : `margin: ${paper.marginMm}mm;`;
  const bodyPadding =
    bodyPaddingMm > 0 ? `padding: ${bodyPaddingMm}mm;` : '';
  const baseHint = `纸张：${paper.label} · 请在打印对话框中选择纸张与方向，缩放请设为 100%（实际大小）`;

  // QQ 浏览器的打印预览在窗口尚未完成布局或预览窗口被自动关闭时可能假死。
  // 独立预览页始终保留手动打印入口，QQ 浏览器不自动唤起系统打印框。
  const printWindow = window.open('', '_blank', 'popup,width=900,height=720');
  if (!printWindow) throw new Error('打印窗口被浏览器拦截，请允许本站打开弹窗');
  const printDocument = printWindow.document;
  printDocument.open();
  printDocument.write(`<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"><title>${type === 'vehicle' ? '物流车辆登记单' : '访客登记单'}</title>
  <style>
    @page { ${pageRule} }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; color: #111; background: #fff; font-family: "Microsoft YaHei", "PingFang SC", sans-serif; }
    body { width: 100%; ${bodyPadding} font-size: ${fs(18)}; line-height: 1.45; }
    .print-toolbar { position: fixed; z-index: 10; top: 12px; right: 12px; display: flex; align-items: center; gap: 8px; padding: 8px; border: 1px solid #ddd; border-radius: 6px; background: #fff; box-shadow: 0 2px 10px rgb(0 0 0 / 12%); }
    .print-toolbar button { min-width: 76px; padding: 7px 12px; border: 1px solid #1677ff; border-radius: 5px; color: #fff; background: #1677ff; cursor: pointer; }
    .print-toolbar .close-button { border-color: #d9d9d9; color: #333; background: #fff; }
    .print-hint { max-width: 340px; color: #666; font-size: 12px; line-height: 1.4; }
    h1 { margin: ${mh(2)} 0 ${mh(5)}; text-align: center; font-size: ${fs(30)}; font-weight: 700; letter-spacing: 1px; }
    .registration-time { display: flex; gap: 8px; align-items: center; height: ${mh(8)}; padding: 0 ${mm(7)}; font-size: ${fs(19)}; }
    .registration-form { width: 100%; border-collapse: collapse; table-layout: fixed; border: 2px solid #111; }
    .registration-form th, .registration-form td { height: ${mh(11)}; padding: ${mh(1.5)} ${mm(3)}; border: 1px solid #111; text-align: center; vertical-align: middle; overflow-wrap: anywhere; font-weight: 400; }
    .registration-form .section th { height: ${mh(11)}; background: #d9d9d9; font-size: ${fs(20)}; font-weight: 600; }
    .four-column .label-col { width: 18%; }
    .four-column .value-col { width: 32%; }
    .visitor-form col:nth-child(1), .visitor-form col:nth-child(3), .visitor-form col:nth-child(5) { width: 15%; }
    .visitor-form col:nth-child(2) { width: 14%; }
    .visitor-form col:nth-child(4) { width: 26%; }
    .visitor-form col:nth-child(6) { width: 15%; }
    .visitor-form tr:nth-child(n+3):nth-child(-n+8) td { height: ${mh(9)}; }
    .generated { color: #f00; }
    .handwrite-space { display: inline-block; min-height: ${mh(7)}; min-width: ${mm(20)}; }
    .notes th, .notes td { height: ${mh(12)}; }
    .safety-notice { padding: ${mh(2)} ${mm(4)} 0; font-size: ${fs(17)}; line-height: 1.5; }
    /* 内容区宽度按纸张可用宽度限制，屏幕预览、截图与打印三者尺寸一致 */
    #print-content { width: 100%; max-width: ${contentWidth}; margin: 0 auto; }
    .print-snapshot { display: none; width: 100%; max-width: 100%; height: auto; }
    @media print {
      html, body, body * {
        color: #111 !important;
        -webkit-text-fill-color: #111 !important;
        opacity: 1 !important;
        visibility: visible !important;
      }
      html, body {
        width: 100% !important;
        margin: 0 !important;
        print-color-adjust: exact;
        -webkit-print-color-adjust: exact;
      }
      /* 打印时内容宽度严格约束在 100% 内，防止右侧裁切 */
      #print-content { width: 100% !important; max-width: 100% !important; margin: 0 auto !important; overflow: hidden !important; }
      .generated {
        color: #f00 !important;
        -webkit-text-fill-color: #f00 !important;
      }
      body.snapshot-ready #print-content { display: none !important; }
      body.snapshot-ready .print-snapshot {
        display: block !important;
        width: auto !important;
        height: auto !important;
        max-width: 100% !important;
        /* 高度上限来自纸张配置的毫米值（不依赖 100vh，其在打印对话框中可能解析为预览窗口高度）：
           纵向时大于内容自然高度不生效，横向时保证整单缩进一页、不被裁切 */
        max-height: ${snapshotMaxHeight} !important;
        margin: 0 auto !important;
      }
      .print-toolbar { display: none !important; }
    }
  </style></head><body>
    <div class="print-toolbar">
      <span class="print-hint" id="print-hint">${baseHint}</span>
      <button id="print-button" type="button">开始打印</button>
      <button id="close-button" class="close-button" type="button">关闭</button>
    </div>
    <main id="print-content">${formHtml}</main>
    <img id="print-snapshot" class="print-snapshot" alt="打印内容" />
  </body></html>`);
  printDocument.close();

  const printButton =
    printDocument.querySelector<HTMLButtonElement>('#print-button');
  const closeButton =
    printDocument.querySelector<HTMLButtonElement>('#close-button');
  const printHint = printDocument.querySelector<HTMLElement>('#print-hint');
  const printContent =
    printDocument.querySelector<HTMLElement>('#print-content');
  const printSnapshot =
    printDocument.querySelector<HTMLImageElement>('#print-snapshot');
  let snapshotPromise: Promise<void> | undefined;
  const prepareSnapshot = () => {
    snapshotPromise ??= (async () => {
      if (!printContent || !printSnapshot) return;
      if (printHint) printHint.textContent = '正在生成打印内容…';
      await printDocument.fonts?.ready;
      const { default: html2canvas } = await import('html2canvas');
      const canvas = await html2canvas(printContent, {
        backgroundColor: '#fff',
        logging: false,
        // 内容区已按纸张实际宽度收窄，提高倍率以保证打印清晰度
        scale: 3,
        useCORS: true,
      });
      await new Promise<void>((resolve, reject) => {
        printSnapshot.addEventListener('load', () => resolve(), { once: true });
        printSnapshot.addEventListener(
          'error',
          () => reject(new Error('打印图片生成失败')),
          { once: true },
        );
        printSnapshot.src = canvas.toDataURL('image/png');
      });
      printDocument.body.classList.add('snapshot-ready');
      if (printHint) printHint.textContent = baseHint;
    })();
    return snapshotPromise;
  };
  const startPrint = async () => {
    try {
      await prepareSnapshot();
    } catch {
      if (printHint) printHint.textContent = '图片生成失败，将使用普通打印';
    }
    printWindow.focus();
    printWindow.print();
  };
  printButton?.addEventListener('click', () => void startPrint());
  closeButton?.addEventListener('click', () => printWindow.close());

  if (isQqBrowser) {
    if (printHint) printHint.textContent = `页面加载完成后点击「开始打印」 · ${baseHint}`;
    return;
  }

  const triggerPrintWhenReady = async () => {
    await printDocument.fonts?.ready;
    printWindow.requestAnimationFrame(() => {
      printWindow.requestAnimationFrame(() => void startPrint());
    });
  };
  if (printDocument.readyState === 'complete') {
    void triggerPrintWhenReady();
  } else {
    printWindow.addEventListener('load', triggerPrintWhenReady, { once: true });
  }
}
