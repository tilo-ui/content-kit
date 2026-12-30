/**
 * ConvertPage — /convert 与 /convert/en 双向转换及 Word HTML 转换对照
 */
import { useLocale } from '../i18n';
import { PageHeader, TryBox } from '../components/PageHeader';
import { getNavItem } from '../navigation';
import ConvertDemo from '../components/ConvertDemo';
import DocxConvertDemo from '../components/DocxConvertDemo';

const item = getNavItem('convert');

const TRY_ITEMS_ZH = [
  '在第一张卡片中切换 HTML 站内信、Markdown 备注或合并表头样例，对比 ensureHtml / ensureInlineHtml / htmlToMarkdown / projectDocxHtmlToMarkdown。',
  '在下方「Word（.docx HTML）转 Markdown 与效果预览」卡片中切换「原始效果预览」，对照右侧「渲染效果预览」「结构化结果」「纯 GFM 对比」。',
  '直接编辑 Word HTML 源码，观察右侧复杂表数量与对齐块渲染是否实时更新。',
];

const TRY_ITEMS_EN = [
  'In the first card, switch between HTML Ticket, Markdown Note, and Merged / Nested Table to compare ensureHtml, ensureInlineHtml, htmlToMarkdown, and projectDocxHtmlToMarkdown.',
  'In the "Word (.docx HTML) to Markdown & Preview" card below, toggle "Original Preview" and compare "Rendered Preview", "Structured Output", and "Pure GFM Compare".',
  'Edit the Word HTML source directly and watch the rich-table count and alignment blocks update live.',
];

export function ConvertPage() {
  const locale = useLocale();
  const isEn = locale === 'en';

  return (
    <>
      <PageHeader item={item} locale={locale}>
        <TryBox
          title={isEn ? 'Try these' : '可以这样试'}
          items={isEn ? TRY_ITEMS_EN : TRY_ITEMS_ZH}
        />
      </PageHeader>
      <ConvertDemo />
      <DocxConvertDemo />
    </>
  );
}

export default ConvertPage;
