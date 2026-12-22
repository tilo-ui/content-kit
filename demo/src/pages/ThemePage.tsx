/**
 * ThemePage — /theme 主题 token 契约
 */
import { PageHeader, TryBox } from '../components/PageHeader';
import { getNavItem } from '../navigation';
import ThemeDemo from '../components/ThemeDemo';

const item = getNavItem('theme');

export function ThemePage() {
  return (
    <>
      <PageHeader item={item}>
        <TryBox
          items={[
            '点「暗色预设」：token 经 themeStyle() 校验后注入预览容器，页面无需重建样式表。',
            '手动改任意 token 值（如 --tk-bg 或 --tk-font-size-body），下方预览实时生效。',
            '点「注入非法值」：url(、分号拼接与未知 key 被逐条拒绝，并给出拒绝原因。',
          ]}
        />
      </PageHeader>
      <ThemeDemo />
    </>
  );
}

export default ThemePage;