/**
 * CollabPage — /collab 协同编辑（中英双语）
 */
import { useLocale } from '../i18n';
import { PageHeader, TryBox } from '../components/PageHeader';
import { getNavItem } from '../navigation';
import CollabDemo from '../components/CollabDemo';

const item = getNavItem('collab');

const TRY_ZH = [
  '在左侧末尾的空行输入文字，右侧 AI 编辑器实时同步。',
  '点「AI 写入一段」后再点「撤销 AI 编辑」：只移除 AI 段落，本地输入保留。',
  '点「AI 写入一段」后继续输入，再点「撤销本地编辑」：本地输入回退，AI 段落不受影响。',
];

const TRY_EN = [
  'Type in the trailing blank line on the left and watch the AI pane sync live.',
  'Click "Insert AI paragraph" then "Undo AI": only the AI paragraph is removed.',
  'Insert an AI paragraph, keep typing locally, then click "Undo local": your edit reverts without touching AI text.',
];

export function CollabPage() {
  const isEn = useLocale() === 'en';
  return (
    <>
      <PageHeader item={item}>
        <TryBox items={isEn ? TRY_EN : TRY_ZH} />
      </PageHeader>
      <CollabDemo />
    </>
  );
}

export default CollabPage;
