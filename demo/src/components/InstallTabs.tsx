/**
 * InstallTabs — 包管理器安装命令切换（pnpm / npm / yarn）
 */
import { useState } from 'react';
import { INSTALL_SNIPPETS, PACKAGE_MANAGERS, type PackageManager } from '../data/snippets';
import { useLocale } from '../i18n';
import { Tabs } from './Tabs';
import { CopyButton } from './CodeSample';

const LABELS: Record<PackageManager, string> = { pnpm: 'pnpm', npm: 'npm', yarn: 'yarn' };

export function InstallTabs({ className }: { className?: string }) {
  const locale = useLocale();
  const [pm, setPm] = useState<PackageManager>('pnpm');
  const command = INSTALL_SNIPPETS[pm];

  return (
    <div className={`install-tabs ${className ?? ''}`.trim()}>
      <Tabs
        items={PACKAGE_MANAGERS.map((id) => ({ id, label: LABELS[id] }))}
        value={pm}
        onChange={setPm}
        label={locale === 'en' ? 'Package manager' : '包管理器'}
      />
      <div className="install-command">
        <code>{command}</code>
        <CopyButton text={command} />
      </div>
    </div>
  );
}

export default InstallTabs;
