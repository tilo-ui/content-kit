/**
 * TiptapDemo — /tiptap 入口演示（中英双语）
 */
import { useEffect, useMemo, useState } from 'react';
import { RichEditor, type VoiceInputAdapter, type VoiceInputHandlers } from '@tilo-ui/content-kit/tiptap';
import { useLocale } from '../i18n';
import DemoCard from './DemoCard';
import { Accordion } from './Accordion';
import { CodeSample } from './CodeSample';
import { SNIPPETS } from '../data/snippets';
import { buildLargeTableHtml, MERGED_TABLE_HTML } from '../data/tableSamples';

const INITIAL_MD_ZH = `### 周会待办与重要核对事项

借款事由：<span style="color:red">[事由：涉及第三季度清算款项，请核实修改]</span>，以上请于周五前完成。

| 事项 | 负责人 | 截止时间 |
| :--- | :--- | :--- |
| 结算模块灰度扩量到 20% | 李工 | 11-14 |
| 导出慢查询排查与优化 | 王小明 | 11-18 |

拖动列边界调整表格宽度，或使用工具栏设置文字颜色、高亮与居中排版。

点击右下角麦克风按钮可体验语音输入（Mock 适配器，流式 / 非流式可选）。`;

const INITIAL_MD_EN = `### Weekly Action Items & Review Notes

Note: <span style="color:red">[Verify Q3 settlement figures before Friday]</span>.

| Task | Owner | Due |
| :--- | :--- | :--- |
| Expand billing rollout to 20% | Alex | 11-14 |
| Profile slow export queries | Sam | 11-18 |

Drag column borders to resize widths, or use the toolbar for text color, highlight, and alignment.

Click the bottom-right microphone button after enabling mock voice input above.`;

const MERGED_TABLE_SAMPLE_ZH = `### 合并单元格核对表

${MERGED_TABLE_HTML}

拖动列边界调整列宽，观察 colspan / rowspan 单元格是否保持对齐。`;

const MERGED_TABLE_SAMPLE_EN = `### Merged Cells Check

${MERGED_TABLE_HTML}

Drag column borders to verify colspan / rowspan alignment stays intact.`;

const LARGE_TABLE_SAMPLE_ZH = `### 大表列宽核对（120 行 × 8 列）

${buildLargeTableHtml(120, 8)}

拖动列边界或点击表头，观察大表列索引与列宽是否正常。`;

const LARGE_TABLE_SAMPLE_EN = `### Large Table Check (120 rows × 8 cols)

${buildLargeTableHtml(120, 8)}

Drag column borders or click headers to inspect large-table column indexing.`;

const VOICE_DEMO_CHUNKS_ZH = [
  '语音输入演示：',
  '点击右下角麦克风开始说话，',
  '浮层会实时展示识别内容。',
  '点击停止后，最终文本会插入光标位置。',
];

const VOICE_DEMO_CHUNKS_EN = [
  'Voice input demo: ',
  'live interim transcripts appear in the popover ',
  'as you speak, and insert at the cursor ',
  'when recording stops.',
];

type VoiceDemoMode = 'off' | 'streaming' | 'non-streaming';

export function TiptapDemo() {
  const isEn = useLocale() === 'en';
  const initialMd = isEn ? INITIAL_MD_EN : INITIAL_MD_ZH;
  const voiceChunks = isEn ? VOICE_DEMO_CHUNKS_EN : VOICE_DEMO_CHUNKS_ZH;
  const voiceFinal = voiceChunks.join('');

  const [content, setContent] = useState(initialMd);
  const [multiline, setMultiline] = useState(false);
  const [collapsible, setCollapsible] = useState(true);
  const [showBubbleMenu, setShowBubbleMenu] = useState(true);
  const [boxWidth, setBoxWidth] = useState<'full' | 'narrow' | 'tablet'>('full');
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [voiceMode, setVoiceMode] = useState<VoiceDemoMode>('off');

  useEffect(() => {
    setContent(isEn ? INITIAL_MD_EN : INITIAL_MD_ZH);
  }, [isEn]);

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
      if (index >= voiceChunks.length) return;
      accumulated += voiceChunks[index];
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
          const text = accumulated || voiceFinal;
          timer = setTimeout(() => {
            if (!cancelled && handlers) handlers.onFinal(text);
          }, 400);
          return;
        }
        timer = setTimeout(() => {
          if (!cancelled && handlers) handlers.onFinal(voiceFinal);
        }, 900);
      },
      cancel: () => {
        cancelled = true;
        clearTimer();
        handlers = null;
      },
    };
  }, [voiceMode, voiceChunks, voiceFinal]);

  const resetDoc = () => {
    setContent(initialMd);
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
      title={isEn ? 'Rich Editor & Toolbar' : '富文本编辑器与格式工具栏'}
      description={
        isEn ? (
          <>
            Out-of-the-box <code>RichEditor</code> and <code>EditorToolbar</code> (
            <code>/editor</code> alias): inline colors, highlights, alignment, persistent{' '}
            <code>ResizableTable</code> widths, collapsible menus with{' '}
            <code>hiddenToolbarItems</code>, responsive horizontal scroll vs. multi-line wrap, and
            opt-in <code>voiceInput</code> using pure inline SVGs and <code>--tk-*</code> tokens.
          </>
        ) : (
          <>
            开箱即用的 <code>RichEditor</code> 与 <code>EditorToolbar</code>（<code>/editor</code> 为兼容别名）：
            内置排版、文字颜色（核对提醒标红）、文本高亮、对齐与 <code>ResizableTable</code> 表格列宽持久化。
            工具栏默认按类别折叠为菜单按钮（可切平铺，支持 <code>hiddenToolbarItems</code> 裁剪），
            支持窄屏/超宽自适应（单行平滑横滑 vs 语义组自动折行 <code>multiline</code>），
            可按需启用右下角语音输入按钮（<code>voiceInput</code>，流式 / 非流式适配器统一契约），
            零外部图标与 UI 库绑定，纯原生内联 SVG，样式完全消费随包 <code>--tk-*</code> 变量。
          </>
        )
      }
    >
      <div className="demo-controls demo-actions" style={{ flexWrap: 'wrap', gap: '8px' }}>
        <button className="btn ghost" onClick={resetDoc}>
          {isEn ? 'Reset sample' : '重置样例文档'}
        </button>
        <button
          className="btn small"
          onClick={() => setContent(isEn ? MERGED_TABLE_SAMPLE_EN : MERGED_TABLE_SAMPLE_ZH)}
        >
          {isEn ? 'Load merged cells' : '载入合并单元格样例'}
        </button>
        <button
          className="btn small"
          onClick={() => setContent(isEn ? LARGE_TABLE_SAMPLE_EN : LARGE_TABLE_SAMPLE_ZH)}
        >
          {isEn ? 'Load large table (120×8)' : '载入大表样例 (120×8)'}
        </button>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <span style={{ fontSize: '12px', color: 'var(--tk-text-muted)' }}>
            {isEn ? 'Width:' : '容器宽度:'}
          </span>
          <button
            className={`btn small ${boxWidth === 'full' ? 'primary' : 'ghost'}`}
            onClick={() => setBoxWidth('full')}
          >
            {isEn ? '100% Full' : '100% 满宽'}
          </button>
          <button
            className={`btn small ${boxWidth === 'tablet' ? 'primary' : 'ghost'}`}
            onClick={() => setBoxWidth('tablet')}
          >
            {isEn ? '640px Tablet' : '640px 平板'}
          </button>
          <button
            className={`btn small ${boxWidth === 'narrow' ? 'primary' : 'ghost'}`}
            onClick={() => setBoxWidth('narrow')}
          >
            {isEn ? '420px Narrow' : '420px 抽屉窄屏 (超宽体验)'}
          </button>
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <span style={{ fontSize: '12px', color: 'var(--tk-text-muted)' }}>
            {isEn ? 'Layout:' : '工具栏排版:'}
          </span>
          <button
            className={`btn small ${!multiline ? 'primary' : 'ghost'}`}
            onClick={() => setMultiline(false)}
          >
            {isEn ? 'Single-row scroll' : '单行平滑横滚 (默认)'}
          </button>
          <button
            className={`btn small ${multiline ? 'primary' : 'ghost'}`}
            onClick={() => setMultiline(true)}
          >
            {isEn ? 'Multi-line wrap' : '自动换行 (multiline)'}
          </button>
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <span style={{ fontSize: '12px', color: 'var(--tk-text-muted)' }}>
            {isEn ? 'Grouping:' : '工具栏折叠:'}
          </span>
          <button
            className={`btn small ${collapsible ? 'primary' : 'ghost'}`}
            onClick={() => setCollapsible(true)}
          >
            {isEn ? 'Collapsed' : '折叠 (默认)'}
          </button>
          <button
            className={`btn small ${!collapsible ? 'primary' : 'ghost'}`}
            onClick={() => setCollapsible(false)}
          >
            {isEn ? 'Flat' : '平铺'}
          </button>
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <span style={{ fontSize: '12px', color: 'var(--tk-text-muted)' }}>
            {isEn ? 'Table menu:' : '表格气泡菜单:'}
          </span>
          <button
            className={`btn small ${showBubbleMenu ? 'primary' : 'ghost'}`}
            onClick={() => setShowBubbleMenu(true)}
          >
            {isEn ? 'On' : '开启 (默认)'}
          </button>
          <button
            className={`btn small ${!showBubbleMenu ? 'primary' : 'ghost'}`}
            onClick={() => setShowBubbleMenu(false)}
          >
            {isEn ? 'Off' : '关闭'}
          </button>
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <span style={{ fontSize: '12px', color: 'var(--tk-text-muted)' }}>
            {isEn ? 'Voice input:' : '语音输入:'}
          </span>
          <button
            className={`btn small ${voiceMode === 'off' ? 'primary' : 'ghost'}`}
            onClick={() => setVoiceMode('off')}
          >
            {isEn ? 'Off' : '关闭'}
          </button>
          <button
            className={`btn small ${voiceMode === 'streaming' ? 'primary' : 'ghost'}`}
            onClick={() => setVoiceMode('streaming')}
          >
            {isEn ? 'Streaming mock' : '流式模拟'}
          </button>
          <button
            className={`btn small ${voiceMode === 'non-streaming' ? 'primary' : 'ghost'}`}
            onClick={() => setVoiceMode('non-streaming')}
          >
            {isEn ? 'Batch mock' : '非流式模拟'}
          </button>
        </div>
      </div>

      <div className="tiptap-box" style={{ padding: 0, ...widthStyle }}>
        <RichEditor
          value={content}
          onChange={setContent}
          placeholder={isEn ? 'Type or edit content here…' : '在此输入内容...'}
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
              title={isEn ? 'Save document (extraToolbarActions slot)' : '保存业务文书（演示常驻插槽）'}
            >
              {saveStatus
                ? isEn
                  ? `✓ Saved (${saveStatus})`
                  : `✓ 已保存 (${saveStatus})`
                : isEn
                  ? 'Save'
                  : '保存文书'}
            </button>
          }
        />
      </div>

      <details className="html-dump">
        <summary>
          {isEn
            ? 'Inspect live two-way synced Markdown (with inline color spans)'
            : '查看实时双向同步 Markdown 产物（含行内颜色标签保真）'}
        </summary>
        <pre className="code-out">{content}</pre>
      </details>

      <p className="demo-note">
        {isEn
          ? 'Controlled value/onChange with an update mutex prevents cursor jumps during sync.'
          : '标准集成：支持受控 value / onChange，内置防光标跳动更新互斥锁，可直接由宿主接入替换零散的工具栏实现。'}
      </p>

      <div className="demo-code-ref">
        <Accordion
          id="ref-tiptap"
          title={isEn ? 'Code reference' : '代码参考'}
          summary={
            isEn
              ? 'Standard assembly for RichEditor and EditorToolbar.'
              : 'RichEditor 与 EditorToolbar 的标准装配用法。'
          }
        >
          <CodeSample label="/tiptap" code={SNIPPETS.editor} />
        </Accordion>
      </div>
    </DemoCard>
  );
}

export default TiptapDemo;
