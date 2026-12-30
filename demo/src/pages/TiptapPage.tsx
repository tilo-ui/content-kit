/**
 * TiptapPage — /tiptap 富文本编辑器（中英双语）
 */
import { useLocale } from '../i18n';
import { PageHeader, TryBox } from '../components/PageHeader';
import { getNavItem } from '../navigation';
import TiptapDemo from '../components/TiptapDemo';

const item = getNavItem('tiptap');

const TRY_ZH = [
  '工具栏在「折叠 / 平铺」间切换：折叠态按文字样式、标题、对齐等类别收进菜单，窄屏不挤压正文。',
  '载入「合并单元格样例」或「大表样例」：拖动列边改列宽，观察 colspan / rowspan 是否保持对齐。',
  '「容器宽度」切到 420px 抽屉窄屏，体验工具栏平滑横滚与正文重排。',
  '语音输入选「流式模拟」后点右下角麦克风：识别中间文本实时出现在浮层，停止后写入光标位置。',
];

const TRY_EN = [
  'Switch toolbar layout between Collapsed and Flat: grouped menus keep narrow viewports uncluttered.',
  'Load the Merged Cells or Large Table sample and drag column borders to verify persistent alignment.',
  'Set Container width to 420px to preview smooth horizontal toolbar scrolling.',
  'Enable Streaming mock voice input and click the bottom-right mic to test live interim text insertion.',
];

export function TiptapPage() {
  const isEn = useLocale() === 'en';
  return (
    <>
      <PageHeader item={item}>
        <TryBox items={isEn ? TRY_EN : TRY_ZH} />
      </PageHeader>
      <TiptapDemo />
    </>
  );
}

export default TiptapPage;
