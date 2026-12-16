import { describe, expect, it } from 'vitest';

import { mergePassItems } from './pallet-pass';

describe('mergePassItems', () => {
  it('merges inbound and outbound quantities for the same product', () => {
    expect(
      mergePassItems({
        items: [
          { direction: 1, palletId: 1, palletName: '木板', quantity: 10 },
          { direction: 2, palletId: 1, palletName: '木板', quantity: 4 },
          { direction: 1, palletId: 1, palletName: '木板', quantity: 2 },
        ],
      }),
    ).toEqual([
      {
        inboundQuantity: 12,
        outboundQuantity: 4,
        palletCode: undefined,
        palletId: 1,
        palletName: '木板',
      },
    ]);
  });

  it('supports legacy direction names and separate item arrays', () => {
    expect(
      mergePassItems({
        carryItems: [{ palletCode: 'P01', quantity: 3 }],
        deliveryItems: [{ palletCode: 'P01', quantity: 8 }],
      }),
    ).toMatchObject([{ inboundQuantity: 8, outboundQuantity: 3 }]);

    expect(
      mergePassItems({
        items: [
          { directionName: '送板', palletCode: 'P02', quantity: 5 },
          { directionName: '带板出仓', palletCode: 'P02', quantity: 2 },
        ],
      }),
    ).toMatchObject([{ inboundQuantity: 5, outboundQuantity: 2 }]);
  });

  it('uses a dash for a direction without quantity and handles empty data', () => {
    expect(
      mergePassItems({
        items: [{ direction: 1, palletId: 1, quantity: 6 }],
      }),
    ).toMatchObject([{ inboundQuantity: 6, outboundQuantity: '—' }]);
    expect(mergePassItems({})).toEqual([]);
  });
});
