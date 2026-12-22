/**
 * ContentPage — /content 形态判定与清洗
 */
import { PageHeader } from '../components/PageHeader';
import { getNavItem } from '../navigation';
import ContentDemo from '../components/ContentDemo';

const item = getNavItem('content');

export function ContentPage() {
  return (
    <>
      <PageHeader item={item} />
      <ContentDemo />
    </>
  );
}

export default ContentPage;