export type SortKey = 'name' | 'type' | 'size' | 'harSize' | 'progress' | 'status';
export type SortDirection = 'ascending' | 'descending';
export type SortableFile = { id: number; name: string; size: number; harSize: number; progress: number; status: string };

export function sortFiles<T extends SortableFile>(files: T[], key: SortKey, direction: SortDirection, typeLabel: (file: T) => string): T[] {
  const sign = direction === 'ascending' ? 1 : -1;
  return [...files].sort((a, b) => {
    if (key === 'size' || key === 'harSize') {
      const aUnknown = !Number.isFinite(a[key]) || a[key] < 0;
      const bUnknown = !Number.isFinite(b[key]) || b[key] < 0;
      if (aUnknown !== bUnknown) return aUnknown ? 1 : -1;
      if (aUnknown) return a.id - b.id;
    }
    const av = key === 'type' ? typeLabel(a) : a[key];
    const bv = key === 'type' ? typeLabel(b) : b[key];
    const comparison = typeof av === 'number' && typeof bv === 'number' ? av - bv : String(av).localeCompare(String(bv), undefined, {numeric: true, sensitivity: 'base'});
    return comparison ? sign * comparison : a.id - b.id;
  });
}
export function isZeroByteDownload(file: { status: string; blob?: Blob }): boolean {
  return file.status === 'Complete' && file.blob?.size === 0;
}
