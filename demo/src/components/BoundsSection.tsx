/**
 * BoundsSection — 范围与边界
 *
 * 如实说明本站的演示边界，避免对 SDK 能力做过宽承诺。页面标题与导语
 * 由外层 PageHeader 提供；全站页脚由 App 统一渲染。
 */
import { GITHUB } from '../data/repos';
import { RepoLinks } from './RepoLinks';

export function BoundsSection() {
  return (
    <section className="bounds bounds--page" aria-label="范围与边界">
      <ul>
        <li>推流接口是本站提供的合成数据流，用来演示渲染过程，没有真实大模型或 Agent 网关。</li>
        <li>协同演示使用内存 Y.Doc，没有 y-websocket 房间或鉴权；撤销隔离模型由 SDK 提供。</li>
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