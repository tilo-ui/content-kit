/**
 * CollabDemo — /collab 入口演示：单页双编辑器共用一个 Y.Doc + 人机撤销隔离（中英双语）
 */
import { useEffect, useMemo } from 'react';
import * as Y from 'yjs';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Collaboration from '@tiptap/extension-collaboration';
import {
  AGENT_ORIGIN,
  destroyIsolatedUndoManagers,
  patchYjsOriginSync,
  useIsolatedUndoManagers,
  useUndoManagerStatus,
} from '@tilo-ui/content-kit/collab';
import { useLocale } from '../i18n';
import DemoCard from './DemoCard';
import { SplitPanes } from './SplitPanes';
import { Toast, useToast } from './Toast';
import { Accordion } from './Accordion';
import { CodeSample } from './CodeSample';
import { SNIPPETS } from '../data/snippets';

const AI_SENTENCE_ZH =
  'AI 补充：本周灰度扩量涉及结算与账单两个模块，建议先在小流量商户验证对账口径。';

const AI_SENTENCE_EN =
  'AI addition: rollout expansion touches billing and invoicing; validate reconciliation on a small cohort first.';

function yParagraph(text: string): Y.XmlElement {
  const el = new Y.XmlElement('paragraph');
  const t = new Y.XmlText();
  t.insert(0, text);
  el.insert(0, [t]);
  return el;
}

export function CollabDemo() {
  const isEn = useLocale() === 'en';
  const aiSentence = isEn ? AI_SENTENCE_EN : AI_SENTENCE_ZH;

  const ydoc = useMemo(() => {
    const doc = new Y.Doc();
    const fragment = doc.getXmlFragment('content');
    doc.transact(() => {
      fragment.insert(0, [
        yParagraph(
          isEn
            ? 'Left pane is the human editor: type directly here.'
            : '左侧为本地编辑通道：直接在此输入文字（会议纪要场景）。',
        ),
        yParagraph(
          isEn
            ? 'Right pane is the AI editor: click "Insert AI paragraph" to test undo isolation.'
            : '右侧为 AI 编辑通道：点击「AI 写入一段」观察撤销隔离。',
        ),
        yParagraph(''),
      ]);
    });
    return doc;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEn]);

  const editorLocal = useEditor(
    {
      extensions: [
        StarterKit.configure({ undoRedo: false }),
        Collaboration.configure({ document: ydoc, field: 'content' }),
      ],
    },
    [ydoc],
  );

  const editorAgent = useEditor(
    {
      extensions: [
        StarterKit.configure({ undoRedo: false }),
        Collaboration.configure({ document: ydoc, field: 'content' }),
      ],
    },
    [ydoc],
  );

  useEffect(() => {
    if (editorLocal) patchYjsOriginSync(editorLocal, ydoc);
    if (editorAgent) patchYjsOriginSync(editorAgent, ydoc);
  }, [editorLocal, editorAgent, ydoc]);

  const toast = useToast();
  const managers = useIsolatedUndoManagers({ ydoc });
  const status = useUndoManagerStatus(managers);

  useEffect(() => () => destroyIsolatedUndoManagers(managers), [managers]);

  const aiWrite = () => {
    editorAgent
      ?.chain()
      .command(({ tr, state, dispatch }) => {
        if (dispatch) {
          tr.setMeta('origin', AGENT_ORIGIN);
          const paragraph = state.schema.nodes.paragraph.create(
            null,
            state.schema.text(aiSentence),
          );
          const end = state.doc.content.size;
          const last = state.doc.lastChild;
          tr.insert(last ? end - last.nodeSize : end, paragraph);
        }
        return true;
      })
      .run();
    toast.show(isEn ? 'Inserted' : '已写入');
  };

  return (
    <DemoCard
      id="collab"
      entry="/collab"
      title={isEn ? 'Yjs Collaboration Foundation' : '协同编辑基座'}
      description={
        isEn ? (
          <>
            Two Tiptap editors share an in-memory <code>Y.Doc</code>. <code>patchYjsOriginSync</code>{' '}
            routes human and AI transactions into separate undo stacks via{' '}
            <code>createIsolatedUndoManagers</code>.
          </>
        ) : (
          <>
            Yjs 富文本协同的最小可用底座：本页两个编辑器共享同一 Y.Doc（内存模式，
            生产经 WebsocketProvider 同步远端）。patchYjsOriginSync 让「人改」与
            「AI 改」进入不同撤销栈 —— createIsolatedUndoManagers 是撤销隔离的唯一入口。
          </>
        )
      }
    >
      <div className="demo-controls demo-actions">
        <span className="toast-anchor">
          <button className="btn primary" onClick={aiWrite}>
            {isEn ? 'Insert AI paragraph' : 'AI 写入一段'}
          </button>
          <Toast toast={toast.toast} />
        </span>
        <button
          className="btn"
          onClick={() => managers.localUndoManager.undo()}
          disabled={!status.canUndo}
        >
          {isEn ? 'Undo local' : '撤销本地编辑'}
        </button>
        <button
          className="btn"
          onClick={() => managers.localUndoManager.redo()}
          disabled={!status.canRedo}
        >
          {isEn ? 'Redo local' : '重做本地编辑'}
        </button>
        <button
          className="btn"
          onClick={() => managers.agentUndoManager.undo()}
          disabled={!status.canUndoAgent}
        >
          {isEn ? 'Undo AI' : '撤销 AI 编辑'}
        </button>
      </div>

      <div className="chips">
        <span className={`chip${status.canUndo ? ' ok' : ''}`}>
          {isEn ? 'Local undo:' : '本地可撤销:'} <b>{String(status.canUndo)}</b>
        </span>
        <span className={`chip${status.canRedo ? ' ok' : ''}`}>
          {isEn ? 'Local redo:' : '本地可重做:'} <b>{String(status.canRedo)}</b>
        </span>
        <span className={`chip${status.canUndoAgent ? ' ok' : ''}`}>
          {isEn ? 'AI undo:' : 'AI 可撤销:'} <b>{String(status.canUndoAgent)}</b>
        </span>
      </div>

      <SplitPanes
        label={isEn ? 'Collaborative editors' : '协同编辑双栏'}
        panes={[
          {
            id: 'local',
            label: isEn ? 'Local editor' : '本地编辑',
            className: 'collab-pane',
            content: (
              <>
                <span className="pane-label">
                  {isEn ? 'Local editor (human) — syncs live' : '本地编辑（人）— 输入即同步到右侧'}
                </span>
                <EditorContent editor={editorLocal} />
              </>
            ),
          },
          {
            id: 'agent',
            label: isEn ? 'AI editor' : 'AI 编辑器',
            className: 'collab-pane ai',
            content: (
              <>
                <span className="pane-label">
                  {isEn ? 'AI editor — writes with AGENT_ORIGIN' : 'AI 编辑器 — 内容写入使用 AGENT_ORIGIN'}
                </span>
                <EditorContent editor={editorAgent} />
              </>
            ),
          },
        ]}
      />

      <p className="demo-note">
        {isEn
          ? 'Keep typing in the trailing blank line to stay in the local undo stack; undoing AI removes only AI-authored paragraphs. No websocket server is needed for this demo.'
          : '验证方法：在左栏末尾空行输入文字 → 点「撤销 AI 编辑」不影响你的输入；点「AI 写入一段」（AI 段落插在末尾空行之前）→ 再输入后点「撤销本地编辑」，不回退 AI 段落。边界提示：撤销 AI 会整段移除 AI 写入的段落（Yjs 宿主删除语义），请勿把光标点进 AI 段落内部输入，否则该段被撤销时其中的输入会一并删除；末尾空行是固定的本地输入区。y-websocket 在 SDK 内仅为类型依赖，本页无需任何服务端。'}
      </p>

      <div className="demo-code-ref">
        <Accordion
          id="ref-collab"
          title={isEn ? 'Code reference' : '代码参考'}
          summary={
            isEn
              ? 'Member and presence computation with computeMembers / tiloAwarenessAdapter.'
              : 'computeMembers / tiloAwarenessAdapter 的成员与状态计算。'
          }
        >
          <CodeSample label="/collab" code={SNIPPETS.collab} />
        </Accordion>
      </div>
    </DemoCard>
  );
}

export default CollabDemo;
