/**
 * MermaidPage — /mermaid 图表渲染
 */
import { PageHeader } from '../components/PageHeader';
import { getNavItem } from '../navigation';
import MermaidSection from '../components/MermaidSection';

const item = getNavItem('mermaid');

export function MermaidPage() {
  return (
    <>
      <PageHeader item={item} />
      <MermaidSection />
    </>
  );
}

export default MermaidPage;