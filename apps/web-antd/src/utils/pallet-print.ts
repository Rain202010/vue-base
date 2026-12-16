import printLogoUrl from '#/assets/pallet/zhongjin-cloud-warehouse.jpg';

import { mergePassItems } from './pallet-pass';

export type PalletPrintType =
  | 'order'
  | 'pass'
  | 'stock-in'
  | 'stock-out'
  | 'stock-record';

export interface PalletPrintTemplate {
  footer: string;
  fontSize: number;
  orientation: 'landscape' | 'portrait';
  paperSize: 'A4' | 'A5';
  showBorder: boolean;
  showPrintTime: boolean;
  showSignature: boolean;
  subtitle: string;
  title: string;
}

export interface PalletPrintDocument {
  additionalTables?: Array<{
    columns: Array<{ key: string; label: string }>;
    items: Array<Record<string, unknown>>;
    title: string;
  }>;
  columns: Array<{ key: string; label: string }>;
  filename: string;
  hideDetailTable?: boolean;
  items: Array<Record<string, unknown>>;
  meta: Array<{ label: string; value: unknown }>;
  title?: string;
  orderGoods?: {
    hasGoods: boolean;
    ownPalletQuantity: number;
    outboundTotal: number;
  };
  signatures?: Array<{ label: string; value?: unknown }>;
}

export function goodsDisplay(data: any) {
  const hasGoods = data.hasGoods === true || Number(data.hasGoods) === 1;
  if (!hasGoods) return '无';
  const quantity = (data.productItems || []).reduce(
    (total: number, item: any) => total + (Number(item.quantity) || 0),
    0,
  );
  return quantity;
}

function goodsPrintDisplay(data: any) {
  const hasGoods = data.hasGoods === true || Number(data.hasGoods) === 1;
  if (!hasGoods) return '无';
  return (data.productItems || [])
    .map((item: any) => {
      const productName = String(item.productName || '原车卡板').trim();
      return `${productName} ${Number(item.quantity) || 0}`;
    })
    .join('、');
}

function ownPalletQuantity(data: any) {
  if (!(data.hasGoods === true || Number(data.hasGoods) === 1)) return 0;
  return (data.productItems || []).reduce(
    (total: number, item: any) => total + (Number(item.quantity) || 0),
    0,
  );
}

export function createOrderPrintDocument(data: any): PalletPrintDocument {
  const operatorName =
    data.handlerName ||
    data.operatorName ||
    data.createUserName ||
    data.creatorName ||
    '';
  const departmentName =
    data.deptName || data.departmentName || data.handlerDeptName || '';
  const items = mergePassItems(data).map((item) => ({
    ...item,
    inboundQuantity: item.inboundQuantity === '—' ? 0 : item.inboundQuantity,
    outboundQuantity: item.outboundQuantity === '—' ? 0 : item.outboundQuantity,
  }));
  const originalQuantity = ownPalletQuantity(data);
  return {
    filename: `放行条-${data.no}`,
    meta: [
      { label: '开单编号', value: data.no },
      { label: '车牌号', value: '\u00A0' },
      { label: '货主', value: data.ownerName },
      { label: '工厂', value: data.factoryName },
      { label: '录单时间', value: data.orderTime },
      { label: '是否有货出仓', value: goodsPrintDisplay(data) },
    ],
    columns: [
      { key: 'palletName', label: '卡板名称' },
      { key: 'inboundQuantity', label: '入库数量' },
      { key: 'outboundQuantity', label: '出库数量' },
    ],
    items,
    orderGoods: {
      hasGoods: data.hasGoods === true || Number(data.hasGoods) === 1,
      ownPalletQuantity: originalQuantity,
      outboundTotal:
        items.reduce(
          (total, item) => total + (Number(item.outboundQuantity) || 0),
          0,
        ) + originalQuantity,
    },
    signatures: [
      { label: '操作人', value: operatorName || '\u00A0' },
      { label: '操作部门', value: departmentName || '\u00A0' },
      { label: '司机签名', value: '\u00A0' },
    ],
  };
}

const STORAGE_PREFIX = 'pallet-print-template:';

const defaults: Record<PalletPrintType, PalletPrintTemplate> = {
  order: {
    ...createDefault('中进云仓放行条', '', 'A5'),
    footer: '',
    orientation: 'landscape',
    showPrintTime: false,
  },
  pass: {
    ...createDefault('中进云仓放行条', '', 'A5'),
    footer: '',
    orientation: 'landscape',
    showPrintTime: false,
  },
  'stock-in': createDefault('历史卡板入库单', 'PALLET STOCK IN'),
  'stock-out': createDefault('历史卡板出库单', 'PALLET STOCK OUT'),
  'stock-record': {
    ...createDefault('库存变动明细', 'PALLET STOCK RECORD'),
    orientation: 'landscape',
    showSignature: false,
  },
};

function createDefault(
  title: string,
  subtitle: string,
  paperSize: 'A4' | 'A5' = 'A4',
): PalletPrintTemplate {
  return {
    footer: '',
    fontSize: 13,
    orientation: 'portrait',
    paperSize,
    showBorder: true,
    showPrintTime: false,
    showSignature: true,
    subtitle,
    title,
  };
}

export function getDefaultPalletPrintTemplate(type: PalletPrintType) {
  return structuredClone(defaults[type]);
}

export function getPalletPrintTemplate(type: PalletPrintType) {
  const fallback = getDefaultPalletPrintTemplate(type);
  try {
    const saved = localStorage.getItem(`${STORAGE_PREFIX}${type}`);
    return saved
      ? ({ ...fallback, ...JSON.parse(saved) } as PalletPrintTemplate)
      : fallback;
  } catch {
    return fallback;
  }
}

export function savePalletPrintTemplate(
  type: PalletPrintType,
  template: PalletPrintTemplate,
) {
  localStorage.setItem(`${STORAGE_PREFIX}${type}`, JSON.stringify(template));
}

export function resetPalletPrintTemplate(type: PalletPrintType) {
  const template = getDefaultPalletPrintTemplate(type);
  savePalletPrintTemplate(type, template);
  return template;
}

function text(value: unknown) {
  return value === undefined || value === null || value === ''
    ? '—'
    : String(value);
}

function safeFilename(value: string) {
  return value.replaceAll(/[\\/:*?"<>|]/g, '_');
}

export function createPalletPrintElement(
  type: PalletPrintType,
  source: PalletPrintDocument,
) {
  const savedTemplate =
    type === 'order'
      ? getDefaultPalletPrintTemplate(type)
      : getPalletPrintTemplate(type);
  const template =
    type === 'order' || type === 'pass'
      ? {
          ...savedTemplate,
          footer: '',
          orientation: 'landscape' as const,
          paperSize: 'A5' as const,
          showPrintTime: false,
          subtitle: '',
          title: '中进云仓放行条',
        }
      : {
          ...savedTemplate,
          footer: '',
          showPrintTime: false,
          title: source.title || savedTemplate.title,
        };
  const root = document.createElement('section');
  root.className = 'pallet-pdf-document';
  Object.assign(root.style, {
    background: '#fff',
    color: '#111',
    fontFamily: '"Microsoft YaHei","PingFang SC",Arial,sans-serif',
    fontSize: `${template.fontSize}px`,
    lineHeight: '1.5',
    padding: template.paperSize === 'A5' ? '28px' : '42px',
    margin: '0 auto',
    width:
      template.paperSize === 'A5'
        ? template.orientation === 'landscape'
          ? '794px'
          : '559px'
        : template.orientation === 'landscape'
          ? '1123px'
          : '794px',
  });

  const border = template.showBorder
    ? type === 'order'
      ? '0.5px solid #777'
      : '1px solid #222'
    : '0';
  const rows = source.items
    .map(
      (item) =>
        `<tr>${source.columns
          .map(
            (column) =>
              `<td style="padding:7px 8px;border:${border};overflow-wrap:anywhere">${escapeHtml(text(item[column.key]))}</td>`,
          )
          .join('')}</tr>`,
    )
    .join('');
  const signatures =
    template.showSignature && source.signatures?.length
      ? `<div style="display:grid;grid-template-columns:repeat(${source.signatures.length},1fr);gap:24px;margin-top:38px">${source.signatures
          .map(
            (item) =>
              `<div style="border-bottom:1px solid #777;padding:8px">${escapeHtml(item.label)}：${escapeHtml(text(item.value))}</div>`,
          )
          .join('')}</div>`
      : '';
  const isOrder = type === 'order' || type === 'pass';
  const regularMeta = source.meta.filter(
    (item) =>
      !(
        isOrder &&
        source.orderGoods?.hasGoods &&
        item.label === '是否有货出仓'
      ),
  );
  const goodsMeta =
    isOrder && source.orderGoods?.hasGoods
      ? `<div style="display:grid;grid-template-columns:100px 42px 132px 1fr;min-height:38px;border-right:${border};border-bottom:${border}">
          <strong style="padding:8px;background:#f5f5f5">是否有货出仓</strong>
          <span style="padding:8px">有货</span>
          <strong style="padding:8px;background:#f5f5f5;border-left:${border}">原车自带卡板数量</strong>
          <span style="padding:8px">${escapeHtml(text(source.orderGoods.ownPalletQuantity))}</span>
        </div>`
      : '';
  const orderFooter =
    isOrder && source.orderGoods
      ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:22px">
          <div style="width:76%;border-bottom:1px solid #777;padding:8px">卡板出仓总数量：<span style="font-size:${template.fontSize + 5}px;font-weight:600">${escapeHtml(text(source.orderGoods.outboundTotal))}</span></div>
          <div style="width:76%;border-bottom:1px solid #777;padding:8px;justify-self:end">司机联系方式：&nbsp;</div>
        </div>`
      : '';
  const detailTable =
    source.hideDetailTable || (type === 'order' && source.items.length === 0)
      ? ''
      : `<table style="width:100%;margin-top:20px;border-collapse:collapse;table-layout:fixed">
          <thead><tr>${source.columns
            .map(
              (column) =>
                `<th style="padding:8px;border:${border};background:#f0f2f5">${escapeHtml(column.label)}</th>`,
            )
            .join('')}</tr></thead>
          <tbody>${rows || `<tr><td colspan="${source.columns.length}" style="padding:20px;text-align:center;border:${border}">暂无明细</td></tr>`}</tbody>
        </table>`;
  const additionalTables = (source.additionalTables || [])
    .map((table) => {
      const tableRows = table.items
        .map(
          (item) =>
            `<tr>${table.columns
              .map(
                (column) =>
                  `<td style="padding:7px 8px;border:${border};overflow-wrap:anywhere">${escapeHtml(text(item[column.key]))}</td>`,
              )
              .join('')}</tr>`,
        )
        .join('');
      return `<section style="margin-top:26px">
        <h2 style="margin:0 0 10px;font-size:${template.fontSize + 3}px">${escapeHtml(table.title)}</h2>
        <table style="width:100%;border-collapse:collapse;table-layout:fixed">
          <thead><tr>${table.columns
            .map(
              (column) =>
                `<th style="padding:8px;border:${border};background:#f0f2f5">${escapeHtml(column.label)}</th>`,
            )
            .join('')}</tr></thead>
          <tbody>${tableRows || `<tr><td colspan="${table.columns.length}" style="padding:20px;text-align:center;border:${border}">暂无库存</td></tr>`}</tbody>
        </table>
      </section>`;
    })
    .join('');
  const logoWidth = type === 'pass' ? 200 : 200;
  const logoMaxHeight = type === 'pass' ? 48 : 48;

  root.innerHTML = `
    <div style="position:relative;display:flex;min-height:40px;align-items:center;justify-content:center;margin:0 auto 18px">
      <img src="${escapeHtml(printLogoUrl)}" alt="中进云仓" style="position:absolute;left:0;display:block;width:${logoWidth}px;max-height:${logoMaxHeight}px;object-fit:contain" />
      <h1 style="margin:0;text-align:center;font-size:${template.fontSize + 10}px;letter-spacing:3px">${escapeHtml(template.title)}</h1>
    </div>
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));border-top:${border};border-left:${border}">
      ${regularMeta
        .map(
          (item) =>
            `<div style="display:grid;grid-template-columns:100px 1fr;min-height:38px;border-right:${border};border-bottom:${border}">
              <strong style="padding:8px;background:#f5f5f5">${escapeHtml(item.label)}</strong>
              <span style="padding:8px;overflow-wrap:anywhere">${escapeHtml(text(item.value))}</span>
            </div>`,
        )
        .join('')}
      ${goodsMeta}
    </div>
    ${detailTable}
    ${additionalTables}
    ${signatures}
    ${orderFooter}
    ${template.footer ? `<div style="margin-top:28px;padding-top:8px;border-top:1px dashed #999;color:#666">${escapeHtml(template.footer)}</div>` : ''}
    ${template.showPrintTime ? `<div style="margin-top:5px;text-align:right;color:#777;font-size:${Math.max(10, template.fontSize - 2)}px">打印时间：${new Date().toLocaleString('zh-CN', { hour12: false })}</div>` : ''}
  `;
  return root;
}

function escapeHtml(value: unknown) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

export function printPalletDocument(
  type: PalletPrintType,
  source: PalletPrintDocument,
) {
  const savedTemplate =
    type === 'order'
      ? getDefaultPalletPrintTemplate(type)
      : getPalletPrintTemplate(type);
  const template =
    type === 'order' || type === 'pass'
      ? {
          ...savedTemplate,
          orientation: 'landscape' as const,
          paperSize: 'A5' as const,
        }
      : { ...savedTemplate, title: source.title || savedTemplate.title };
  const node = createPalletPrintElement(type, source);
  const iframe = document.createElement('iframe');
  const isA5 = template.paperSize === 'A5';
  const isA5Landscape = isA5 && template.orientation === 'landscape';
  const frameHeight = isA5Landscape ? '148mm' : isA5 ? '210mm' : '297mm';
  const frameWidth = isA5Landscape ? '210mm' : isA5 ? '148mm' : '210mm';
  Object.assign(iframe.style, {
    border: '0',
    height: frameHeight,
    left: '0',
    pointerEvents: 'none',
    position: 'fixed',
    top: '0',
    width: frameWidth,
    zIndex: '-1',
  });
  document.body.append(iframe);
  const target = iframe.contentDocument;
  if (!target || !iframe.contentWindow)
    throw new Error('浏览器无法创建打印页面');
  target.open();
  const pageSize =
    template.paperSize === 'A5'
      ? `A5 ${template.orientation}`
      : `${template.paperSize} ${template.orientation}`;
  const pageWidth = isA5Landscape ? '210mm' : isA5 ? '148mm' : 'auto';
  const pageHeight = isA5Landscape ? '148mm' : isA5 ? '210mm' : 'auto';
  const contentWidth = isA5Landscape ? '194mm' : isA5 ? '132mm' : '100%';
  target.write(
    `<!doctype html><html><head><meta charset="UTF-8"><style>@page{size:${pageSize}!important;margin:0!important}html,body{box-sizing:border-box;margin:0!important;width:${pageWidth};height:${pageHeight}}body{padding:${template.paperSize === 'A5' ? '8mm' : '0'}!important}*{box-sizing:border-box}.pallet-pdf-document,.pallet-pdf-document *{color:#111!important;-webkit-text-fill-color:#111!important;opacity:1!important;visibility:visible!important}@media print{html,body{width:${pageWidth}!important;height:${pageHeight}!important;overflow:hidden!important}body{print-color-adjust:exact;-webkit-print-color-adjust:exact}.pallet-pdf-document{width:${contentWidth}!important;max-width:${contentWidth}!important;margin:0 auto!important;padding:0!important}}</style></head><body>${node.outerHTML}</body></html>`,
  );
  target.close();
  const startPrint = () => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    window.setTimeout(() => iframe.remove(), 60_000);
  };
  const imagesReady = Promise.all(
    [...target.images].map((image) =>
      image.complete
        ? Promise.resolve()
        : new Promise<void>((resolve) => {
            image.addEventListener('load', () => resolve(), { once: true });
            image.addEventListener('error', () => resolve(), { once: true });
          }),
    ),
  );
  void Promise.all([Promise.resolve(target.fonts?.ready), imagesReady]).then(
    startPrint,
    startPrint,
  );
}

export async function exportPalletDocumentPdf(
  type: PalletPrintType,
  source: PalletPrintDocument,
  options: { download?: boolean } = {},
) {
  const [{ default: html2canvas }, { jsPDF: JsPdf }] = await Promise.all([
    // eslint-disable-next-line n/no-extraneous-import
    import('html2canvas'),
    // eslint-disable-next-line n/no-extraneous-import
    import('jspdf'),
  ]);
  const template = getPalletPrintTemplate(type);
  const pdf = new JsPdf({
    format: template.paperSize.toLowerCase(),
    orientation: template.orientation,
    unit: 'mm',
  });
  const pageSize = type === 'stock-record' ? 14 : 28;
  const itemChunks =
    source.items.length > 0
      ? Array.from(
          { length: Math.ceil(source.items.length / pageSize) },
          (_, index) =>
            source.items.slice(index * pageSize, (index + 1) * pageSize),
        )
      : [[]];
  const pages: PalletPrintDocument[] = itemChunks.map((items) => ({
    ...source,
    additionalTables: undefined,
    items,
  }));
  for (const table of source.additionalTables || []) {
    const tableChunks =
      table.items.length > 0
        ? Array.from(
            { length: Math.ceil(table.items.length / pageSize) },
            (_, index) =>
              table.items.slice(index * pageSize, (index + 1) * pageSize),
          )
        : [[]];
    pages.push(
      ...tableChunks.map((items) => ({
        ...source,
        additionalTables: [{ ...table, items }],
        hideDetailTable: true,
        items: [],
      })),
    );
  }
  for (const [index, page] of pages.entries()) {
    const node = createPalletPrintElement(type, {
      ...source,
      ...page,
    });
    Object.assign(node.style, {
      left: '-10000px',
      position: 'fixed',
      top: '0',
      zIndex: '-1',
    });
    document.body.append(node);
    await document.fonts?.ready;
    try {
      const canvas = await html2canvas(node, {
        backgroundColor: '#ffffff',
        scale: 2,
        useCORS: true,
      });
      if (index > 0) pdf.addPage();
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const scale = Math.min(
        pageWidth / canvas.width,
        pageHeight / canvas.height,
      );
      const width = canvas.width * scale;
      const height = canvas.height * scale;
      pdf.addImage(
        canvas.toDataURL('image/jpeg', 0.94),
        'JPEG',
        (pageWidth - width) / 2,
        0,
        width,
        height,
      );
    } finally {
      node.remove();
    }
  }
  const blob = pdf.output('blob');
  if (options.download !== false) {
    pdf.save(`${safeFilename(source.filename)}.pdf`);
  }
  return blob;
}
