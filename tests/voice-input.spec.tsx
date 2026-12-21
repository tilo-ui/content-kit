/**
 * voice-input.spec.tsx — RichEditor 语音输入按钮（流式 / 非流式适配器契约）
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import React from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import type { Editor } from '@tiptap/core';

vi.mock('@tiptap/react/menus', () => ({
  BubbleMenu: ({ children, className }: any) => (
    <div className={className} data-testid="table-bubble-menu-root">
      {children}
    </div>
  ),
}));

// jsdom 未实现 Range 几何测量与 scrollIntoView，Tiptap focus 命令会读取光标坐标
if (typeof Range !== 'undefined') {
  if (!(Range.prototype as any).getClientRects) {
    (Range.prototype as any).getClientRects = () => [];
  }
  if (!(Range.prototype as any).getBoundingClientRect) {
    (Range.prototype as any).getBoundingClientRect = () => ({
      x: 0,
      y: 0,
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      width: 0,
      height: 0,
      toJSON: () => ({}),
    });
  }
}
if (typeof Element !== 'undefined' && !(Element.prototype as any).scrollIntoView) {
  (Element.prototype as any).scrollIntoView = () => undefined;
}

import {
  RichEditor,
  VoiceInputButton,
  createDefaultEditorExtensions,
  type VoiceInputAdapter,
  type VoiceInputHandlers,
} from '../src/editor';

function createMockAdapter(overrides: Partial<VoiceInputAdapter> = {}) {
  let handlers: VoiceInputHandlers | null = null;
  const start = vi.fn((h: VoiceInputHandlers) => {
    handlers = h;
  });
  const stop = vi.fn();
  const cancel = vi.fn();
  const adapter: VoiceInputAdapter = { start, stop, cancel, ...overrides };
  return {
    adapter,
    start,
    stop,
    cancel,
    getHandlers: () => {
      if (!handlers) throw new Error('adapter.start 尚未被调用');
      return handlers;
    },
    setHandlers: (h: VoiceInputHandlers | null) => {
      handlers = h;
    },
  };
}

describe('RichEditor voiceInput 集成', () => {
  it('不传 voiceInput 时不渲染任何语音输入 DOM', () => {
    render(<RichEditor value="正文" />);

    expect(screen.queryByTestId('tk-rich-editor-voice-input')).toBeNull();
    expect(screen.queryByTestId('tk-rich-editor-voice-input-button')).toBeNull();
    expect(screen.getByTestId('tk-rich-editor').className).not.toContain('tk-editor-box--voice-input');
  });

  it('传入 voiceInput 后在右下角渲染语音按钮，并可进入录音态', async () => {
    const mock = createMockAdapter();
    render(<RichEditor value="正文" voiceInput={{ adapter: mock.adapter }} />);

    const box = screen.getByTestId('tk-rich-editor');
    expect(box.className).toContain('tk-editor-box--voice-input');
    expect(screen.getByTestId('tk-rich-editor-voice-input').getAttribute('data-state')).toBe('idle');

    const button = screen.getByTestId('tk-rich-editor-voice-input-button');
    expect(button.getAttribute('aria-label')).toBe('语音输入');
    fireEvent.click(button);

    await waitFor(() => {
      expect(button.getAttribute('aria-pressed')).toBe('true');
    });
    expect(mock.start).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('tk-rich-editor-voice-input-panel')).toBeTruthy();
    expect(screen.getByTestId('tk-rich-editor-voice-input-label').textContent).toBe('正在聆听…');
    expect(screen.getByTestId('tk-rich-editor-voice-input-text').textContent).toBe(
      '开始说话后，识别内容会显示在这里',
    );
    expect(button.getAttribute('aria-label')).toBe('停止语音输入');
  });

  it('流式接口：onInterim 实时展示中间文本，onFinal 后插入最终文本并复位', async () => {
    const mock = createMockAdapter();
    const onChange = vi.fn();
    render(<RichEditor value="" onChange={onChange} voiceInput={{ adapter: mock.adapter }} />);

    const button = screen.getByTestId('tk-rich-editor-voice-input-button');
    fireEvent.click(button);
    await waitFor(() => expect(button.getAttribute('aria-pressed')).toBe('true'));

    // 流式中间文本只在浮层展示，不写入文档
    act(() => mock.getHandlers().onInterim('你好'));
    expect(screen.getByTestId('tk-rich-editor-voice-input-text').textContent).toBe('你好');

    act(() => mock.getHandlers().onInterim('你好，世界'));
    expect(screen.getByTestId('tk-rich-editor-voice-input-text').textContent).toBe('你好，世界');
    expect(screen.getByTestId('tk-rich-editor-content').textContent).toBe('');

    // 停止后进入识别中态
    fireEvent.click(button);
    expect(mock.stop).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('tk-rich-editor-voice-input-label').textContent).toBe('正在识别…');

    // 最终文本落盘：插入编辑器、回调 onChange、关闭浮层
    act(() => mock.getHandlers().onFinal('你好，世界。'));
    await waitFor(() => {
      expect(screen.queryByTestId('tk-rich-editor-voice-input-panel')).toBeNull();
    });
    expect(screen.getByTestId('tk-rich-editor-content').textContent).toContain('你好，世界。');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('你好，世界。');
    expect(screen.getByTestId('tk-rich-editor-voice-input').getAttribute('data-state')).toBe('idle');
  });

  it('非流式接口：stop 后由 onFinal 一次性返回文本并插入编辑器', async () => {
    const mock = createMockAdapter();
    const onChange = vi.fn();
    render(<RichEditor value="" onChange={onChange} voiceInput={{ adapter: mock.adapter }} />);

    const button = screen.getByTestId('tk-rich-editor-voice-input-button');
    fireEvent.click(button);
    await waitFor(() => expect(button.getAttribute('aria-pressed')).toBe('true'));

    fireEvent.click(button);
    expect(mock.stop).toHaveBeenCalledTimes(1);

    // stop() 返回的 Promise 允许是异步转写（非流式上传识别）
    act(() => mock.getHandlers().onFinal('这是一段非流式识别结果。'));
    await waitFor(() => {
      expect(screen.queryByTestId('tk-rich-editor-voice-input-panel')).toBeNull();
    });
    expect(onChange).toHaveBeenCalledWith('这是一段非流式识别结果。');
    expect(screen.getByTestId('tk-rich-editor-content').textContent).toContain('这是一段非流式识别结果。');
  });

  it('多段识别结果按段落插入，Markdown 输出为分段正文', async () => {
    const mock = createMockAdapter();
    const onChange = vi.fn();
    render(<RichEditor value="" onChange={onChange} voiceInput={{ adapter: mock.adapter }} />);

    const button = screen.getByTestId('tk-rich-editor-voice-input-button');
    fireEvent.click(button);
    await waitFor(() => expect(button.getAttribute('aria-pressed')).toBe('true'));
    fireEvent.click(button);

    act(() => mock.getHandlers().onFinal('第一句。\n第二句。'));
    await waitFor(() => {
      expect(onChange).toHaveBeenCalledWith('第一句。\n\n第二句。');
    });
    const html = screen.getByTestId('tk-rich-editor-content').innerHTML;
    expect(html).toContain('<p>第一句。</p>');
    expect(html).toContain('<p>第二句。</p>');
  });

  it('取消本次语音输入：调用 adapter.cancel、不写入内容，且忽略迟到的终态回调', async () => {
    const mock = createMockAdapter();
    const onChange = vi.fn();
    render(<RichEditor value="原始内容" onChange={onChange} voiceInput={{ adapter: mock.adapter }} />);

    const button = screen.getByTestId('tk-rich-editor-voice-input-button');
    fireEvent.click(button);
    await waitFor(() => expect(button.getAttribute('aria-pressed')).toBe('true'));

    act(() => mock.getHandlers().onInterim('草稿'));
    fireEvent.click(screen.getByTestId('tk-rich-editor-voice-input-cancel'));

    expect(mock.cancel).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('tk-rich-editor-voice-input-panel')).toBeNull();
    expect(screen.getByTestId('tk-rich-editor-content').textContent).toBe('原始内容');
    expect(onChange).not.toHaveBeenCalled();

    // 取消后会话已失效，迟到的 onFinal 不得污染文档
    act(() => mock.getHandlers().onFinal('迟到结果'));
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByTestId('tk-rich-editor-content').textContent).toBe('原始内容');
  });

  it('adapter.start 抛错时展示错误浮层，且不进入录音态', async () => {
    const mock = createMockAdapter({
      start: vi.fn().mockRejectedValue(new Error('麦克风权限被拒绝')),
    });
    render(<RichEditor value="" voiceInput={{ adapter: mock.adapter }} />);

    const button = screen.getByTestId('tk-rich-editor-voice-input-button') as HTMLButtonElement;
    fireEvent.click(button);

    await waitFor(() => {
      expect(screen.getByTestId('tk-rich-editor-voice-input-panel').getAttribute('role')).toBe('alert');
    });
    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByTestId('tk-rich-editor-voice-input-label').textContent).toBe('语音输入失败，请重试');
    expect(screen.getByTestId('tk-rich-editor-voice-input-error').textContent).toBe('麦克风权限被拒绝');
  });

  it('onError 回调展示具体错误信息，并允许再次点击重新开始', async () => {
    const mock = createMockAdapter();
    render(<RichEditor value="" voiceInput={{ adapter: mock.adapter }} />);

    const button = screen.getByTestId('tk-rich-editor-voice-input-button');
    fireEvent.click(button);
    await waitFor(() => expect(button.getAttribute('aria-pressed')).toBe('true'));

    act(() => mock.getHandlers().onError(new Error('积分不足')));
    await waitFor(() => {
      expect(screen.getByTestId('tk-rich-editor-voice-input-error').textContent).toBe('积分不足');
    });
    expect(button.getAttribute('aria-pressed')).toBe('false');

    fireEvent.click(button);
    await waitFor(() => {
      expect(mock.start).toHaveBeenCalledTimes(2);
      expect(button.getAttribute('aria-pressed')).toBe('true');
    });
  });

  it('识别结果为空时给出空结果提示且不插入内容', async () => {
    const mock = createMockAdapter();
    const onChange = vi.fn();
    render(<RichEditor value="已有内容" onChange={onChange} voiceInput={{ adapter: mock.adapter }} />);

    const button = screen.getByTestId('tk-rich-editor-voice-input-button');
    fireEvent.click(button);
    await waitFor(() => expect(button.getAttribute('aria-pressed')).toBe('true'));
    fireEvent.click(button);

    act(() => mock.getHandlers().onFinal('   \n  '));
    await waitFor(() => {
      expect(screen.getByTestId('tk-rich-editor-voice-input-error').textContent).toBe('未识别到声音内容');
    });
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByTestId('tk-rich-editor-content').textContent).toBe('已有内容');
  });

  it('onEnd 回调无终态结果时自动复位到空闲态', async () => {
    const mock = createMockAdapter();
    const onChange = vi.fn();
    render(<RichEditor value="已有内容" onChange={onChange} voiceInput={{ adapter: mock.adapter }} />);

    const button = screen.getByTestId('tk-rich-editor-voice-input-button');
    fireEvent.click(button);
    await waitFor(() => expect(button.getAttribute('aria-pressed')).toBe('true'));

    act(() => mock.getHandlers().onEnd?.());
    await waitFor(() => {
      expect(button.getAttribute('aria-pressed')).toBe('false');
      expect(screen.queryByTestId('tk-rich-editor-voice-input-panel')).toBeNull();
    });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('编辑器 disabled 或 config.disabled 时按钮禁用且不调用适配器', () => {
    const mock1 = createMockAdapter();
    const { rerender } = render(
      <RichEditor value="正文" disabled voiceInput={{ adapter: mock1.adapter }} />,
    );
    const button1 = screen.getByTestId('tk-rich-editor-voice-input-button') as HTMLButtonElement;
    expect(button1.disabled).toBe(true);
    fireEvent.click(button1);
    expect(mock1.start).not.toHaveBeenCalled();

    const mock2 = createMockAdapter();
    rerender(
      <RichEditor value="正文" voiceInput={{ adapter: mock2.adapter, disabled: true }} />,
    );
    const button2 = screen.getByTestId('tk-rich-editor-voice-input-button') as HTMLButtonElement;
    expect(button2.disabled).toBe(true);
    fireEvent.click(button2);
    expect(mock2.start).not.toHaveBeenCalled();
  });

  it('transformText 在最终插入前生效，onEnd 不会重复插入', async () => {
    const mock = createMockAdapter();
    const onChange = vi.fn();
    render(
      <RichEditor
        value=""
        onChange={onChange}
        voiceInput={{
          adapter: mock.adapter,
          transformText: (text) => text.replace(/嗯/g, ''),
        }}
      />,
    );

    const button = screen.getByTestId('tk-rich-editor-voice-input-button');
    fireEvent.click(button);
    await waitFor(() => expect(button.getAttribute('aria-pressed')).toBe('true'));
    fireEvent.click(button);

    act(() => {
      mock.getHandlers().onFinal('嗯，好的。');
      mock.getHandlers().onEnd?.();
    });
    await waitFor(() => expect(onChange).toHaveBeenCalledWith('，好的。'));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('到达 maxDurationSeconds 自动触发 stop()', async () => {
    const mock = createMockAdapter();
    render(
      <RichEditor
        value=""
        voiceInput={{ adapter: mock.adapter, maxDurationSeconds: 0.5 }}
      />,
    );

    const button = screen.getByTestId('tk-rich-editor-voice-input-button');
    fireEvent.click(button);
    await waitFor(() => expect(button.getAttribute('aria-pressed')).toBe('true'));

    await waitFor(() => expect(mock.stop).toHaveBeenCalledTimes(1), { timeout: 2500 });
  });

  it('会话进行中宿主替换 adapter 实例时，stop 仍调用启动该会话的适配器', async () => {
    const oldMock = createMockAdapter();
    const newMock = createMockAdapter();
    const onChange = vi.fn();
    const { rerender } = render(
      <RichEditor value="" onChange={onChange} voiceInput={{ adapter: oldMock.adapter }} />,
    );

    const button = screen.getByTestId('tk-rich-editor-voice-input-button');
    fireEvent.click(button);
    await waitFor(() => expect(button.getAttribute('aria-pressed')).toBe('true'));

    rerender(<RichEditor value="" onChange={onChange} voiceInput={{ adapter: newMock.adapter }} />);
    fireEvent.click(button);

    expect(oldMock.stop).toHaveBeenCalledTimes(1);
    expect(newMock.stop).not.toHaveBeenCalled();

    act(() => oldMock.getHandlers().onFinal('旧适配器结果'));
    await waitFor(() => {
      expect(screen.queryByTestId('tk-rich-editor-voice-input-panel')).toBeNull();
    });
    expect(onChange).toHaveBeenCalledWith('旧适配器结果');
  });
});

describe('VoiceInputButton 独立组件与光标插入', () => {
  function StandaloneHarness({
    adapter,
    onEditor,
  }: {
    adapter: VoiceInputAdapter;
    onEditor: (editor: Editor) => void;
  }) {
    const editor = useEditor({
      immediatelyRender: false,
      extensions: createDefaultEditorExtensions(),
      content: '<p>第一段内容</p><p>第二段内容</p>',
    });
    if (editor) onEditor(editor);
    return (
      <div>
        {editor && <VoiceInputButton editor={editor} config={{ adapter, insertAt: 'cursor' }} />}
        {editor && <EditorContent editor={editor} />}
      </div>
    );
  }

  it('默认 insertAt="cursor" 时在启动时的光标位置插入最终文本', async () => {
    const mock = createMockAdapter();
    let editorInstance: Editor | null = null;
    render(
      <StandaloneHarness
        adapter={mock.adapter}
        onEditor={(ed) => {
          editorInstance = ed;
        }}
      />,
    );

    // 把光标放到第一段末尾（第一段 5 个字符 → 位置 6）
    act(() => {
      editorInstance!.commands.setTextSelection(6);
    });

    const button = screen.getByTestId('tk-rich-editor-voice-input-button');
    fireEvent.click(button);
    await waitFor(() => expect(button.getAttribute('aria-pressed')).toBe('true'));
    fireEvent.click(button);
    act(() => mock.getHandlers().onFinal('插入文本'));

    await waitFor(() => {
      expect(editorInstance!.getHTML()).toBe('<p>第一段内容插入文本</p><p>第二段内容</p>');
    });
  });

  it('编辑器中途聚焦后主动把光标放到文首（位置 1）时，仍在文首插入而非追加文末', async () => {
    const mock = createMockAdapter();
    let editorInstance: Editor | null = null;
    render(
      <StandaloneHarness
        adapter={mock.adapter}
        onEditor={(ed) => {
          editorInstance = ed;
        }}
      />,
    );

    // 模拟用户已聚焦过编辑器，然后主动把光标放到文首
    act(() => {
      editorInstance!.commands.focus('start');
      editorInstance!.emit('focus', {
        editor: editorInstance!,
        event: new FocusEvent('focus'),
        transaction: editorInstance!.state.tr,
      });
      editorInstance!.commands.setTextSelection(1);
    });

    const button = screen.getByTestId('tk-rich-editor-voice-input-button');
    fireEvent.click(button);
    await waitFor(() => expect(button.getAttribute('aria-pressed')).toBe('true'));
    fireEvent.click(button);
    act(() => mock.getHandlers().onFinal('文首插入'));

    await waitFor(() => {
      expect(editorInstance!.getHTML()).toBe('<p>文首插入第一段内容</p><p>第二段内容</p>');
    });
  });
});