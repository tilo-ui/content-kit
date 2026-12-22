/**
 * ScenariosPage — 按场景接入
 */
import { PageHeader } from '../components/PageHeader';
import { getNavItem } from '../navigation';
import ScenarioSection from '../components/ScenarioSection';

const item = getNavItem('scenarios');

export function ScenariosPage() {
  return (
    <>
      <PageHeader item={item} />
      <ScenarioSection />
    </>
  );
}

export default ScenariosPage;