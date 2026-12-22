/**
 * CollabPage — /collab 协同编辑
 */
import { PageHeader, TryBox } from '../components/PageHeader';
import { getNavItem } from '../navigation';
import CollabDemo from '../components/CollabDemo';

const item = getNavItem('collab');

export function CollabPage() {
  return (
    <>
      <PageHeader item={item}>
        <TryBox
          items={[
            '在左侧末尾的空行输入文字，右侧 AI 编辑器实时同步。',
            '点「AI 写入一段」后再点「撤销 AI 编辑」：只移除 AI 段落，本地输入保留。',
            '点「AI 写入一段」后继续输入，再点「撤销本地编辑」：本地输入回退，AI 段落不受影响。',
          ]}
        />
      </PageHeader>
      <CollabDemo />
    </>
  );
}

export default CollabPage;