// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import * as React from 'react';
import { DocxPreview, invalidateDocxEngine } from '../src/docx';
import { getDocxEngineClient, resetDocxEngineForTests } from '../src/docx/engine';
import type { DocxCommentEntry, DocxPreviewHandle, DocxRevisionEntry } from '../src/docx';

interface WorkerCall {
  id?: string;
  type: string;
  wasmBasePath?: string;
  documentBytes?: Uint8Array;
  options?: Record<string, unknown>;
}

type RespondFn = (msg: WorkerCall, post: (payload: Record<string, unknown>) => void) => boolean;

class MockWorker {
  static instances: MockWorker[] = [];
  static handler: RespondFn | null = null;
  static skipReady = false;
  static failInitError: string | null = null;
  static onConstruct: ((inst: MockWorker) => void) | null = null;

  readonly url: string | URL;
  readonly options?: WorkerOptions;
  readonly messages: WorkerCall[] = [];
  readonly transfers: Array<Transferable[] | undefined> = [];
  terminated = false;
  private listeners = new Map<string, Set<EventListenerOrEventListenerObject>>();

  constructor(url: string | URL, options?: WorkerOptions) {
    this.url = url;
    this.options = options;
    MockWorker.instances.push(this);
    MockWorker.onConstruct?.(this);
    if (!MockWorker.skipReady) {
      queueMicrotask(() => {
        if (!this.terminated) this.emit('message', { type: 'ready' });
      });
    }
  }

  addEventListener(type: string, listener: EventListenerOrEventListenerObject) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type)!.add(listener);
  }

  removeEventListener(type: string, listener: EventListenerOrEventListenerObject) {
    this.listeners.get(type)?.delete(listener);
  }

  postMessage(message: WorkerCall, transfer?: Transferable[]) {
    this.messages.push(message);
    this.transfers.push(transfer);
    if (MockWorker.handler?.(message, (payload) => this.emit('message', payload))) {
      return;
    }
    if (message.type === 'init') {
      queueMicrotask(() => {
        if (this.terminated) return;
        if (MockWorker.failInitError) {
          this.emit('message', {
            id: message.id,
            type: 'init',
            success: false,
            error: MockWorker.failInitError,
          });
          return;
        }
        this.emit('message', { id: message.id, type: 'init', success: true });
      });
      return;
    }
    if (message.type === 'convertDocxToHtml') {
      queueMicrotask(() => {
        if (this.terminated) return;
        const showRev = message.options?.renderTrackedChanges === true;
        this.emit('message', {
          id: message.id,
          type: 'convertDocxToHtml',
          success: true,
          html: showRev
            ? '<!DOCTYPE html><html><head></head><body><p id="section-1">正文 <ins class="rev-ins">新增</ins><del class="rev-del">删除</del></p><p><span class="comment-highlight" data-comment-id="1" title="张律师: 批注一">条款甲</span></p><a id="comment-ref-1" class="comment-marker" title="张律师: 批注一">[1]</a><a id="internal-anchor-link" href="#section-1">跳锚点</a><a id="ext-link" href="https://example.com/law">外链</a></body></html>'
            : '<!DOCTYPE html><html><head></head><body><p>正文 新增</p><p><span class="comment-highlight" data-comment-id="1" title="张律师: 批注一">条款甲</span></p></body></html>',
        });
      });
      return;
    }
    if (message.type === 'getRevisions') {
      queueMicrotask(() => {
        if (this.terminated) return;
        this.emit('message', { id: message.id, type: 'getRevisions', success: true, revisions: [] });
      });
      return;
    }
    if (message.type === 'getComments') {
      queueMicrotask(() => {
        if (this.terminated) return;
        this.emit('message', { id: message.id, type: 'getComments', success: true, comments: [] });
      });
    }
  }

  terminate() {
    this.terminated = true;
  }

  emit(type: string, data: Record<string, unknown>) {
    const evt = type === 'message' ? new MessageEvent('message', { data }) : new Event(type);
    this.listeners.get(type)?.forEach((fn) => {
      if (typeof fn === 'function') fn(evt);
      else fn.handleEvent(evt);
    });
  }
}

let observedWidth = 960;
const resizeCallbacks = new Set<ResizeObserverCallback>();
class ControlledResizeObserver {
  private cb: ResizeObserverCallback;
  constructor(cb: ResizeObserverCallback) {
    this.cb = cb;
    resizeCallbacks.add(cb);
  }
  observe(target: Element) {
    Object.defineProperty(target, 'clientWidth', {
      configurable: true,
      get: () => observedWidth,
    });
    this.cb([{ target, contentRect: { width: observedWidth } as DOMRectReadOnly } as ResizeObserverEntry], this as unknown as ResizeObserver);
  }
  unobserve() {}
  disconnect() {
    resizeCallbacks.delete(this.cb);
  }
}

function triggerResize(width: number) {
  observedWidth = width;
  act(() => {
    resizeCallbacks.forEach((cb) => {
      cb([{ contentRect: { width } as DOMRectReadOnly } as ResizeObserverEntry], {} as ResizeObserver);
    });
  });
}

function sampleBuffer(tag = 1): ArrayBuffer {
  return new Uint8Array([0x50, 0x4b, 0x03, 0x04, tag, 0x00, 0x00, 0x00]).buffer;
}

const SAMPLE_REVISIONS: DocxRevisionEntry[] = [
  {
    id: 'rev2-1',
    type: 'insert',
    family: 'content_insert',
    author: '李顾问',
    date: '2026-12-28T10:15:00Z',
    text: '新增',
  },
];

const SAMPLE_COMMENTS: DocxCommentEntry[] = [
  {
    anchorId: 'cmt:1',
    id: 1,
    author: '张律师',
    date: '2026-12-29T14:25:00Z',
    text: '请核对违约金上限',
  },
  {
    anchorId: 'cmt:2',
    id: 2,
    author: '王合伙人',
    date: '2026-12-29T15:00:00Z',
    text: '同意按 20% 封顶',
    parentAnchorId: 'cmt:1',
  },
];

function hydrateIframeDoc(iframe: HTMLIFrameElement) {
  const srcDoc = iframe.getAttribute('srcdoc') || '';
  const doc = document.implementation.createHTMLDocument('docx');
  doc.open();
  doc.write(srcDoc);
  doc.close();
  Object.defineProperty(iframe, 'contentDocument', { configurable: true, get: () => doc });
  Object.defineProperty(iframe, 'contentWindow', { configurable: true, get: () => window });
  fireEvent.load(iframe);
  return doc;
}

const originalWorker = globalThis.Worker;
const originalRO = globalThis.ResizeObserver;

beforeEach(() => {
  resetDocxEngineForTests();
  MockWorker.instances = [];
  MockWorker.handler = null;
  MockWorker.skipReady = false;
  MockWorker.failInitError = null;
  MockWorker.onConstruct = null;
  observedWidth = 960;
  resizeCallbacks.clear();
  globalThis.Worker = MockWorker as unknown as typeof Worker;
  globalThis.ResizeObserver = ControlledResizeObserver as unknown as typeof ResizeObserver;
});

afterEach(() => {
  resetDocxEngineForTests();
  globalThis.Worker = originalWorker;
  globalThis.ResizeObserver = originalRO;
  vi.restoreAllMocks();
});

describe('@tilo-ui/content-kit/docx', () => {
  it('无修订无批注时纯净渲染，不展示审阅条且回调 onNumPagesChange(null)', async () => {
    const onNumPagesChange = vi.fn();
    const onStatsChange = vi.fn();
    const buf = sampleBuffer(1);

    render(
      <DocxPreview
        data={buf}
        workerUrl="/docxodus/docxodus.worker.js"
        wasmBasePath="/docxodus/wasm/"
        defaultPaginated={false}
        showPaginationToggle={false}
        onNumPagesChange={onNumPagesChange}
        onStatsChange={onStatsChange}
        testId="docx-preview"
      />,
    );

    await waitFor(() => expect(screen.getByTestId('docx-preview-iframe')).toBeInTheDocument());
    expect(screen.queryByTestId('docx-review-toolbar')).toBeNull();
    expect(screen.queryByTestId('docx-comments-sidebar')).toBeNull();
    expect(onNumPagesChange).toHaveBeenCalledWith(null);
    expect(onStatsChange).toHaveBeenCalledWith({
      revisionsCount: 0,
      commentsCount: 0,
      hasReviewMarks: false,
    });
    // 原始缓存 buffer 未被 detach，且 3 个 RPC 均通过 Transferable 移交拷贝后的 buffer
    expect(buf.byteLength).toBe(8);
    const worker = MockWorker.instances[0];
    const rpcTypes = ['convertDocxToHtml', 'getRevisions', 'getComments'];
    for (const rpcType of rpcTypes) {
      const idx = worker.messages.findIndex((m) => m.type === rpcType);
      expect(idx).toBeGreaterThanOrEqual(0);
      const sentBytes = worker.messages[idx].documentBytes!;
      expect(sentBytes.buffer).not.toBe(buf);
      expect(worker.transfers[idx]).toEqual([sentBytes.buffer]);
    }
  });

  it('含修订与批注时显式传 renderTrackedChanges: true，宽屏渲染侧栏线程、剥离 title 并双向联动', async () => {
    MockWorker.handler = (msg, post) => {
      if (msg.type === 'getRevisions') {
        queueMicrotask(() => post({ id: msg.id, type: 'getRevisions', success: true, revisions: SAMPLE_REVISIONS }));
        return true;
      }
      if (msg.type === 'getComments') {
        queueMicrotask(() => post({ id: msg.id, type: 'getComments', success: true, comments: SAMPLE_COMMENTS }));
        return true;
      }
      return false;
    };

    const ref = React.createRef<DocxPreviewHandle>();
    render(
      <DocxPreview
        ref={ref}
        data={sampleBuffer(2)}
        workerUrl="/docxodus/docxodus.worker.js"
        wasmBasePath="/docxodus/wasm/"
        testId="docx-preview"
      />,
    );

    await waitFor(() => expect(screen.getByTestId('docx-comments-sidebar')).toBeInTheDocument());
    const worker = MockWorker.instances[0];
    const convertCall = worker.messages.find((m) => m.type === 'convertDocxToHtml');
    expect(convertCall?.options).toMatchObject({
      renderTrackedChanges: true,
      showInsertionsAndDeletions: true,
      showDeletedContent: true,
      showFormattingChanges: true,
      revisionPresentation: 1,
      commentRenderMode: 1,
      paginationMode: 0,
      renderHeadersAndFooters: true,
      renderFootnotesAndEndnotes: true,
      documentLanguage: 'zh-CN',
    });

    expect(screen.getByTestId('docx-review-toolbar')).not.toHaveTextContent('修订 1');
    expect(screen.getByTestId('docx-review-toolbar')).not.toHaveTextContent('批注 2');
    expect(screen.getByTestId('docx-comments-sidebar')).toBeInTheDocument();
    expect(screen.getByText('请核对违约金上限')).toBeInTheDocument();
    expect(screen.getByText('同意按 20% 封顶')).toBeInTheDocument();
    expect(screen.getByTestId('docx-comment-replies-1')).toHaveTextContent('同意按 20% 封顶');

    const iframe = screen.getByTestId('docx-preview-iframe') as HTMLIFrameElement;
    const doc = hydrateIframeDoc(iframe);
    const highlight = doc.querySelector<HTMLElement>(
      'span.comment-highlight[data-comment-id="1"]',
    )!;
    expect(highlight.getAttribute('title')).toBeNull();

    // 侧栏点击批注定位正文
    fireEvent.click(screen.getByTestId('docx-comment-card-1'));
    expect(highlight.classList.contains('tk-docx-active-hit')).toBe(true);

    // 正文点击批注反向高亮侧栏
    act(() => {
      highlight.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    });
    expect(screen.getByTestId('docx-comment-card-1')).toHaveAttribute('data-active', 'true');

    // 命令式句柄
    expect(ref.current?.scrollToComment(1)).toBe(true);
    expect(ref.current?.scrollToText('正文')).toBe(true);

    // 切换定稿视图：复用同一 Worker，四项修订开关置 false
    fireEvent.click(screen.getByTestId('docx-toggle-revisions'));
    await waitFor(() => {
      const calls = worker.messages.filter((m) => m.type === 'convertDocxToHtml');
      expect(calls).toHaveLength(2);
      expect(calls[1].options).toMatchObject({
        renderTrackedChanges: false,
        showInsertionsAndDeletions: false,
        showDeletedContent: false,
        showFormattingChanges: false,
      });
    });
    expect(MockWorker.instances).toHaveLength(1);

    // 切换隐藏批注：不触发额外 convertDocxToHtml，不改动 srcdoc（零重载），title 维持剥离且点击禁用
    const srcDocBeforeHide = iframe.getAttribute('srcdoc');
    fireEvent.click(screen.getByTestId('docx-toggle-comments'));
    expect(worker.messages.filter((m) => m.type === 'convertDocxToHtml')).toHaveLength(2);
    expect(iframe.getAttribute('srcdoc')).toBe(srcDocBeforeHide);
    expect(screen.queryByTestId('docx-comments-sidebar')).toBeNull();
    expect(doc.documentElement.classList.contains('tk-docx-hide-comments')).toBe(true);
    expect(highlight.getAttribute('title')).toBeNull();

    // 隐藏态点击正文批注不重新激活高亮
    highlight.classList.remove('tk-docx-active-hit');
    act(() => {
      highlight.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    });
    expect(highlight.classList.contains('tk-docx-active-hit')).toBe(false);
    expect(ref.current?.scrollToComment(1)).toBe(false);
  });

  it('宽窄动态切换后点击监听读取最新状态且 iframe 高度重算', async () => {
    MockWorker.handler = (msg, post) => {
      if (msg.type === 'getComments') {
        queueMicrotask(() => post({ id: msg.id, type: 'getComments', success: true, comments: SAMPLE_COMMENTS }));
        return true;
      }
      return false;
    };

    render(
      <DocxPreview
        data={sampleBuffer(31)}
        workerUrl="/docxodus/docxodus.worker.js"
        wasmBasePath="/docxodus/wasm/"
        defaultPaginated={false}
      />,
    );
    await waitFor(() => expect(screen.getByTestId('docx-comments-sidebar')).toBeInTheDocument());
    const iframe = screen.getByTestId('docx-preview-iframe') as HTMLIFrameElement;
    const doc = hydrateIframeDoc(iframe);
    let bodyHeight = 620;
    Object.defineProperty(doc.body, 'scrollHeight', { configurable: true, get: () => bodyHeight });

    // 宽屏 → 窄屏：内容回流增高且点击正文批注应弹出抽屉
    bodyHeight = 980;
    triggerResize(520);
    await waitFor(() => expect(iframe.style.height).toBe('1004px'));

    const highlight = doc.querySelector<HTMLElement>('span.comment-highlight[data-comment-id="1"]')!;
    act(() => {
      highlight.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    });
    await waitFor(() => expect(screen.getByTestId('docx-comments-drawer')).toBeInTheDocument());

    // 窄屏 → 宽屏：收起抽屉、高度随正文回流收缩，重复触发不棘轮递增
    bodyHeight = 620;
    triggerResize(960);
    await waitFor(() => expect(screen.getByTestId('docx-comments-sidebar')).toBeInTheDocument());
    expect(screen.queryByTestId('docx-comments-drawer')).toBeNull();
    expect(iframe.style.height).toBe('644px');
    triggerResize(960);
    expect(iframe.style.height).toBe('644px');
  });

  it('长文档定位驱动最近可滚动宿主容器 scrollTop/scrollTo', async () => {
    MockWorker.handler = (msg, post) => {
      if (msg.type === 'getComments') {
        queueMicrotask(() => post({ id: msg.id, type: 'getComments', success: true, comments: SAMPLE_COMMENTS }));
        return true;
      }
      return false;
    };

    const ref = React.createRef<DocxPreviewHandle>();
    const { container } = render(
      <div data-testid="host-scroller" style={{ overflowY: 'auto', height: '400px' }}>
        <DocxPreview
          ref={ref}
          data={sampleBuffer(41)}
          workerUrl="/docxodus/docxodus.worker.js"
          wasmBasePath="/docxodus/wasm/"
          defaultPaginated={false}
        />
      </div>,
    );
    const scroller = container.querySelector('[data-testid="host-scroller"]') as HTMLDivElement;
    Object.defineProperty(scroller, 'clientHeight', { configurable: true, value: 400 });
    Object.defineProperty(scroller, 'scrollHeight', { configurable: true, value: 2400 });
    const scrollToSpy = vi.fn();
    scroller.scrollTo = scrollToSpy;
    scroller.getBoundingClientRect = () =>
      ({ top: 0, bottom: 400, left: 0, right: 900, width: 900, height: 400 } as DOMRect);

    await waitFor(() => expect(screen.getByTestId('docx-comments-sidebar')).toBeInTheDocument());
    const iframe = screen.getByTestId('docx-preview-iframe') as HTMLIFrameElement;
    iframe.getBoundingClientRect = () =>
      ({ top: 100, bottom: 2100, left: 0, right: 640, width: 640, height: 2000 } as DOMRect);
    const doc = hydrateIframeDoc(iframe);
    const highlight = doc.querySelector<HTMLElement>('span.comment-highlight[data-comment-id="1"]')!;
    highlight.getBoundingClientRect = () =>
      ({ top: 1200, bottom: 1220, left: 20, right: 100, width: 80, height: 20 } as DOMRect);

    fireEvent.click(screen.getByTestId('docx-comment-card-1'));
    expect(scrollToSpy).toHaveBeenCalledWith({
      top: expect.any(Number),
      behavior: 'smooth',
    });
    expect(scrollToSpy.mock.calls[0][0].top).toBeGreaterThan(0);

    scrollToSpy.mockClear();
    expect(ref.current?.scrollToText('正文')).toBe(true);
    expect(scrollToSpy).toHaveBeenCalledWith({
      top: expect.any(Number),
      behavior: 'smooth',
    });

    // 无 scrollTo 时回退写入 scrollTop
    scroller.scrollTo = undefined as unknown as typeof scroller.scrollTo;
    scroller.scrollTop = 0;
    expect(ref.current?.scrollToComment(1)).toBe(true);
    expect(scroller.scrollTop).toBeGreaterThan(0);
  });

  it('invalidateDocxEngine 仅终止目标实例，超时会终止对应 Worker', async () => {
    await getDocxEngineClient('/w/a.js', '/wasm/a/');
    await getDocxEngineClient('/w/b.js', '/wasm/b/');
    expect(MockWorker.instances).toHaveLength(2);
    const [workerA, workerB] = MockWorker.instances;

    invalidateDocxEngine('/w/a.js', '/wasm/a/');
    expect(workerA.terminated).toBe(true);
    expect(workerB.terminated).toBe(false);

    // 验证请求超时直接终止 Worker 并清缓存
    vi.useFakeTimers();
    try {
      MockWorker.handler = (msg) => msg.type === 'getRevisions';
      const pending = getDocxEngineClient('/w/b.js', '/wasm/b/').then((c) =>
        c.getRevisions(sampleBuffer(99)),
      );
      const assertion = expect(pending).rejects.toThrow('超时');
      await vi.advanceTimersByTimeAsync(60_500);
      await assertion;
      expect(workerB.terminated).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it('窄屏切为行内高亮与可展开批注列表', async () => {
    observedWidth = 520;
    MockWorker.handler = (msg, post) => {
      if (msg.type === 'getComments') {
        queueMicrotask(() => post({ id: msg.id, type: 'getComments', success: true, comments: SAMPLE_COMMENTS }));
        return true;
      }
      return false;
    };

    render(
      <DocxPreview
        data={sampleBuffer(3)}
        workerUrl="/docxodus/docxodus.worker.js"
        wasmBasePath="/docxodus/wasm/"
      />,
    );

    await waitFor(() => expect(screen.getByTestId('docx-review-toolbar')).toBeInTheDocument());
    expect(screen.queryByTestId('docx-comments-sidebar')).toBeNull();
    fireEvent.click(screen.getByTestId('docx-expand-comments-btn'));
    expect(screen.getByTestId('docx-comments-drawer')).toBeInTheDocument();
    expect(screen.getByText('请核对违约金上限')).toBeInTheDocument();

    // 动态变宽自动切回右侧边栏，不重载 Worker
    triggerResize(960);
    await waitFor(() => expect(screen.getByTestId('docx-comments-sidebar')).toBeInTheDocument());
    expect(MockWorker.instances).toHaveLength(1);
  });

  it('iframe 内外链点击新窗口打开，#锚点不触发宿主跳转', async () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    render(
      <DocxPreview
        data={sampleBuffer(4)}
        workerUrl="/docxodus/docxodus.worker.js"
        wasmBasePath="/docxodus/wasm/"
      />,
    );
    await waitFor(() => expect(screen.getByTestId('docx-preview-iframe')).toBeInTheDocument());
    const doc = hydrateIframeDoc(screen.getByTestId('docx-preview-iframe') as HTMLIFrameElement);

    const ext = doc.getElementById('ext-link') as HTMLAnchorElement;
    act(() => {
      ext.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    });
    expect(openSpy).toHaveBeenCalledWith('https://example.com/law', '_blank', 'noopener,noreferrer');

    openSpy.mockClear();
    const anchor = doc.getElementById('internal-anchor-link') as HTMLAnchorElement;
    act(() => {
      anchor.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    });
    expect(openSpy).not.toHaveBeenCalled();
  });

  it('并发切换文档时丢弃过期返回结果', async () => {
    const resolvers: Array<() => void> = [];
    let callIdx = 0;
    MockWorker.handler = (msg, post) => {
      if (msg.type === 'convertDocxToHtml') {
        const cur = ++callIdx;
        resolvers.push(() =>
          post({
            id: msg.id,
            type: 'convertDocxToHtml',
            success: true,
            html: `<!DOCTYPE html><html><head></head><body><p>文档-${cur}</p></body></html>`,
          }),
        );
        return true;
      }
      return false;
    };

    const { rerender } = render(
      <DocxPreview
        data={sampleBuffer(10)}
        workerUrl="/docxodus/docxodus.worker.js"
        wasmBasePath="/docxodus/wasm/"
      />,
    );
    await waitFor(() => expect(resolvers).toHaveLength(1));

    rerender(
      <DocxPreview
        data={sampleBuffer(11)}
        workerUrl="/docxodus/docxodus.worker.js"
        wasmBasePath="/docxodus/wasm/"
      />,
    );
    await waitFor(() => expect(resolvers).toHaveLength(2));

    // 先返回新文档，再返回旧文档
    act(() => resolvers[1]());
    await waitFor(() =>
      expect(screen.getByTestId('docx-preview-iframe').getAttribute('srcdoc')).toContain('文档-2'),
    );
    act(() => resolvers[0]());
    await waitFor(() =>
      expect(screen.getByTestId('docx-preview-iframe').getAttribute('srcdoc')).toContain('文档-2'),
    );
    expect(screen.getByTestId('docx-preview-iframe').getAttribute('srcdoc')).not.toContain('文档-1');
  });

  it('初始化失败展示中文重试按钮，点击重试重建 Worker 并恢复渲染', async () => {
    MockWorker.failInitError = 'boom';
    render(
      <DocxPreview
        data={sampleBuffer(20)}
        workerUrl="/docxodus/docxodus.worker.js"
        wasmBasePath="/docxodus/wasm/"
      />,
    );

    await waitFor(() => expect(screen.getByTestId('docx-preview-error')).toBeInTheDocument());
    expect(screen.getByTestId('docx-preview-error')).not.toHaveTextContent(/WASM|Worker|Docxodus/i);

    MockWorker.failInitError = null;
    fireEvent.click(screen.getByTestId('docx-preview-retry-btn'));
    await waitFor(() => expect(screen.getByTestId('docx-preview-iframe')).toBeInTheDocument());
    expect(MockWorker.instances.length).toBeGreaterThanOrEqual(2);
  });

  it('受控 html 直渲不创建 Worker，空态安全渲染，并支持 renderMarkdownView 插槽', async () => {
    const { rerender } = render(<DocxPreview />);
    expect(screen.getByTestId('docx-preview-empty')).toBeInTheDocument();
    expect(MockWorker.instances).toHaveLength(0);

    const renderMarkdownView = vi.fn((h: string) => <div data-testid="md-slot">{h}</div>);
    rerender(
      <DocxPreview
        html="<!DOCTYPE html><html><head></head><body><p>直渲正文</p></body></html>"
        renderMarkdownView={renderMarkdownView}
      />,
    );
    expect(MockWorker.instances).toHaveLength(0);
    expect(screen.getByTestId('docx-preview-iframe')).toBeInTheDocument();

    expect(screen.getByTestId('docx-view-mode-markdown')).toHaveTextContent('纯文本视图');
    fireEvent.click(screen.getByTestId('docx-view-mode-markdown'));
    expect(screen.getByTestId('md-slot')).toHaveTextContent('直渲正文');
  });

  it('宽窄屏批注/修订双 Tab、作者筛选、操作回调及双属性锚点定位', async () => {
    const onResolveRevisions = vi.fn();
    const ref = React.createRef<DocxPreviewHandle>();
    const mixedRevs: DocxRevisionEntry[] = [
      {
        id: 'rev-a',
        type: 'insert',
        family: 'content_insert',
        author: '张律师',
        text: '新增条款',
        anchorId: 'p:body:anchor001',
      },
      {
        id: 'rev-b',
        type: 'delete',
        family: 'content_delete',
        author: '李顾问',
        text: '删除旧文',
        anchorId: 'p:body:anchor002',
      },
    ];

    render(
      <DocxPreview
        ref={ref}
        html={'<!DOCTYPE html><html><head></head><body><p data-anchor="anchor001" data-source-anchor-id="p:body:anchor001">新增条款</p><p data-anchor="anchor002">删除旧文</p></body></html>'}
        revisions={mixedRevs}
        comments={SAMPLE_COMMENTS}
        defaultPaginated={false}
        onResolveRevisions={onResolveRevisions}
      />,
    );

    const iframe = screen.getByTestId('docx-preview-iframe') as HTMLIFrameElement;
    const doc = hydrateIframeDoc(iframe);

    // 宽屏双 Tab 切换至修订并筛选作者
    fireEvent.click(screen.getByTestId('docx-panel-tab-revisions'));
    expect(screen.getByTestId('docx-revision-card-rev-a')).toBeInTheDocument();
    expect(screen.getByTestId('docx-revision-card-rev-b')).toBeInTheDocument();

    fireEvent.change(screen.getByTestId('docx-revision-author-filter'), {
      target: { value: '张律师' },
    });
    expect(screen.getByTestId('docx-revision-card-rev-a')).toBeInTheDocument();
    expect(screen.queryByTestId('docx-revision-card-rev-b')).toBeNull();

    // 勾选并触发接受回调
    fireEvent.click(screen.getByTestId('docx-revision-check-rev-a'));
    fireEvent.click(screen.getByTestId('docx-revision-accept-btn'));
    expect(onResolveRevisions).toHaveBeenCalledWith(['rev-a'], 'accept');

    // scrollToAnchor：命中 data-source-anchor-id 与去前缀 data-anchor
    expect(ref.current?.scrollToAnchor('p:body:anchor001')).toBe(true);
    expect(doc.querySelector('[data-anchor="anchor001"]')?.classList.contains('tk-docx-active-hit')).toBe(true);

    expect(ref.current?.scrollToAnchor('p:body:anchor002')).toBe(true);
    expect(doc.querySelector('[data-anchor="anchor002"]')?.classList.contains('tk-docx-active-hit')).toBe(true);

    // 窄屏支持批注与修订抽屉入口
    triggerResize(520);
    await waitFor(() => expect(screen.getByTestId('docx-expand-comments-btn')).toHaveTextContent('批注与修订'));
    fireEvent.click(screen.getByTestId('docx-expand-comments-btn'));
    expect(screen.getByTestId('docx-panel-tab-revisions')).toBeInTheDocument();
    expect(screen.getByTestId('docx-revisions-drawer')).toBeInTheDocument();
  });

  it('开启分页视图切换时复用同一 Worker 并仅重转 HTML', async () => {
    render(
      <DocxPreview
        data={sampleBuffer(77)}
        workerUrl="/docxodus/docxodus.worker.js"
        wasmBasePath="/docxodus/wasm/"
        defaultPaginated={false}
      />,
    );

    await waitFor(() => expect(screen.getByTestId('docx-toggle-pagination')).toBeInTheDocument());
    const worker = MockWorker.instances[0];
    expect(worker.messages.filter((m) => m.type === 'convertDocxToHtml')[0].options?.paginationMode).toBe(0);

    fireEvent.click(screen.getByTestId('docx-toggle-pagination'));
    await waitFor(() => {
      const calls = worker.messages.filter((m) => m.type === 'convertDocxToHtml');
      expect(calls).toHaveLength(2);
      expect(calls[1].options?.paginationMode).toBe(1);
    });
    expect(worker.messages.filter((m) => m.type === 'getRevisions')).toHaveLength(1);
    expect(MockWorker.instances).toHaveLength(1);
  });

  it('分页模式展开横竖分节并确保锚点/文本定位命中可见分页容器而非隐藏 staging', async () => {
    const paginatedHtml = [
      '<!DOCTYPE html><html><head></head><body>',
      '<div id="pagination-staging" class="page-staging">',
      '<div data-section-index="0" data-page-width="595.3" data-page-height="841.9" data-content-width="470" data-content-height="700">',
      '<p data-anchor="p0-a1" data-source-anchor-id="p:body:p0-a1">第一节竖排正文</p>',
      '</div>',
      '<div data-section-index="1" data-page-width="841.9" data-page-height="595.3" data-content-width="720" data-content-height="460">',
      '<p data-anchor="p1-a1" data-source-anchor-id="p:body:p1-a1">第二节横排附表</p>',
      '</div>',
      '</div>',
      '<div id="pagination-container" class="page-container"></div>',
      '</body></html>',
    ].join('');

    const onNumPagesChange = vi.fn();
    const ref = React.createRef<DocxPreviewHandle>();
    render(
      <DocxPreview
        ref={ref}
        html={paginatedHtml}
        paginated
        onNumPagesChange={onNumPagesChange}
      />,
    );

    const iframe = screen.getByTestId('docx-preview-iframe') as HTMLIFrameElement;
    const doc = hydrateIframeDoc(iframe);
    const container = doc.getElementById('pagination-container')!;
    const staging = doc.getElementById('pagination-staging')!;
    const boxes = container.querySelectorAll('.page-box');
    expect(boxes).toHaveLength(2);
    expect(boxes[1].getAttribute('data-orientation')).toBe('landscape');
    expect(onNumPagesChange).toHaveBeenCalledWith(2);

    expect(ref.current?.scrollToAnchor('p:body:p1-a1')).toBe(true);
    expect(container.querySelector('[data-anchor="p1-a1"]')?.classList.contains('tk-docx-active-hit')).toBe(true);
    expect(staging.querySelector('[data-anchor="p1-a1"]')?.classList.contains('tk-docx-active-hit')).toBe(false);

    expect(ref.current?.scrollToText('第一节竖排正文')).toBe(true);
    expect(container.querySelector('[data-anchor="p0-a1"]')?.classList.contains('tk-docx-active-hit')).toBe(true);
    expect(staging.querySelector('[data-anchor="p0-a1"]')?.classList.contains('tk-docx-active-hit')).toBe(false);
  });

  it('传入 onPaginateDocument 钩子时优先使用自定义分页结果并回传页数', async () => {
    const paginatedHtml = [
      '<!DOCTYPE html><html><head></head><body>',
      '<div id="pagination-staging"><p>测试段落</p></div>',
      '<div id="pagination-container"></div>',
      '</body></html>',
    ].join('');

    const onNumPagesChange = vi.fn();
    const onPaginateDocument = vi.fn((doc: Document, container: HTMLElement) => {
      const p = doc.createElement('div');
      p.className = 'custom-page';
      p.textContent = '自定义页';
      container.appendChild(p);
      return 5;
    });

    render(
      <DocxPreview
        html={paginatedHtml}
        paginated
        onPaginateDocument={onPaginateDocument}
        onNumPagesChange={onNumPagesChange}
      />,
    );

    const iframe = screen.getByTestId('docx-preview-iframe') as HTMLIFrameElement;
    const doc = hydrateIframeDoc(iframe);
    expect(onPaginateDocument).toHaveBeenCalledTimes(1);
    expect(doc.getElementById('pagination-container')?.querySelector('.custom-page')).not.toBeNull();
    expect(onNumPagesChange).toHaveBeenCalledWith(5);
  });

  it('无 href 的 a.comment-marker 点击联动批注高亮与窄屏抽屉，宽屏剥离 title 且切窄恢复', async () => {
    MockWorker.handler = (msg, post) => {
      if (msg.type === 'getComments') {
        post({
          id: msg.id,
          type: 'getComments',
          success: true,
          comments: [
            {
              anchorId: 'c1',
              id: 1,
              author: '张律师',
              initials: '张',
              date: '2026-12-30T10:00:00Z',
              text: '批注一',
              resolved: false,
            },
          ],
        });
        return true;
      }
      return false;
    };

    render(
      <DocxPreview
        data={sampleBuffer(4)}
        workerUrl="/docxodus/docxodus.worker.js"
        wasmBasePath="/docxodus/wasm/"
      />,
    );
    await waitFor(() => expect(screen.getByTestId('docx-comments-sidebar')).toBeInTheDocument());
    const iframe = screen.getByTestId('docx-preview-iframe') as HTMLIFrameElement;
    const doc = hydrateIframeDoc(iframe);
    const marker = doc.getElementById('comment-ref-1') as HTMLElement;
    expect(marker.hasAttribute('href')).toBe(false);
    // 宽屏右侧栏开启时，marker 原生 title 应被剥离
    expect(marker.hasAttribute('title')).toBe(false);

    // 切窄屏后恢复 title
    triggerResize(520);
    await waitFor(() => expect(screen.getByTestId('docx-expand-comments-btn')).toBeInTheDocument());
    expect(marker.getAttribute('title')).toBe('张律师: 批注一');

    // 点击无 href marker：自动打开窄屏抽屉并高亮批注正文
    act(() => {
      marker.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    });
    await waitFor(() => expect(screen.getByTestId('docx-comments-drawer')).toBeInTheDocument());
    expect(
      doc.querySelector('[data-comment-id="1"]')?.classList.contains('tk-docx-active-hit'),
    ).toBe(true);
  });

  it('批注二级及更深回复全部归属根线程渲染，且环路引用安全不死循环', async () => {
    render(
      <DocxPreview
        html="<p>测试正文</p>"
        comments={[
          { anchorId: 'c1', id: 1, author: '甲', initials: '甲', text: '根批注', resolved: false },
          { anchorId: 'c2', id: 2, author: '乙', initials: '乙', text: '一级回复', parentAnchorId: 'c1', resolved: false },
          { anchorId: 'c3', id: 3, author: '丙', initials: '丙', text: '二级回复', parentAnchorId: 'c2', resolved: false },
          { anchorId: 'c4', id: 4, author: '丁', initials: '丁', text: '三级回复', parentAnchorId: 'c3', resolved: false },
          { anchorId: 'cyc-a', id: 5, author: '戊', initials: '戊', text: '环路A', parentAnchorId: 'cyc-b', resolved: false },
          { anchorId: 'cyc-b', id: 6, author: '己', initials: '己', text: '环路B', parentAnchorId: 'cyc-a', resolved: false },
        ]}
      />,
    );

    const panel = await screen.findByTestId('docx-comments-sidebar');
    expect(panel).toHaveTextContent('根批注');
    expect(panel).toHaveTextContent('一级回复');
    expect(panel).toHaveTextContent('二级回复');
    expect(panel).toHaveTextContent('三级回复');
    expect(panel).toHaveTextContent('环路A');
    expect(panel).toHaveTextContent('环路B');
  });

  it('切换新文档时立即清空旧修订/批注计数与旧纸面，避免加载期残留', async () => {
    let docCount = 0;
    let resolveSecond: (() => void) | null = null;
    MockWorker.handler = (msg, post) => {
      if (msg.type === 'convertDocxToHtml') {
        docCount += 1;
        if (docCount === 1) {
          post({
            id: msg.id,
            type: 'convertDocxToHtml',
            success: true,
            html: '<!DOCTYPE html><html><head></head><body><p>文档甲</p></body></html>',
          });
        } else {
          resolveSecond = () =>
            post({
              id: msg.id,
              type: 'convertDocxToHtml',
              success: true,
              html: '<!DOCTYPE html><html><head></head><body><p>文档乙</p></body></html>',
            });
        }
        return true;
      }
      if (msg.type === 'getRevisions') {
        post({
          id: msg.id,
          type: 'getRevisions',
          success: true,
          revisions:
            docCount === 1
              ? [{ id: 'r1', type: 'Insertion', family: 'insertion', author: '甲', text: '增', anchorId: 'a1' }]
              : [],
        });
        return true;
      }
      if (msg.type === 'getComments') {
        post({
          id: msg.id,
          type: 'getComments',
          success: true,
          comments:
            docCount === 1
              ? [{ anchorId: 'c1', id: 1, author: '甲', initials: '甲', text: '旧批注', resolved: false }]
              : [],
        });
        return true;
      }
      return false;
    };

    const { rerender } = render(
      <DocxPreview
        data={sampleBuffer(4)}
        workerUrl="/docxodus/docxodus.worker.js"
        wasmBasePath="/docxodus/wasm/"
      />,
    );
    await waitFor(() => expect(screen.getByTestId('docx-review-toolbar')).toBeInTheDocument());
    expect(screen.getByTestId('docx-comments-sidebar')).toHaveTextContent('旧批注');

    // 切换到新文档（HTML 挂起未返回）：加载期旧工具栏与旧纸面 iframe 必须立即清空
    rerender(
      <DocxPreview
        data={sampleBuffer(8)}
        workerUrl="/docxodus/docxodus.worker.js"
        wasmBasePath="/docxodus/wasm/"
        showPaginationToggle={false}
        showPageNavigation={false}
      />,
    );
    await waitFor(() => expect(resolveSecond).not.toBeNull());
    expect(screen.queryByTestId('docx-review-toolbar')).toBeNull();
    expect(screen.queryByTestId('docx-comments-sidebar')).toBeNull();
    expect(screen.queryByTestId('docx-preview-iframe')).toBeNull();

    // 文档乙返回后仅渲染文档乙（无旧批注/修订）
    await act(async () => {
      resolveSecond?.();
    });
    await waitFor(() => expect(screen.getByTestId('docx-preview-iframe')).toBeInTheDocument());
    expect(screen.getByTestId('docx-preview-iframe').getAttribute('srcdoc')).toContain('文档乙');
    expect(screen.queryByTestId('docx-review-toolbar')).toBeNull();
    expect(screen.queryByTestId('docx-comments-sidebar')).toBeNull();
  });

  it('只读传入受控 paginated={false}（无 onPaginatedChange 与审阅标记）时不渲染空工具栏', () => {
    render(<DocxPreview html="<p>纯净正文</p>" paginated={false} />);
    expect(screen.getByTestId('docx-preview-iframe')).toBeInTheDocument();
    expect(screen.queryByTestId('docx-review-toolbar')).toBeNull();
  });

  it('工具栏显隐控制：默认流式且隐藏数量徽章，支持仅保留定稿切换或完全隐藏工具栏', async () => {
    observedWidth = 520;
    const renderMarkdownView = vi.fn((h: string) => <div data-testid="md-slot">{h}</div>);
    const { rerender } = render(
      <DocxPreview
        html={'<!DOCTYPE html><html><head></head><body><div data-section-index="0" data-page-width="595.3" data-page-height="841.9"><p>正文</p></div></body></html>'}
        revisions={SAMPLE_REVISIONS}
        comments={SAMPLE_COMMENTS}
        onShowRevisionsChange={vi.fn()}
        renderMarkdownView={renderMarkdownView}
        showReviewStats={false}
        showPageNavigation={false}
        showPaginationToggle={false}
        showViewModeToggle={false}
        showCommentToggle={false}
        showSidePanelToggle={false}
        showRevisionToggle
      />,
    );

    const toolbar = await screen.findByTestId('docx-review-toolbar');
    expect(toolbar).toHaveTextContent('切换定稿视图');
    expect(toolbar).not.toHaveTextContent('修订 1');
    expect(toolbar).not.toHaveTextContent('批注 2');
    expect(screen.queryByTestId('docx-toggle-pagination')).toBeNull();
    expect(screen.queryByTestId('docx-page-indicator')).toBeNull();
    expect(screen.queryByTestId('docx-view-mode-markdown')).toBeNull();
    expect(screen.queryByTestId('docx-toggle-comments')).toBeNull();
    expect(screen.queryByTestId('docx-expand-comments-btn')).toBeNull();

    // 开启 showReviewStats 时恢复显示修订/批注数量
    rerender(
      <DocxPreview
        html={'<!DOCTYPE html><html><head></head><body><p>正文</p></body></html>'}
        revisions={SAMPLE_REVISIONS}
        comments={SAMPLE_COMMENTS}
        onShowRevisionsChange={vi.fn()}
        showReviewStats
      />,
    );
    expect(screen.getByTestId('docx-review-toolbar')).toHaveTextContent('修订 1');
    expect(screen.getByTestId('docx-review-toolbar')).toHaveTextContent('批注 2');

    // showToolbar={false} 彻底隐藏整条工具栏
    rerender(
      <DocxPreview
        html={'<!DOCTYPE html><html><head></head><body><p>正文</p></body></html>'}
        revisions={SAMPLE_REVISIONS}
        comments={SAMPLE_COMMENTS}
        onShowRevisionsChange={vi.fn()}
        showToolbar={false}
      />,
    );
    expect(screen.queryByTestId('docx-review-toolbar')).toBeNull();

    // 无修订时仅开启 showRevisionToggle 也不渲染空工具栏
    rerender(
      <DocxPreview
        html={'<!DOCTYPE html><html><head></head><body><p>纯净正文</p></body></html>'}
        revisions={[]}
        comments={SAMPLE_COMMENTS}
        showReviewStats={false}
        showPageNavigation={false}
        showPaginationToggle={false}
        showViewModeToggle={false}
        showCommentToggle={false}
        showSidePanelToggle={false}
        showRevisionToggle
      />,
    );
    expect(screen.queryByTestId('docx-review-toolbar')).toBeNull();
  });

  it('切文档 A→B（未完成）→切回 A 时重新拉取修订与批注，避免侧栏与统计为空', async () => {
    const bufA = sampleBuffer(51);
    const bufB = sampleBuffer(52);
    let revCalls = 0;
    let cmtCalls = 0;
    let resolveB: (() => void) | null = null;
    const onStatsChange = vi.fn();

    MockWorker.handler = (msg, post) => {
      const isB = msg.documentBytes?.[4] === 52;
      if (msg.type === 'convertDocxToHtml') {
        if (isB) {
          resolveB = () =>
            post({
              id: msg.id,
              type: 'convertDocxToHtml',
              success: true,
              html: '<!DOCTYPE html><html><head></head><body><p>文档B</p></body></html>',
            });
        } else {
          queueMicrotask(() =>
            post({
              id: msg.id,
              type: 'convertDocxToHtml',
              success: true,
              html: '<!DOCTYPE html><html><head></head><body><p>文档A</p></body></html>',
            }),
          );
        }
        return true;
      }
      if (msg.type === 'getRevisions') {
        if (!isB) revCalls += 1;
        queueMicrotask(() =>
          post({
            id: msg.id,
            type: 'getRevisions',
            success: true,
            revisions: isB ? [] : SAMPLE_REVISIONS,
          }),
        );
        return true;
      }
      if (msg.type === 'getComments') {
        if (!isB) cmtCalls += 1;
        queueMicrotask(() =>
          post({
            id: msg.id,
            type: 'getComments',
            success: true,
            comments: isB ? [] : SAMPLE_COMMENTS,
          }),
        );
        return true;
      }
      return false;
    };

    const { rerender } = render(
      <DocxPreview
        data={bufA}
        workerUrl="/docxodus/docxodus.worker.js"
        wasmBasePath="/docxodus/wasm/"
        onStatsChange={onStatsChange}
      />,
    );
    await waitFor(() => expect(screen.getByTestId('docx-comments-sidebar')).toBeInTheDocument());
    expect(revCalls).toBe(1);
    expect(cmtCalls).toBe(1);

    // 切至 B（挂起不返回），立即切回 A
    rerender(
      <DocxPreview
        data={bufB}
        workerUrl="/docxodus/docxodus.worker.js"
        wasmBasePath="/docxodus/wasm/"
        onStatsChange={onStatsChange}
      />,
    );
    await waitFor(() => expect(resolveB).not.toBeNull());

    onStatsChange.mockClear();
    rerender(
      <DocxPreview
        data={bufA}
        workerUrl="/docxodus/docxodus.worker.js"
        wasmBasePath="/docxodus/wasm/"
        onStatsChange={onStatsChange}
      />,
    );

    await waitFor(() => expect(screen.getByTestId('docx-comments-sidebar')).toBeInTheDocument());
    expect(revCalls).toBe(2);
    expect(cmtCalls).toBe(2);
    expect(onStatsChange).toHaveBeenCalledWith({
      revisionsCount: SAMPLE_REVISIONS.length,
      commentsCount: SAMPLE_COMMENTS.length,
      hasReviewMarks: true,
    });
  });
});
