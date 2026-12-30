/**
 * /docx 共享 Hook 与错误脱敏工具
 */

import * as React from 'react';

export const DOCX_WIDE_BREAKPOINT_PX = 760;

/** 观测外层非缩放容器宽度（避开外层 CSS zoom 与 w-fit 塌陷）。 */
export function useContainerWidth(ref: React.RefObject<HTMLElement | null>): number {
  const [containerWidth, setContainerWidth] = React.useState(0);

  React.useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const updateWidth = (fallback?: number) => {
      const w = node.clientWidth || fallback || 0;
      if (w > 0) setContainerWidth(w);
    };
    updateWidth();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      updateWidth(entries[0]?.contentRect?.width);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref]);

  return containerWidth;
}

/** 归一化错误并过滤内部引擎关键词，避免直接暴露给用户。 */
export function sanitizeDocxError(
  err: unknown,
  fallbackMessage: string,
): { normalized: Error; safeMessage: string } {
  const normalized = err instanceof Error ? err : new Error(fallbackMessage);
  const safeMessage = /wasm|worker|docxodus/i.test(normalized.message)
    ? fallbackMessage
    : normalized.message || fallbackMessage;
  return { normalized, safeMessage };
}
