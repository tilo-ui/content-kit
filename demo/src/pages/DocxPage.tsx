/**
 * DocxPage — /docx 与 /docx/en Word 审阅与修订对比演示页
 */
import { useLocale } from '../i18n';
import { PageHeader, TryBox } from '../components/PageHeader';
import { getNavItem } from '../navigation';
import DocxDemo from '../components/DocxDemo';

const item = getNavItem('docx');

const TRY_ITEMS_ZH = [
  '在「审阅预览」中切换 4 组样例：合同审阅、横竖混排长表（自动开启分页与表头重复）、仅修订无批注、无修订定稿（自动收起审阅面板）。',
  '点击「宽屏 100% / 窄屏 520px」模拟容器宽度变化，观察侧栏自动降级为抽屉与堆叠布局。',
  '点击「纯文本视图」按钮，通过 renderMarkdownView 插槽切换至合并单元格与嵌套表视图。',
  '切到「修订对比」切换有差异样例 / 仅格式修订 / 无差异样例，核验非正文修订不会被误判为「无差异」。',
  '切到「审查报告联动」点击报告中的定位按钮，触发 DocxPreviewHandle.scrollToAnchor 滚动高亮。',
];

const TRY_ITEMS_EN = [
  'Switch between 4 samples in Review Preview: Contract Review, Mixed Sections & Long Table (auto-paginated with repeated headers), Revisions Only, and Clean Final (panel auto-hidden).',
  'Toggle Wide 100% / Narrow 520px to preview responsive degradation from sidebar to drawer and stacked layout.',
  'Click "Plain Text" to preview merged cells and nested tables through the renderMarkdownView slot.',
  'Switch to "Revision Compare" and test With Diff, Format-Only, and No Diff to confirm formatting revisions are not falsely reported as empty.',
  'Open "Report Link" and click a locate button to trigger DocxPreviewHandle.scrollToAnchor scrolling and highlighting.',
];

export function DocxPage({ locale }: { locale?: 'zh' | 'en' }) {
  const ctxLocale = useLocale();
  const effectiveLocale = locale ?? ctxLocale;
  const isEn = effectiveLocale === 'en';
  const langSwitch = (
    <div className="lang-switch" role="group" aria-label={isEn ? 'Language switcher' : '语言切换'}>
      <a
        className={`lang-switch-link${!isEn ? ' active' : ''}`}
        href="#/docx"
        aria-current={!isEn ? 'true' : undefined}
      >
        中文
      </a>
      <a
        className={`lang-switch-link${isEn ? ' active' : ''}`}
        href="#/docx/en"
        aria-current={isEn ? 'true' : undefined}
      >
        English
      </a>
    </div>
  );

  return (
    <>
      <PageHeader item={item} locale={effectiveLocale} extra={langSwitch}>
        <TryBox
          title={isEn ? 'Try these' : '可以这样试'}
          items={isEn ? TRY_ITEMS_EN : TRY_ITEMS_ZH}
        />
      </PageHeader>
      <DocxDemo locale={effectiveLocale} />
    </>
  );
}

export default DocxPage;
