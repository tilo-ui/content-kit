/**
 * LegalPage — /legal 法律文书规则
 */
import { PageHeader, TryBox } from '../components/PageHeader';
import { getNavItem } from '../navigation';
import LegalDemo from '../components/LegalDemo';

const item = getNavItem('legal');

export function LegalPage() {
  return (
    <>
      <PageHeader item={item}>
        <TryBox
          items={[
            '切换三个规则开关，右侧源码与下方渲染效果实时更新。',
            '「二月份市场行情波动」不会被当成章节标题；「三、判令被告支付货款。」因句末断句标点被排除。',
            '这个入口只对中文公文书写习惯成立，不做法律业务时整块跳过即可。',
          ]}
        />
      </PageHeader>
      <LegalDemo />
    </>
  );
}

export default LegalPage;