/**
 * MarkdownPage — /markdown 流式渲染（中英双语）
 */
import { useLocale } from '../i18n';
import { PageHeader, TryBox } from '../components/PageHeader';
import { getNavItem } from '../navigation';
import DemoSection from '../DemoSection';
import ReviewTagsDemo from '../components/ReviewTagsDemo';

const item = getNavItem('markdown');

const TRY_ZH = [
  '勾选「骨架占位」：未闭合片段从自动补全切换为三点骨架组件，对比左栏变化。',
  '勾选「关闭默认样式」：只移除 SDK 对 table / ul / ol / pre / blockquote 的默认排版，内容结构不变。',
  '点击正文里的引用高亮：演示 urlTransform 放行自定义协议，其余危险协议仍走默认过滤。',
  '左栏底部实时显示渲染次数与预处理 / 提交耗时，来自 debug.onMetrics。',
];

const TRY_EN = [
  'Check "Skeleton placeholder" to switch unclosed fragments from auto-completion to animated placeholders.',
  'Check "Disable default styles" to remove default table/list/code/quote styles without altering DOM structure.',
  'Click either highlighted citation link to see urlTransform allow cite:// while filtering unsafe schemes.',
  'Live render count and preprocess/commit timings at the bottom come from debug.onMetrics.',
];

export function MarkdownPage() {
  const isEn = useLocale() === 'en';
  return (
    <>
      <PageHeader item={item}>
        <TryBox items={isEn ? TRY_EN : TRY_ZH} />
      </PageHeader>
      <DemoSection />
      <ReviewTagsDemo />
    </>
  );
}

export default MarkdownPage;
