/**
 * SiteFooter — 全站统一页脚（所有页面共用）
 */
import { GITHUB } from '../data/repos';
import { CONTENT_KIT_VERSION } from '@tilo-ui/content-kit/theme';
import { RepoLinks } from './RepoLinks';

export function SiteFooter() {
  return (
    <footer className="footer">
      <span>
        @tilo-ui/content-kit · v{CONTENT_KIT_VERSION} · MIT License
      </span>
      <span className="footer-links">
        <RepoLinks variant="text" className="repo-links--scope" />
        <a href={`${GITHUB.blobMain}/LICENSE`} target="_blank" rel="noreferrer">
          MIT License
        </a>
      </span>
    </footer>
  );
}

export default SiteFooter;