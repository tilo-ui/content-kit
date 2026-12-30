/**
 * compareUtils — 锚点前缀剥离与修订记录邻接归并纯函数
 */

import type { DocxCompareChangeItem, DocxRevisionEntry } from './types';

/** 剥离 `p:body:<unid>` 等锚点前缀，返回最后一段标识符。 */
export function stripAnchorPrefix(anchorId: string): string {
  const trimmed = (anchorId || '').trim();
  if (!trimmed) return '';
  const idx = trimmed.lastIndexOf(':');
  return idx >= 0 && idx < trimmed.length - 1 ? trimmed.slice(idx + 1) : trimmed;
}

function canPairAsReplace(a: DocxRevisionEntry, b: DocxRevisionEntry): boolean {
  if (!a.anchorId || !b.anchorId || a.anchorId !== b.anchorId) return false;
  if (a.author !== b.author) return false;
  return (a.type === 'delete' && b.type === 'insert') || (a.type === 'insert' && b.type === 'delete');
}

/**
 * 将原始修订记录列表按同 `anchorId` + 同 `author` 邻接归并为「修改 / 新增 / 删除」变更项。
 */
export function mergeRevisionsToChanges(
  revisions: readonly DocxRevisionEntry[],
  options?: { defaultAuthor?: string },
): DocxCompareChangeItem[] {
  const fallbackAuthor = options?.defaultAuthor || '审阅人';
  const items: DocxCompareChangeItem[] = [];
  const consumed = new Set<number>();

  for (let i = 0; i < revisions.length; i += 1) {
    if (consumed.has(i)) continue;
    const cur = revisions[i];
    if (cur.type !== 'insert' && cur.type !== 'delete') {
      continue;
    }

    let pairedIndex = -1;
    if (cur.anchorId) {
      for (let j = i + 1; j < revisions.length; j += 1) {
        if (consumed.has(j)) continue;
        const candidate = revisions[j];
        if (!candidate.anchorId || candidate.anchorId !== cur.anchorId) {
          break;
        }
        if (candidate.type !== 'insert' && candidate.type !== 'delete') {
          continue;
        }
        if (canPairAsReplace(cur, candidate)) {
          pairedIndex = j;
        }
        break;
      }
    }

    if (pairedIndex !== -1) {
      const next = revisions[pairedIndex];
      consumed.add(pairedIndex);
      const delItem = cur.type === 'delete' ? cur : next;
      const insItem = cur.type === 'insert' ? cur : next;
      items.push({
        changeId: `chg-${items.length + 1}`,
        changeType: 'replace',
        beforeText: delItem.text || '',
        afterText: insItem.text || '',
        revisionIds: [cur.id, next.id],
        anchorId: cur.anchorId,
        author: cur.author || next.author || fallbackAuthor,
        date: insItem.date || delItem.date,
      });
      continue;
    }

    items.push({
      changeId: `chg-${items.length + 1}`,
      changeType: cur.type === 'delete' ? 'delete' : 'insert',
      beforeText: cur.type === 'delete' ? cur.text || '' : '',
      afterText: cur.type === 'insert' ? cur.text || '' : '',
      revisionIds: [cur.id],
      anchorId: cur.anchorId,
      author: cur.author || fallbackAuthor,
      date: cur.date,
    });
  }

  return items;
}
