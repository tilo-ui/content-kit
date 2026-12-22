/**
 * DocsPage — 使用文档
 */
import { PageHeader } from '../components/PageHeader';
import { getNavItem } from '../navigation';
import DocsSection from '../components/DocsSection';

const item = getNavItem('docs');

export function DocsPage() {
  return (
    <>
      <PageHeader item={item} />
      <DocsSection />
    </>
  );
}

export default DocsPage;