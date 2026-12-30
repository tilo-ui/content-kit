// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import {
  compareDocxToHtml,
  DocxComparePreview,
  getDocxDocumentMetadata,
  getDocxSemanticChanges,
  mergeRevisionsToChanges,
} from '../src/docx';
import { resetDocxEngineForTests } from '../src/docx/engine';
import type { DocxRevisionEntry } from '../src/docx';

interface WorkerCall {
  id?: string;
  type: string;
  originalBytes?: Uint8Array;
  modifiedBytes?: Uint8Array;
  leftBytes?: Uint8Array;
  rightBytes?: Uint8Array;
  documentBytes?: Uint8Array;
  options?: Record<string, unknown>;
}

class CompareMockWorker {
  static instances: CompareMockWorker[] = [];
  static failCompare = false;
  static returnRevisions: DocxRevisionEntry[] = [];

  readonly messages: WorkerCall[] = [];
  terminated = false;
  private listeners = new Map<string, Set<EventListenerOrEventListenerObject>>();

  constructor() {
    CompareMockWorker.instances.push(this);
    queueMicrotask(() => {
      if (!this.terminated) this.emit('message', { type: 'ready' });
    });
  }

  addEventListener(type: string, listener: EventListenerOrEventListenerObject) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type)!.add(listener);
  }

  removeEventListener(type: string, listener: EventListenerOrEventListenerObject) {
    this.listeners.get(type)?.delete(listener);
  }

  postMessage(message: WorkerCall) {
    this.messages.push(message);
    queueMicrotask(() => {
      if (this.terminated) return;
      if (message.type === 'init') {
        this.emit('message', { id: message.id, type: 'init', success: true });
      } else if (message.type === 'compareDocuments') {
        if (CompareMockWorker.failCompare) {
          this.emit('message', {
            id: message.id,
            type: 'compareDocuments',
            success: false,
            error: 'Docxodus wasm crash',
          });
          return;
        }
        this.emit('message', {
          id: message.id,
          type: 'compareDocuments',
          success: true,
          documentBytes: new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x99]),
        });
      } else if (message.type === 'compareDocumentsToHtml') {
        this.emit('message', {
          id: message.id,
          type: 'compareDocumentsToHtml',
          success: true,
          html: '<p><del>旧</del><ins>新</ins></p>',
        });
      } else if (message.type === 'convertDocxToHtml') {
        this.emit('message', {
          id: message.id,
          type: 'convertDocxToHtml',
          success: true,
          html: '<!DOCTYPE html><html><head></head><body><p data-anchor="abc123" data-source-anchor-id="p:body:abc123"><del>旧期限15日</del><ins>新期限30日</ins></p></body></html>',
        });
      } else if (message.type === 'getRevisions') {
        this.emit('message', {
          id: message.id,
          type: 'getRevisions',
          success: true,
          revisions: CompareMockWorker.returnRevisions,
        });
      } else if (message.type === 'getSemanticChanges') {
        this.emit('message', {
          id: message.id,
          type: 'getSemanticChanges',
          success: true,
          semanticChanges: {
            schema: 'docxodus.semantic-changes',
            schemaVersion: 1,
            changeCount: 0,
            changes: [],
          },
        });
      } else if (message.type === 'getDocumentMetadata') {
        this.emit('message', {
          id: message.id,
          type: 'getDocumentMetadata',
          success: true,
          metadata: { totalParagraphs: 12, totalTables: 2 },
        });
      }
    });
  }

  terminate() {
    this.terminated = true;
  }

  emit(type: string, data: Record<string, unknown>) {
    const evt = new MessageEvent('message', { data });
    this.listeners.get(type)?.forEach((fn) => {
      if (typeof fn === 'function') fn(evt);
      else fn.handleEvent(evt);
    });
  }
}

const sampleRevs: DocxRevisionEntry[] = [
  {
    id: 'r1',
    type: 'delete',
    family: 'content_delete',
    author: '张律师',
    text: '旧期限15日',
    anchorId: 'p:body:abc123',
  },
  {
    id: 'r2',
    type: 'insert',
    family: 'content_insert',
    author: '张律师',
    text: '新期限30日',
    anchorId: 'p:body:abc123',
  },
  {
    id: 'r3',
    type: 'insert',
    family: 'content_insert',
    author: '李顾问',
    text: '新增保密条款',
    anchorId: 'p:body:def456',
  },
];

const buf = (tag: number) => new Uint8Array([0x50, 0x4b, 0x03, 0x04, tag]).buffer;
const originalWorker = globalThis.Worker;
const originalResizeObserver = globalThis.ResizeObserver;
let mockObservedWidth = 960;

class CompareMockResizeObserver {
  private cb: ResizeObserverCallback;
  constructor(cb: ResizeObserverCallback) {
    this.cb = cb;
  }
  observe(target: Element) {
    Object.defineProperty(target, 'clientWidth', { configurable: true, get: () => mockObservedWidth });
    this.cb(
      [{ target, contentRect: { width: mockObservedWidth } as DOMRectReadOnly } as ResizeObserverEntry],
      this as unknown as ResizeObserver,
    );
  }
  unobserve() {}
  disconnect() {}
}

beforeEach(() => {
  resetDocxEngineForTests();
  CompareMockWorker.instances = [];
  CompareMockWorker.failCompare = false;
  CompareMockWorker.returnRevisions = sampleRevs;
  mockObservedWidth = 960;
  globalThis.Worker = CompareMockWorker as unknown as typeof Worker;
  globalThis.ResizeObserver = CompareMockResizeObserver as unknown as typeof ResizeObserver;
});

afterEach(() => {
  resetDocxEngineForTests();
  globalThis.Worker = originalWorker;
  globalThis.ResizeObserver = originalResizeObserver;
  vi.restoreAllMocks();
});

describe('@tilo-ui/content-kit/docx 修订对比与协议工具', () => {
  it('mergeRevisionsToChanges 按同锚点同作者邻接归并修改与新增', () => {
    const changes = mergeRevisionsToChanges(sampleRevs);
    expect(changes).toHaveLength(2);
    expect(changes[0]).toMatchObject({
      changeId: 'chg-1',
      changeType: 'replace',
      beforeText: '旧期限15日',
      afterText: '新期限30日',
      revisionIds: ['r1', 'r2'],
      anchorId: 'p:body:abc123',
    });
    expect(changes[1]).toMatchObject({
      changeId: 'chg-2',
      changeType: 'insert',
      afterText: '新增保密条款',
      revisionIds: ['r3'],
    });
  });

  it('DocxComparePreview 单次 compareDocuments 缓存复用导出与重渲，并支持回调', async () => {
    const onExportCompareDocx = vi.fn();
    const onResolveChange = vi.fn();
    const onCompareComplete = vi.fn();

    render(
      <DocxComparePreview
        originalData={buf(1)}
        modifiedData={buf(2)}
        workerUrl="/w.js"
        wasmBasePath="/wasm/"
        authorName="张律师"
        onExportCompareDocx={onExportCompareDocx}
        onResolveChange={onResolveChange}
        onCompareComplete={onCompareComplete}
      />,
    );

    await waitFor(() => expect(screen.getByTestId('docx-compare-changes')).toBeInTheDocument());
    expect(onCompareComplete).toHaveBeenCalledTimes(1);
    const worker = CompareMockWorker.instances[0];
    expect(worker.messages.filter((m) => m.type === 'compareDocuments')).toHaveLength(1);
    const convertCall = worker.messages.find((m) => m.type === 'convertDocxToHtml');
    expect(convertCall?.options).toMatchObject({
      stampAnchors: true,
      documentLanguage: 'zh-CN',
      revisionPresentation: 1,
    });

    // 切换分页视图仅重转 HTML，不重复 compareDocuments
    fireEvent.click(screen.getByTestId('docx-compare-toggle-paginated'));
    await waitFor(() => {
      expect(worker.messages.filter((m) => m.type === 'convertDocxToHtml')).toHaveLength(2);
    });
    expect(worker.messages.filter((m) => m.type === 'compareDocuments')).toHaveLength(1);

    fireEvent.click(screen.getByTestId('docx-compare-export-btn'));
    expect(onExportCompareDocx).toHaveBeenCalledWith(expect.any(Uint8Array));

    fireEvent.click(screen.getByTestId('docx-compare-accept-chg-1'));
    expect(onResolveChange).toHaveBeenCalledWith(
      expect.objectContaining({ changeId: 'chg-1' }),
      'accept',
    );
  });

  it('无差异展示提示；失败展示不含内部术语中文错误并可重试；受控模式不启 Worker', async () => {
    CompareMockWorker.returnRevisions = [];
    const { rerender } = render(
      <DocxComparePreview
        originalData={buf(10)}
        modifiedData={buf(11)}
        workerUrl="/w.js"
        wasmBasePath="/wasm/"
      />,
    );
    await waitFor(() => expect(screen.getByTestId('docx-compare-no-diff')).toBeInTheDocument());

    CompareMockWorker.failCompare = true;
    rerender(
      <DocxComparePreview
        originalData={buf(12)}
        modifiedData={buf(13)}
        workerUrl="/w.js"
        wasmBasePath="/wasm/"
      />,
    );
    await waitFor(() => expect(screen.getByTestId('docx-compare-error')).toBeInTheDocument());
    expect(screen.getByTestId('docx-compare-error')).not.toHaveTextContent(/wasm|worker|docxodus/i);

    // 受控直渲不新增 Worker
    const beforeCount = CompareMockWorker.instances.length;
    rerender(<DocxComparePreview html="<p>预渲染内容</p>" changes={[]} />);
    await waitFor(() => expect(screen.getByTestId('docx-compare-no-diff')).toBeInTheDocument());
    expect(CompareMockWorker.instances).toHaveLength(beforeCount);
  });

  it('底层工具函数严格区分 originalBytes/modifiedBytes 与 leftBytes/rightBytes', async () => {
    const html = await compareDocxToHtml(buf(1), buf(2), '/w.js', '/wasm/');
    expect(html).toContain('<ins>');
    const sem = await getDocxSemanticChanges(buf(3), buf(4), '/w.js', '/wasm/');
    expect(sem.schema).toBe('docxodus.semantic-changes');
    const meta = await getDocxDocumentMetadata(buf(5), '/w.js', '/wasm/');
    expect(meta.totalParagraphs).toBe(12);

    const worker = CompareMockWorker.instances[0];
    const cmpCall = worker.messages.find((m) => m.type === 'compareDocumentsToHtml')!;
    expect(cmpCall.originalBytes).toBeInstanceOf(Uint8Array);
    expect(cmpCall.modifiedBytes).toBeInstanceOf(Uint8Array);
    const semCall = worker.messages.find((m) => m.type === 'getSemanticChanges')!;
    expect(semCall.leftBytes).toBeInstanceOf(Uint8Array);
    expect(semCall.rightBytes).toBeInstanceOf(Uint8Array);
  });

  it('mergeRevisionsToChanges 在同锚点窗口跳过夹杂的非文本修订完成 replace 配对', () => {
    const mixed: DocxRevisionEntry[] = [
      { id: 'd1', type: 'delete', family: 'content_delete', author: '张律师', text: '15日', anchorId: 'p:body:x1' },
      { id: 'f1', type: 'format', family: 'run_formatting', author: '张律师', text: '', anchorId: 'p:body:x1' },
      { id: 'i1', type: 'insert', family: 'content_insert', author: '张律师', text: '30日', anchorId: 'p:body:x1' },
    ];
    const changes = mergeRevisionsToChanges(mixed);
    expect(changes).toHaveLength(1);
    expect(changes[0]).toMatchObject({
      changeType: 'replace',
      beforeText: '15日',
      afterText: '30日',
      revisionIds: ['d1', 'i1'],
    });
  });

  it('仅含非文本修订时不误报无差异，而是提示格式或结构修订', async () => {
    const formatOnly: DocxRevisionEntry[] = [
      { id: 'f1', type: 'format', family: 'run_formatting', author: '张律师', text: '', anchorId: 'p:body:f1' },
    ];
    render(
      <DocxComparePreview
        html="<p>正文</p>"
        revisions={formatOnly}
      />,
    );
    expect(screen.queryByTestId('docx-compare-no-diff')).toBeNull();
    expect(screen.getByTestId('docx-compare-non-text-diff')).toHaveTextContent('格式或结构修订');
    expect(screen.getByTestId('docx-compare-toolbar')).toHaveTextContent('格式/结构修订 1');
  });

  it('窄容器（<760px）自动切换为上下堆叠并提供变更列表抽屉', async () => {
    const originalRO = globalThis.ResizeObserver;
    const callbacks = new Set<ResizeObserverCallback>();
    globalThis.ResizeObserver = class {
      private cb: ResizeObserverCallback;
      constructor(cb: ResizeObserverCallback) {
        this.cb = cb;
        callbacks.add(cb);
      }
      observe(target: Element) {
        Object.defineProperty(target, 'clientWidth', { configurable: true, get: () => 520 });
        this.cb(
          [{ target, contentRect: { width: 520 } as DOMRectReadOnly } as ResizeObserverEntry],
          this as unknown as ResizeObserver,
        );
      }
      unobserve() {}
      disconnect() {
        callbacks.delete(this.cb);
      }
    } as unknown as typeof ResizeObserver;

    try {
      render(
        <DocxComparePreview
          html="<p>变更正文</p>"
          revisions={sampleRevs}
        />,
      );
      await waitFor(() =>
        expect(screen.getByTestId('docx-compare-toggle-changes-btn')).toBeInTheDocument(),
      );
      expect(screen.queryByTestId('docx-compare-changes')).toBeNull();
      fireEvent.click(screen.getByTestId('docx-compare-toggle-changes-btn'));
      expect(screen.getByTestId('docx-compare-changes-drawer')).toBeInTheDocument();
      expect(screen.getByTestId('docx-compare-change-chg-1')).toBeInTheDocument();
    } finally {
      globalThis.ResizeObserver = originalRO;
    }
  });

  it('locale="en" 输出英文工具条、变更卡片、空态与非文本修订提示', () => {
    const enRevs: DocxRevisionEntry[] = [
      { id: 'r1', type: 'delete', family: 'content_delete', author: 'Legal', text: '10 days', anchorId: 'p:body:a1' },
      { id: 'r2', type: 'insert', family: 'content_insert', author: 'Legal', text: '20 days', anchorId: 'p:body:a1' },
      { id: 'r3', type: 'insert', family: 'content_insert', author: '', text: 'New clause', anchorId: 'p:body:a2' },
    ];
    const onResolve = vi.fn();
    const { rerender } = render(
      <DocxComparePreview
        html="<p>English body</p>"
        revisions={enRevs}
        locale="en"
        onResolveChange={onResolve}
      />,
    );
    expect(screen.getByTestId('docx-compare-toolbar')).toHaveTextContent('Changes 2');
    expect(screen.getByTestId('docx-compare-toolbar')).toHaveTextContent('Modified 1');
    expect(screen.getByTestId('docx-compare-toolbar')).toHaveTextContent('Inserted 1');
    expect(screen.getByTestId('docx-compare-change-chg-2')).toHaveTextContent('Reviewer');
    fireEvent.click(screen.getByTestId('docx-compare-accept-chg-1'));
    expect(onResolve).toHaveBeenCalledTimes(1);

    rerender(<DocxComparePreview html="<p>English body</p>" revisions={[]} locale="en" />);
    expect(screen.getByTestId('docx-compare-no-diff')).toHaveTextContent(
      'Both documents are identical; no revisions detected',
    );

    const formatOnly: DocxRevisionEntry[] = [
      { id: 'f1', type: 'format', family: 'run_formatting', author: 'Legal', text: '', anchorId: 'p:body:f1' },
    ];
    rerender(<DocxComparePreview html="<p>English body</p>" revisions={formatOnly} locale="en" />);
    expect(screen.getByTestId('docx-compare-non-text-diff')).toHaveTextContent(
      'Detected 1 formatting or structural revision(s) (no text changes)',
    );
  });

  it('连续模式下对比视图仅渲染外层一条工具栏，首帧 0 宽不闪侧栏且变更卡片支持键盘激活', () => {
    // 连续模式下内层 DocxPreview 不应渲染空工具栏
    const { unmount } = render(
      <DocxComparePreview html="<p>对比正文</p>" revisions={sampleRevs} />,
    );
    expect(screen.getByTestId('docx-compare-toolbar')).toBeInTheDocument();
    expect(screen.queryByTestId('docx-review-toolbar')).toBeNull();

    // 变更卡片支持 role="button"、tabIndex=0 与 Enter/Space 键盘操作
    const card = screen.getByTestId('docx-compare-change-chg-1');
    expect(card).toHaveAttribute('role', 'button');
    expect(card).toHaveAttribute('tabindex', '0');
    fireEvent.keyDown(card, { key: 'Enter' });
    expect(card).toHaveAttribute('data-active', 'true');
    const card2 = screen.getByTestId('docx-compare-change-chg-2');
    fireEvent.keyDown(card2, { key: ' ' });
    expect(card2).toHaveAttribute('data-active', 'true');

    // 首帧容器宽度为 0（全新挂载且未观测到非 0 宽度）时不渲染宽屏侧栏，避免闪烁
    unmount();
    mockObservedWidth = 0;
    render(<DocxComparePreview html="<p>首帧正文</p>" revisions={sampleRevs} />);
    expect(screen.queryByTestId('docx-compare-changes')).toBeNull();
    expect(screen.getByTestId('docx-compare-toggle-changes-btn')).toBeInTheDocument();
  });
});
