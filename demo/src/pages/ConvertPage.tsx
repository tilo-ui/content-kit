/**
 * ConvertPage — /convert 双向转换
 */
import { PageHeader } from '../components/PageHeader';
import { getNavItem } from '../navigation';
import ConvertDemo from '../components/ConvertDemo';

const item = getNavItem('convert');

export function ConvertPage() {
  return (
    <>
      <PageHeader item={item} />
      <ConvertDemo />
    </>
  );
}

export default ConvertPage;