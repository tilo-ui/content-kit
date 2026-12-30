/**
 * LegalPage — /legal 法律文书规则（中英双语）
 */
import { useLocale } from '../i18n';
import { PageHeader, TryBox } from '../components/PageHeader';
import { getNavItem } from '../navigation';
import LegalDemo from '../components/LegalDemo';

const item = getNavItem('legal');

const TRY_ZH = [
  '切换三个规则开关，右侧源码与下方渲染效果实时更新。',
  '「二月份市场行情波动」不会被当成章节标题；「三、判令被告支付货款。」因句末断句标点被排除。',
  '这个入口只对中文公文书写习惯成立，不做法律业务时整块跳过即可。',
];

const TRY_EN = [
  'Toggle the three rule switches to see live updates in both Markdown source and preview.',
  'Sample Chinese phrases show false-positive guards: ordinals (二月份) and sentence punctuation (。) are excluded.',
  'This entry applies only to Chinese legal filings — skip it completely for unrelated domains.',
];

export function LegalPage() {
  const isEn = useLocale() === 'en';
  return (
    <>
      <PageHeader item={item}>
        <TryBox items={isEn ? TRY_EN : TRY_ZH} />
      </PageHeader>
      <LegalDemo />
    </>
  );
}

export default LegalPage;
