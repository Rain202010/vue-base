interface PassItem {
  direction?: number;
  directionName?: string;
  palletCode?: string;
  palletId?: number;
  palletName?: string;
  quantity?: number;
}

interface PassDocument {
  carryItems?: PassItem[];
  deliveryItems?: PassItem[];
  items?: PassItem[];
}

export interface MergedPassItem {
  [key: string]: unknown;
  inboundQuantity: number | string;
  outboundQuantity: number | string;
  palletCode?: string;
  palletId?: number;
  palletName?: string;
}

function resolveDirection(item: PassItem) {
  if (item.direction === 1 || item.direction === 2) return item.direction;
  const name = item.directionName || '';
  if (name.includes('送') || name.includes('入')) return 1;
  if (name.includes('带') || name.includes('出')) return 2;
  return 0;
}

export function mergePassItems(data: PassDocument): MergedPassItem[] {
  const source = data.items?.length
    ? data.items
    : [
        ...(data.deliveryItems || []).map((item) => ({
          ...item,
          direction: 1,
        })),
        ...(data.carryItems || []).map((item) => ({
          ...item,
          direction: 2,
        })),
      ];
  const result = new Map<string, MergedPassItem>();

  for (const item of source) {
    const key = String(item.palletId ?? item.palletCode ?? item.palletName);
    const current = result.get(key) || {
      palletId: item.palletId,
      palletCode: item.palletCode,
      palletName: item.palletName,
      inboundQuantity: 0,
      outboundQuantity: 0,
    };
    const quantity = Number(item.quantity) || 0;
    const direction = resolveDirection(item);
    if (direction === 1)
      current.inboundQuantity = Number(current.inboundQuantity) + quantity;
    if (direction === 2)
      current.outboundQuantity = Number(current.outboundQuantity) + quantity;
    result.set(key, current);
  }

  return [...result.values()].map((item) => ({
    ...item,
    inboundQuantity: item.inboundQuantity || '—',
    outboundQuantity: item.outboundQuantity || '—',
  }));
}
