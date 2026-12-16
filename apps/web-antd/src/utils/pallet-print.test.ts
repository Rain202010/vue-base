import { beforeEach, describe, expect, it } from 'vitest';

import {
  createOrderPrintDocument,
  createPalletPrintElement,
  getDefaultPalletPrintTemplate,
  getPalletPrintTemplate,
  resetPalletPrintTemplate,
  savePalletPrintTemplate,
} from './pallet-print';

describe('pallet-print', () => {
  beforeEach(() => localStorage.clear());

  it('provides independent defaults for all document types', () => {
    const order = getDefaultPalletPrintTemplate('order');
    const pass = getDefaultPalletPrintTemplate('pass');
    order.title = 'changed';
    expect(pass.title).toBe('中进云仓放行条');
    expect(getDefaultPalletPrintTemplate('order').title).toBe('中进云仓放行条');
    expect(order.paperSize).toBe('A5');
    expect(order.orientation).toBe('landscape');
    expect(order.footer).toBe('');
  });

  it('renders the A5 release pass with thin borders and visible text', () => {
    const element = createPalletPrintElement('order', {
      filename: 'pass',
      meta: [{ label: '车牌号', value: '\u00A0' }],
      columns: [
        { key: 'name', label: '卡板名称' },
        { key: 'inbound', label: '入库数量' },
        { key: 'outbound', label: '出库数量' },
      ],
      items: [{ inbound: 2, name: '标准板', outbound: 0 }],
      signatures: [{ label: '司机签名', value: '\u00A0' }],
    });
    expect(element.style.width).toBe('794px');
    expect(element.textContent).toContain('放行条');
    expect(element.textContent).toContain('标准板');
    expect(element.innerHTML).toContain('0.5px solid #777');
    expect(element.textContent).not.toContain('本单据由卡板管理系统生成');
  });

  it('persists and resets template settings', () => {
    const template = getPalletPrintTemplate('stock-record');
    template.orientation = 'portrait';
    template.title = '货主库存流水';
    savePalletPrintTemplate('stock-record', template);
    expect(getPalletPrintTemplate('stock-record').title).toBe('货主库存流水');
    expect(resetPalletPrintTemplate('stock-record').orientation).toBe(
      'landscape',
    );
  });

  it('falls back when stored template is invalid JSON', () => {
    localStorage.setItem('pallet-print-template:order', '{invalid');
    expect(getPalletPrintTemplate('order').title).toBe('中进云仓放行条');
  });

  it('renders negative quantities and escapes untrusted values', () => {
    const element = createPalletPrintElement('stock-record', {
      filename: 'record',
      meta: [{ label: '货主', value: '<script>alert(1)</script>' }],
      columns: [
        { key: 'before', label: '变动前库存' },
        { key: 'change', label: '变动数量' },
        { key: 'after', label: '变动后库存' },
      ],
      items: [{ after: -3, before: 5, change: -8 }],
    });
    expect(element.textContent).toContain('-8');
    expect(element.textContent).toContain('-3');
    expect(element.querySelector('script')).toBeNull();
    expect(element.innerHTML).toContain('&lt;script&gt;');
  });

  it('renders an additional current-stock table', () => {
    const element = createPalletPrintElement('stock-record', {
      additionalTables: [
        {
          title: '当前全部产品剩余库存（合计：8）',
          columns: [
            { key: 'name', label: '卡板名称' },
            { key: 'quantity', label: '剩余库存' },
          ],
          items: [{ name: '标准板', quantity: 8 }],
        },
      ],
      filename: 'record-with-stock',
      meta: [],
      columns: [{ key: 'change', label: '变动数量' }],
      items: [{ change: 2 }],
    });
    expect(element.textContent).toContain('当前全部产品剩余库存（合计：8）');
    expect(element.textContent).toContain('标准板');
    expect(element.textContent).toContain('剩余库存');
  });

  it('hides the detail table for an order without pallet movements', () => {
    const element = createPalletPrintElement('order', {
      filename: 'empty',
      meta: [],
      columns: [{ key: 'name', label: '卡板' }],
      items: [],
      hideDetailTable: true,
    });
    expect(element.querySelector('table')).toBeNull();
    expect(element.textContent).not.toContain('暂无明细');
  });

  it('replaces the remark with goods quantity on the release pass', () => {
    const withGoods = createOrderPrintDocument({
      no: 'K1',
      hasGoods: 1,
      productItems: [{ quantity: 2 }, { productName: '商品', quantity: 3 }],
    });
    expect(withGoods.meta).toContainEqual({
      label: '是否有货出仓',
      value: '原车卡板 2、商品 3',
    });
    expect(withGoods.meta.some((item) => item.label === '备注')).toBe(false);
    expect(withGoods.orderGoods).toEqual({
      hasGoods: true,
      ownPalletQuantity: 5,
      outboundTotal: 5,
    });

    const element = createPalletPrintElement('order', withGoods);
    expect(element.textContent).toContain('是否有货出仓');
    expect(element.textContent).toContain('原车自带卡板数量');
    expect(element.textContent).toContain('卡板出仓总数量');
    expect(element.textContent).toContain('司机联系方式');

    const withoutGoods = createOrderPrintDocument({ no: 'K2', hasGoods: 0 });
    expect(withoutGoods.meta).toContainEqual({
      label: '是否有货出仓',
      value: '无',
    });
    expect(withoutGoods.orderGoods?.hasGoods).toBe(false);
  });
});
