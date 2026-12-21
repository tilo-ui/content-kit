/**
 * TiptapDemo — /tiptap 入口演示（/editor 为兼容别名）：开箱即用的 RichEditor 与 EditorToolbar
 *
 * 演示全套标准能力：
 *   1. 顶部标准 EditorToolbar（默认按类别折叠为菜单按钮，可切平铺；支持 hiddenToolbarItems 裁剪）；
 *   2. 超宽自适应与响应式：单行平滑横滑 vs 语义组自动折行 (multiline)；
 *   3. 业务插槽 extraToolbarActions 吸附常驻展示；
 *   4. ResizableTable 可持久化列宽表格拖拽；
 *   5. 行内文字颜色（<span style="color:red">核对提醒</span>）与 Markdown 双向保真存取；
 *   6. 右下角语音输入按钮（流式 / 非流式 Mock 适配器）；
 *   7. 零外部 UI/图标库依赖，完全消费随包 --tk-* 变量。
 */
import { useMemo, useState } from 'react';
import { RichEditor, type VoiceInputAdapter, type VoiceInputHandlers } from '@tilo-ui/content-kit/tiptap';
import DemoCard from './DemoCard';
import { Accordion } from './Accordion';
import { CodeSample } from './CodeSample';
import { SNIPPETS } from '../data/snippets';
import { buildLargeTableHtml, MERGED_TABLE_HTML } from '../data/tableSamples';

const INITIAL_MD = `### 周会待办与重要核对事项

借款事由：<span style="color:red">[事由：涉及第三季度清算款项，请核实修改]</span>，以上请于周五前完成。

| 事项 | 负责人 | 截止时间 |
| :--- | :--- | :--- |
| 结算模块灰度扩量到 20% | 李工 | 11-14 |
| 导出慢查询排查与优化 | 王小明 | 11-18 |

拖动列边界调整表格宽度，或使用工具栏设置文字颜色、高亮与居中排版。

点击右下角麦克风按钮可体验语音输入（Mock 适配器，流式 / 非流式可选）。`;

const MERGED_TABLE_SAMPLE = `### 合并单元格核对表

${MERGED_TABLE_HTML}

拖动列边界调整列宽，观察 colspan / rowspan 单元格是否保持对齐。`;

const LARGE_TABLE_SAMPLE = `### 大表列宽核对（120 行 × 8 列）

${buildLargeTableHtml(120, 8)}

拖动列边界或点击表头，观察大表列索引与列宽是否正常。`;

const VOICE_DEMO_CHUNKS = [
  '语音输入演示：',
  '点击右下角麦克风开始说话，',
  '浮层会实时展示识别内容。',
  '点击停止后，最终文本会插入光标位置。',
];
const VOICE_DEMO_FINAL = VOICE_DEMO_CHUNKS.join('');

type VoiceDemoMode = 'off' | 'streaming' | 'non-streaming';

export function TiptapDemo() {
  const [content, setContent] = useState(INITIAL_MD);
  const [multiline, setMultiline] = useState(false);
  const [collapsible, setCollapsible] = useState(true);
  const [showBubbleMenu, setShowBubbleMenu] = useState(true);
  const [boxWidth, setBoxWidth] = useState<'full' | 'narrow' | 'tablet'>('full');
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [voiceMode, setVoiceMode] = useState<VoiceDemoMode>('off');

  // 语音输入 Mock 适配器：流式逐块 onInterim，非流式停止后一次性 onFinal
  const voiceAdapter = useMemo<VoiceInputAdapter>(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    let handlers: VoiceInputHandlers | null = null;
    let accumulated = '';
    let cancelled = false;

    const clearTimer = () => {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    };

    const pushChunk = (index: number) => {
      if (cancelled || !handlers) return;
      if (index >= VOICE_DEMO_CHUNKS.length) return;
      accumulated += VOICE_DEMO_CHUNKS[index];
      handlers.onInterim(accumulated);
      timer = setTimeout(() => pushChunk(index + 1), 650);
    };

    return {
      start: (nextHandlers) => {
        clearTimer();
        handlers = nextHandlers;
        accumulated = '';
        cancelled = false;
        if (voiceMode === 'streaming') {
          pushChunk(0);
        }
      },
      stop: () => {
        clearTimer();
        if (voiceMode === 'streaming') {
          const text = accumulated || VOICE_DEMO_FINAL;
          timer = setTimeout(() => {
            if (!cancelled && handlers) handlers.onFinal(text);
          }, 400);
          return;
        }
        // 非流式：模拟一次上传转写请求的延迟
        timer = setTimeout(() => {
          if (!cancelled && handlers) handlers.onFinal(VOICE_DEMO_FINAL);
        }, 900);
      },
      cancel: () => {
        cancelled = true;
        clearTimer();
        handlers = null;
      },
    };
  }, [voiceMode]);

  const resetDoc = () => {
    setContent(INITIAL_MD);
  };

  const handleSave = () => {
    setSaveStatus(new Date().toLocaleTimeString());
    setTimeout(() => setSaveStatus(null), 3000);
  };

  const widthStyle: React.CSSProperties = {
    maxWidth: boxWidth === 'narrow' ? '420px' : boxWidth === 'tablet' ? '640px' : '100%',
    transition: 'max-width 0.25s ease',
    margin: '0 auto',
  };

  return (
    <DemoCard
      id="tiptap"
      entry="/tiptap"
      title="富文本编辑器与格式工具栏"
      description={
        <>
          开箱即用的 <code>RichEditor</code> 与 <code>EditorToolbar</code>（<code>/editor</code> 为兼容别名）：
          内置排版、文字颜色（核对提醒标红）、文本高亮、对齐与 <code>ResizableTable</code> 表格列宽持久化。
          工具栏默认按类别折叠为菜单按钮（可切平铺，支持 <code>hiddenToolbarItems</code> 裁剪），
          支持窄屏/超宽自适应（单行平滑横滑 vs 语义组自动折行 <code>multiline</code>），
          可按需启用右下角语音输入按钮（<code>voiceInput</code>，流式 / 非流式适配器统一契约），
          零外部图标与 UI 库绑定，纯原生内联 SVG，样式完全消费随包 <code>--tk-*</code> 变量。
        </>
      }
    >
      <div className="demo-controls demo-actions" style={{ flexWrap: 'wrap', gap: '8px' }}>
        <button className="btn ghost" onClick={resetDoc}>
          重置样例文档
        </button>
        <button className="btn small" onClick={() => setContent(MERGED_TABLE_SAMPLE)}>
          载入合并单元格样例
        </button>
        <button className="btn small" onClick={() => setContent(LARGE_TABLE_SAMPLE)}>
          载入大表样例 (120×8)
        </button>

        {/* 宽度响应式模拟 */}
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <span style={{ fontSize: '12px', color: 'var(--tk-text-muted)' }}>容器宽度:</span>
          <button
            className={`btn small ${boxWidth === 'full' ? 'primary' : 'ghost'}`}
            onClick={() => setBoxWidth('full')}
          >
            100% 满宽
          </button>
          <button
            className={`btn small ${boxWidth === 'tablet' ? 'primary' : 'ghost'}`}
            onClick={() => setBoxWidth('tablet')}
          >
            640px 平板
          </button>
          <button
            className={`btn small ${boxWidth === 'narrow' ? 'primary' : 'ghost'}`}
            onClick={() => setBoxWidth('narrow')}
          >
            420px 抽屉窄屏 (超宽体验)
          </button>
        </div>

        {/* 布局排版模式 */}
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <span style={{ fontSize: '12px', color: 'var(--tk-text-muted)' }}>工具栏排版:</span>
          <button
            className={`btn small ${!multiline ? 'primary' : 'ghost'}`}
            onClick={() => setMultiline(false)}
          >
            单行平滑横滚 (默认)
          </button>
          <button
            className={`btn small ${multiline ? 'primary' : 'ghost'}`}
            onClick={() => setMultiline(true)}
          >
            自动换行 (multiline)
          </button>
        </div>

        {/* 工具栏折叠模式（0.6.11 默认开启） */}
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <span style={{ fontSize: '12px', color: 'var(--tk-text-muted)' }}>工具栏折叠:</span>
          <button
            className={`btn small ${collapsible ? 'primary' : 'ghost'}`}
            onClick={() => setCollapsible(true)}
            title="文字样式/标题/对齐/列表与引用各折叠为单个菜单按钮"
          >
            折叠 (默认)
          </button>
          <button
            className={`btn small ${!collapsible ? 'primary' : 'ghost'}`}
            onClick={() => setCollapsible(false)}
            title="全量平铺展示所有格式按钮"
          >
            平铺
          </button>
        </div>

        {/* 表格气泡菜单参考开关 */}
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <span style={{ fontSize: '12px', color: 'var(--tk-text-muted)' }}>表格气泡菜单:</span>
          <button
            className={`btn small ${showBubbleMenu ? 'primary' : 'ghost'}`}
            onClick={() => setShowBubbleMenu(true)}
            title="光标激活表格时自动弹出行/列快捷操作气泡"
          >
            开启 (默认)
          </button>
          <button
            className={`btn small ${!showBubbleMenu ? 'primary' : 'ghost'}`}
            onClick={() => setShowBubbleMenu(false)}
            title="关闭表格浮动气泡菜单"
          >
            关闭
          </button>
        </div>

        {/* 语音输入模式（按需启用） */}
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <span style={{ fontSize: '12px', color: 'var(--tk-text-muted)' }}>语音输入:</span>
          <button
            className={`btn small ${voiceMode === 'off' ? 'primary' : 'ghost'}`}
            onClick={() => setVoiceMode('off')}
          >
            关闭
          </button>
          <button
            className={`btn small ${voiceMode === 'streaming' ? 'primary' : 'ghost'}`}
            onClick={() => setVoiceMode('streaming')}
            title="模拟流式 ASR：录音期间多次 onInterim 实时出字"
          >
            流式模拟
          </button>
          <button
            className={`btn small ${voiceMode === 'non-streaming' ? 'primary' : 'ghost'}`}
            onClick={() => setVoiceMode('non-streaming')}
            title="模拟非流式 ASR：停止后一次性 onFinal 返回"
          >
            非流式模拟
          </button>
        </div>
      </div>

      <div className="tiptap-box" style={{ padding: 0, ...widthStyle }}>
        <RichEditor
          value={content}
          onChange={setContent}
          placeholder="在此输入内容..."
          className="demo-rich-editor"
          multilineToolbar={multiline}
          collapsibleToolbar={collapsible}
          showTableBubbleMenu={showBubbleMenu}
          voiceInput={voiceMode === 'off' ? undefined : { adapter: voiceAdapter }}
          extraToolbarActions={
            <button
              type="button"
              onClick={handleSave}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                height: '24px',
                padding: '0 8px',
                fontSize: '11px',
                fontWeight: 600,
                color: 'var(--tk-primary, #b45309)',
                background: 'color-mix(in srgb, var(--tk-primary, #b45309) 12%, transparent)',
                border: '1px solid color-mix(in srgb, var(--tk-primary, #b45309) 30%, transparent)',
                borderRadius: '9999px',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
              title="保存业务文书（演示常驻插槽）"
            >
              {saveStatus ? `✓ 已保存 (${saveStatus})` : '保存文书'}
            </button>
          }
        />
      </div>

      <details className="html-dump">
        <summary>查看实时双向同步 Markdown 产物（含行内颜色标签保真）</summary>
        <pre className="code-out">{content}</pre>
      </details>

      <p className="demo-note">
        标准集成：支持受控 <code>value</code> / <code>onChange</code>，内置防光标跳动更新互斥锁，
        可直接由宿主接入替换零散的工具栏实现。
      </p>

      <div className="demo-code-ref">
        <Accordion
          id="ref-tiptap"
          title="代码参考"
          summary="RichEditor 与 EditorToolbar 的标准装配用法。"
        >
          <CodeSample label="/tiptap" code={SNIPPETS.editor} />
        </Accordion>
      </div>
    </DemoCard>
  );
}

export default TiptapDemo;
