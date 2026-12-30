/**
 * DocxPage — /docx 与 /docx/en Word 审阅与修订对比演示页
 */
import { useLocale } from '../i18n';
import { PageHeader, TryBox } from '../components/PageHeader';
import { getNavItem } from '../navigation';
import DocxDemo from '../components/DocxDemo';

const item = getNavItem('docx');

const TRY_ITEMS_ZH = [
  '点击「分页视图」切换为 A4 竖排正文 + 横排附表双页纸面，并用「上一页 / 下一页」翻页或切回连续阅读。',
  '在「审阅预览」右侧栏切换「批注 / 修订」Tab，按审阅人筛选修订并点击卡片高亮正文。',
  '点击「纯文本视图」按钮，通过 renderMarkdownView 插槽切换至合并单元格与嵌套表视图。',
  '切到「修订对比」查看邻接 delete+insert 自动归并为「修改」卡片，并切换「无差异样例」验证空态。',
  '切到「审查报告联动」点击报告中的定位按钮，触发 DocxPreviewHandle.scrollToAnchor 滚动高亮。',
];

const TRY_ITEMS_EN = [
  'Click "Paginated" to switch to A4 portrait + landscape appendix pages, then navigate with Prev / Next or return to Continuous view.',
  'In "Review Preview", switch between the Comments / Revisions tabs, filter revisions by reviewer, and click a card to highlight the clause.',
  'Click "Plain Text" to preview merged cells and nested tables through the renderMarkdownView slot.',
  'Switch to "Revision Compare" to see adjacent delete+insert pairs merged into Modified cards, and toggle "No Diff" to verify the empty state.',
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
