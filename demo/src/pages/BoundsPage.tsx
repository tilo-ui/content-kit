/**
 * BoundsPage — 范围与边界
 */
import { PageHeader } from '../components/PageHeader';
import { getNavItem } from '../navigation';
import BoundsSection from '../components/BoundsSection';

const item = getNavItem('bounds');

export function BoundsPage() {
  return (
    <>
      <PageHeader item={item} />
      <BoundsSection />
    </>
  );
}

export default BoundsPage;