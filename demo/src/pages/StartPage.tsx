/**
 * StartPage — 开发接入
 */
import { PageHeader } from '../components/PageHeader';
import { getNavItem } from '../navigation';
import StartSection from '../components/StartSection';

const item = getNavItem('start');

export function StartPage() {
  return (
    <>
      <PageHeader item={item} />
      <StartSection />
    </>
  );
}

export default StartPage;