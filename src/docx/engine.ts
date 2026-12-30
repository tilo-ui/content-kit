/**
 * engine — 单例后台渲染引擎客户端（纯协议通信，零 docxodus import）
 *
 * 设计要点：
 * 1. 按 `${workerUrl}::${wasmBasePath}` 复用单一 Worker 实例，切换文档无需重载运行环境；
 * 2. 严格处理 `{ type: "ready" }` 握手后再下发 `init`，任一阶段超时或异常均清理实例以便重试；
 * 3. 所有发送字节经 `cloneDocxBytes` 拷贝副本并以 Transferable 移交，避免宿主共享缓存 buffer 被 detach。
 */

import type {
  DocxCommentEntry,
  DocxCompareOptions,
  DocxConversionOptions,
  DocxDocumentMetadata,
  DocxRevisionEntry,
  DocxSemanticChangeSet,
} from './types';

const READY_TIMEOUT_MS = 15_000;
const INIT_TIMEOUT_MS = 60_000;
const REQUEST_TIMEOUT_MS = 60_000;

interface WorkerMessage {
  id?: string;
  type?: string;
  success?: boolean;
  error?: string;
  html?: string;
  revisions?: DocxRevisionEntry[];
  comments?: DocxCommentEntry[];
  documentBytes?: Uint8Array;
  semanticChanges?: DocxSemanticChangeSet;
  metadata?: DocxDocumentMetadata;
}

interface PendingRequest {
  resolve: (value: WorkerMessage) => void;
  reject: (reason: Error) => void;
  timer: ReturnType<typeof setTimeout>;
  cleanupAbort?: () => void;
}

export interface DocxWorkerClient {
  convertDocxToHtml: (
    data: ArrayBuffer | Uint8Array,
    options: DocxConversionOptions,
    signal?: AbortSignal,
  ) => Promise<string>;
  getRevisions: (
    data: ArrayBuffer | Uint8Array,
    signal?: AbortSignal,
  ) => Promise<DocxRevisionEntry[]>;
  getComments: (
    data: ArrayBuffer | Uint8Array,
    signal?: AbortSignal,
  ) => Promise<DocxCommentEntry[]>;
  compareDocuments: (
    originalData: ArrayBuffer | Uint8Array,
    modifiedData: ArrayBuffer | Uint8Array,
    options?: DocxCompareOptions,
    signal?: AbortSignal,
  ) => Promise<Uint8Array>;
  compareDocumentsToHtml: (
    originalData: ArrayBuffer | Uint8Array,
    modifiedData: ArrayBuffer | Uint8Array,
    options?: DocxCompareOptions,
    signal?: AbortSignal,
  ) => Promise<string>;
  getSemanticChanges: (
    leftData: ArrayBuffer | Uint8Array,
    rightData: ArrayBuffer | Uint8Array,
    settings?: Record<string, unknown>,
    signal?: AbortSignal,
  ) => Promise<DocxSemanticChangeSet>;
  getDocumentMetadata: (
    data: ArrayBuffer | Uint8Array,
    signal?: AbortSignal,
  ) => Promise<DocxDocumentMetadata>;
  terminate: () => void;
}

const clientCache = new Map<string, Promise<DocxWorkerClient>>();
const terminateCache = new Map<string, () => void>();
let seqCounter = 0;

function normalizeBasePath(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '/';
  return trimmed.endsWith('/') ? trimmed : `${trimmed}/`;
}

function nextRequestId(prefix: string): string {
  seqCounter += 1;
  return `${prefix}-${Date.now()}-${seqCounter}`;
}

/** 拷贝独立 Uint8Array 副本，确保宿主共享缓存 ArrayBuffer 不会被 detach。 */
export function cloneDocxBytes(data: ArrayBuffer | Uint8Array): Uint8Array {
  if (data instanceof Uint8Array) {
    return data.slice();
  }
  return new Uint8Array(data.slice(0));
}

function createAbortError(): Error {
  const err = new Error('文档预览请求已取消');
  err.name = 'AbortError';
  return err;
}

function spawnWorkerClient(workerUrl: string, wasmBasePath: string): Promise<DocxWorkerClient> {
  if (typeof Worker === 'undefined') {
    return Promise.reject(new Error('当前环境不支持文档预览组件'));
  }

  const normalizedBase = normalizeBasePath(wasmBasePath);
  const cacheKey = `${workerUrl}::${normalizedBase}`;

  return new Promise<DocxWorkerClient>((resolveReady, rejectReady) => {
    let worker: Worker;
    try {
      worker = new Worker(workerUrl, { type: 'module' });
    } catch (err) {
      rejectReady(err instanceof Error ? err : new Error(String(err)));
      return;
    }

    const pending = new Map<string, PendingRequest>();
    let disposed = false;
    let readyReceived = false;
    let initSent = false;
    let readyTimer: ReturnType<typeof setTimeout> | null = null;

    const clearReadyTimer = () => {
      if (readyTimer !== null) {
        clearTimeout(readyTimer);
        readyTimer = null;
      }
    };

    const failAll = (reason: Error) => {
      if (disposed) return;
      disposed = true;
      clearReadyTimer();
      clientCache.delete(cacheKey);
      terminateCache.delete(cacheKey);
      for (const req of pending.values()) {
        clearTimeout(req.timer);
        req.cleanupAbort?.();
        req.reject(reason);
      }
      pending.clear();
      try {
        worker.terminate();
      } catch {
        // 忽略重复终止异常
      }
    };

    terminateCache.set(cacheKey, () => failAll(new Error('文档预览引擎已关闭')));

    const sendRaw = (
      type: string,
      payload: Record<string, unknown>,
      timeoutMs: number,
      signal?: AbortSignal,
      transfer?: Transferable[],
    ): Promise<WorkerMessage> => {
      if (disposed) {
        return Promise.reject(new Error('文档预览引擎已失效'));
      }
      if (signal?.aborted) {
        return Promise.reject(createAbortError());
      }

      const id = nextRequestId(type);
      return new Promise<WorkerMessage>((resolve, reject) => {
        const timer = setTimeout(() => {
          pending.delete(id);
          cleanupAbort?.();
          const timeoutErr = new Error('文档解析超时，请重试');
          // 单线程 Worker 内超时任务仍在执行，直接终止并移除缓存以防后续请求排队饥饿
          failAll(timeoutErr);
          reject(timeoutErr);
        }, timeoutMs);

        const onAbort = () => {
          pending.delete(id);
          clearTimeout(timer);
          reject(createAbortError());
        };

        const cleanupAbort = signal
          ? () => signal.removeEventListener('abort', onAbort)
          : undefined;

        if (signal) {
          signal.addEventListener('abort', onAbort, { once: true });
        }

        pending.set(id, { resolve, reject, timer, cleanupAbort });

        try {
          if (transfer && transfer.length > 0) {
            worker.postMessage({ id, type, ...payload }, transfer);
          } else {
            worker.postMessage({ id, type, ...payload });
          }
        } catch (err) {
          pending.delete(id);
          clearTimeout(timer);
          cleanupAbort?.();
          reject(err instanceof Error ? err : new Error(String(err)));
        }
      });
    };

    const startInit = () => {
      if (initSent || disposed) return;
      initSent = true;
      clearReadyTimer();

      sendRaw('init', { wasmBasePath: normalizedBase }, INIT_TIMEOUT_MS)
        .then((res) => {
          if (disposed) return;
          if (!res.success) {
            const err = new Error(res.error || '文档渲染环境初始化失败');
            failAll(err);
            rejectReady(err);
            return;
          }

          resolveReady({
            async convertDocxToHtml(data, options, signal) {
              const bytes = cloneDocxBytes(data);
              const resMsg = await sendRaw(
                'convertDocxToHtml',
                { documentBytes: bytes, options },
                REQUEST_TIMEOUT_MS,
                signal,
                [bytes.buffer],
              );
              if (!resMsg.success || typeof resMsg.html !== 'string') {
                throw new Error(resMsg.error || '文档版式转换失败');
              }
              return resMsg.html;
            },
            async getRevisions(data, signal) {
              const bytes = cloneDocxBytes(data);
              const resMsg = await sendRaw(
                'getRevisions',
                { documentBytes: bytes },
                REQUEST_TIMEOUT_MS,
                signal,
                [bytes.buffer],
              );
              if (!resMsg.success) {
                throw new Error(resMsg.error || '读取修订记录失败');
              }
              return Array.isArray(resMsg.revisions) ? resMsg.revisions : [];
            },
            async getComments(data, signal) {
              const bytes = cloneDocxBytes(data);
              const resMsg = await sendRaw(
                'getComments',
                { documentBytes: bytes },
                REQUEST_TIMEOUT_MS,
                signal,
                [bytes.buffer],
              );
              if (!resMsg.success) {
                throw new Error(resMsg.error || '读取批注记录失败');
              }
              return Array.isArray(resMsg.comments) ? resMsg.comments : [];
            },
            async compareDocuments(originalData, modifiedData, options, signal) {
              const originalBytes = cloneDocxBytes(originalData);
              const modifiedBytes = cloneDocxBytes(modifiedData);
              const resMsg = await sendRaw(
                'compareDocuments',
                { originalBytes, modifiedBytes, options },
                REQUEST_TIMEOUT_MS,
                signal,
                [originalBytes.buffer, modifiedBytes.buffer],
              );
              if (!resMsg.success || !(resMsg.documentBytes instanceof Uint8Array)) {
                throw new Error(resMsg.error || '文档修订对比失败');
              }
              return resMsg.documentBytes;
            },
            async compareDocumentsToHtml(originalData, modifiedData, options, signal) {
              const originalBytes = cloneDocxBytes(originalData);
              const modifiedBytes = cloneDocxBytes(modifiedData);
              const resMsg = await sendRaw(
                'compareDocumentsToHtml',
                { originalBytes, modifiedBytes, options },
                REQUEST_TIMEOUT_MS,
                signal,
                [originalBytes.buffer, modifiedBytes.buffer],
              );
              if (!resMsg.success || typeof resMsg.html !== 'string') {
                throw new Error(resMsg.error || '文档修订对比渲染失败');
              }
              return resMsg.html;
            },
            async getSemanticChanges(leftData, rightData, settings, signal) {
              const leftBytes = cloneDocxBytes(leftData);
              const rightBytes = cloneDocxBytes(rightData);
              const resMsg = await sendRaw(
                'getSemanticChanges',
                { leftBytes, rightBytes, settings },
                REQUEST_TIMEOUT_MS,
                signal,
                [leftBytes.buffer, rightBytes.buffer],
              );
              if (!resMsg.success || !resMsg.semanticChanges) {
                throw new Error(resMsg.error || '读取结构化变更失败');
              }
              return resMsg.semanticChanges;
            },
            async getDocumentMetadata(data, signal) {
              const bytes = cloneDocxBytes(data);
              const resMsg = await sendRaw(
                'getDocumentMetadata',
                { documentBytes: bytes },
                REQUEST_TIMEOUT_MS,
                signal,
                [bytes.buffer],
              );
              if (!resMsg.success || !resMsg.metadata) {
                throw new Error(resMsg.error || '读取文档信息失败');
              }
              return resMsg.metadata;
            },
            terminate() {
              failAll(new Error('文档预览引擎已关闭'));
            },
          });
        })
        .catch((err) => {
          const error = err instanceof Error ? err : new Error(String(err));
          failAll(error);
          rejectReady(error);
        });
    };

    worker.addEventListener('message', (event: MessageEvent<WorkerMessage>) => {
      const msg = event.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'ready' && !msg.id) {
        readyReceived = true;
        startInit();
        return;
      }
      if (!msg.id) return;
      const req = pending.get(msg.id);
      if (!req) return;
      pending.delete(msg.id);
      clearTimeout(req.timer);
      req.cleanupAbort?.();
      req.resolve(msg);
    });

    worker.addEventListener('error', (event: Event) => {
      const message =
        'message' in event && typeof (event as ErrorEvent).message === 'string'
          ? (event as ErrorEvent).message
          : '文档渲染进程异常退出';
      const err = new Error(message || '文档渲染进程异常退出');
      failAll(err);
      if (!initSent || !readyReceived) {
        rejectReady(err);
      }
    });

    readyTimer = setTimeout(() => {
      if (!readyReceived && !disposed) {
        const err = new Error('文档渲染环境准备超时');
        failAll(err);
        rejectReady(err);
      }
    }, READY_TIMEOUT_MS);
  });
}

/** 获取或创建单例文档渲染客户端；初始化失败会自动移除缓存以便下次重试。 */
export function getDocxEngineClient(
  workerUrl: string,
  wasmBasePath: string,
): Promise<DocxWorkerClient> {
  const cacheKey = `${workerUrl}::${normalizeBasePath(wasmBasePath)}`;
  const cached = clientCache.get(cacheKey);
  if (cached) return cached;

  const created = spawnWorkerClient(workerUrl, wasmBasePath).catch((err) => {
    clientCache.delete(cacheKey);
    throw err;
  });
  clientCache.set(cacheKey, created);
  return created;
}

/** 对比两份 `.docx` 字节并返回包含修订标记的新 `.docx` 字节。 */
export async function compareDocxToBytes(
  originalData: ArrayBuffer | Uint8Array,
  modifiedData: ArrayBuffer | Uint8Array,
  workerUrl: string,
  wasmBasePath: string,
  options?: DocxCompareOptions,
  signal?: AbortSignal,
): Promise<Uint8Array> {
  const client = await getDocxEngineClient(workerUrl, wasmBasePath);
  return client.compareDocuments(originalData, modifiedData, options, signal);
}

/** 轻量修订对比工具：直接对比两份 `.docx` 并返回 HTML（不带锚点/中文定制选项）。 */
export async function compareDocxToHtml(
  originalData: ArrayBuffer | Uint8Array,
  modifiedData: ArrayBuffer | Uint8Array,
  workerUrl: string,
  wasmBasePath: string,
  options?: DocxCompareOptions,
  signal?: AbortSignal,
): Promise<string> {
  const client = await getDocxEngineClient(workerUrl, wasmBasePath);
  return client.compareDocumentsToHtml(originalData, modifiedData, options, signal);
}

/** 读取两份 `.docx` 的底层结构化 IR 变更集合（原始协议 `leftBytes` / `rightBytes`）。 */
export async function getDocxSemanticChanges(
  leftData: ArrayBuffer | Uint8Array,
  rightData: ArrayBuffer | Uint8Array,
  workerUrl: string,
  wasmBasePath: string,
  settings?: Record<string, unknown>,
  signal?: AbortSignal,
): Promise<DocxSemanticChangeSet> {
  const client = await getDocxEngineClient(workerUrl, wasmBasePath);
  return client.getSemanticChanges(leftData, rightData, settings, signal);
}

/** 读取 `.docx` 文档分节、页宽与段落/表格概览元数据。 */
export async function getDocxDocumentMetadata(
  data: ArrayBuffer | Uint8Array,
  workerUrl: string,
  wasmBasePath: string,
  signal?: AbortSignal,
): Promise<DocxDocumentMetadata> {
  const client = await getDocxEngineClient(workerUrl, wasmBasePath);
  return client.getDocumentMetadata(data, signal);
}

/** 失效并立即同步终止指定 `(workerUrl, wasmBasePath)` 对应的单个渲染实例，不影响其它实例。 */
export function invalidateDocxEngine(workerUrl: string, wasmBasePath: string): void {
  const cacheKey = `${workerUrl}::${normalizeBasePath(wasmBasePath)}`;
  const entry = clientCache.get(cacheKey);
  const terminator = terminateCache.get(cacheKey);
  if (!entry && !terminator) return;
  clientCache.delete(cacheKey);
  terminateCache.delete(cacheKey);
  if (terminator) {
    terminator();
    return;
  }
  entry?.then((client) => client.terminate()).catch(() => undefined);
}

/** 仅测试用：终止全部缓存实例并清空缓存池。 */
export function resetDocxEngineForTests(): void {
  const terminators = Array.from(terminateCache.values());
  const entries = Array.from(clientCache.values());
  terminateCache.clear();
  clientCache.clear();
  for (const stop of terminators) stop();
  for (const promise of entries) {
    promise.then((client) => client.terminate()).catch(() => undefined);
  }
}
