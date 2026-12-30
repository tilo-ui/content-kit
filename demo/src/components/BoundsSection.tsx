/**
 * BoundsSection — 范围与边界（中英双语）
 */
import { GITHUB } from '../data/repos';
import { useLocale } from '../i18n';
import { RepoLinks } from './RepoLinks';

export function BoundsSection() {
  const isEn = useLocale() === 'en';

  if (isEn) {
    return (
      <section className="bounds bounds--page" aria-label="Scope and limits">
        <ul>
          <li>
            Streaming feeds on this site are locally synthesized tokens to demonstrate rendering — no
            live LLM or agent gateway is called.
          </li>
          <li>
            Collaboration demos use an in-memory <code>Y.Doc</code> without a <code>y-websocket</code>{' '}
            server or auth; undo isolation comes directly from the SDK.
          </li>
          <li>
            The <code>/docx</code> demo renders pre-built synthetic HTML in controlled mode with no
            bundled WASM assets. Real <code>.docx</code> parsing and comparison accept host-supplied{' '}
            <code>docxodus@17.x</code> <code>workerUrl</code> and <code>wasmBasePath</code>.
          </li>
          <li>
            Theme settings are synthetic; <code>/legal</code> rules target Chinese legal-document
            conventions only, while all other entry points are domain-agnostic.
          </li>
          <li>
            The CSS layer exposes <code>--tk-font-family-body</code> and keeps compatibility notes in
            demo styles where legacy token names appear.
          </li>
          <li>
            <code>/editor</code> is a deprecated alias of <code>/tiptap</code> (both export{' '}
            <code>RichEditor</code>, <code>EditorToolbar</code>, and <code>ResizableTable</code>).
          </li>
          <li>
            Source mirrors:
            <RepoLinks variant="text" className="repo-links--scope" />
          </li>
          <li>
            License &amp; source:{' '}
            <a href={`${GITHUB.blobMain}/LICENSE`} target="_blank" rel="noreferrer">
              MIT License
            </a>
          </li>
        </ul>
      </section>
    );
  }

  return (
    <section className="bounds bounds--page" aria-label="范围与边界">
      <ul>
        <li>推流接口是本站提供的合成数据流，用来演示渲染过程，没有真实大模型或 Agent 网关。</li>
        <li>协同演示使用内存 Y.Doc，没有 y-websocket 房间或鉴权；撤销隔离模型由 SDK 提供。</li>
        <li>
          <code>/docx</code> 演示页采用预置合成 HTML 受控直渲，未内置 WASM 静态资源；真实 <code>.docx</code> 二进制解析与对比由宿主提供 <code>docxodus@17.x</code> 的 <code>workerUrl</code> 与 <code>wasmBasePath</code>。
        </li>
        <li>主题模板设置是合成参数；法律规则仅针对中国公文书写习惯，其余入口与行业无关。</li>
        <li>
          随包 CSS 消费 <code>--tk-font-body</code>，与官方 token 名 <code>--tk-font-family-body</code> 不一致，
          演示层做了桥接，并未改 SDK。
        </li>
        <li>
          <code>/editor</code> 与 <code>/tiptap</code> 为等价同构双入口（均完整导出 <code>RichEditor</code>、<code>EditorToolbar</code> 与 <code>ResizableTable</code> 表格扩展），满足不同工程命名习惯。
        </li>
        <li>
          源码双端托管：
          <RepoLinks variant="text" className="repo-links--scope" />
        </li>
        <li>
          许可证与源码：
          <a href={`${GITHUB.blobMain}/LICENSE`} target="_blank" rel="noreferrer">
            MIT License
          </a>
        </li>
      </ul>
    </section>
  );
}

export default BoundsSection;
