/**
 * ScenarioSection — 按场景接入（中英双语）
 */
import { useState } from 'react';
import { MarkdownContent } from '@tilo-ui/content-kit/markdown';
import { useLocale } from '../i18n';
import { SplitPanes } from './SplitPanes';
import { Tabs } from './Tabs';
import { CodeSample } from './CodeSample';
import { getScenarios, type ScenarioId } from '../data/scenarios';

export function ScenarioSection() {
  const locale = useLocale();
  const isEn = locale === 'en';
  const scenarios = getScenarios(locale);
  const [active, setActive] = useState<ScenarioId>(scenarios[0].id);
  const scenario = scenarios.find((s) => s.id === active) ?? scenarios[0];

  return (
    <div className="demo-card">
      <div className="demo-toolbar">
        <Tabs
          items={scenarios.map((s) => ({ id: s.id, label: s.label }))}
          value={active}
          onChange={setActive}
          label={isEn ? 'Use cases' : '业务场景'}
        />
      </div>

      <SplitPanes
        label={isEn ? 'Scenario overview and sample' : '场景说明与样例'}
        panes={[
          {
            id: 'plan',
            label: isEn ? 'How to integrate' : '怎么接',
            className: 'scenario-pane',
            content: (
              <>
                <p className="scenario-brief">{scenario.brief}</p>
                <div className="chips">
                  {scenario.entries.map((entry) => (
                    <span key={entry} className="chip ok">
                      <b>{entry}</b>
                    </span>
                  ))}
                </div>
                <span className="pane-label">{isEn ? 'Integration steps' : '接入步骤'}</span>
                <ol className="scenario-steps">
                  {scenario.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
                <CodeSample label={isEn ? 'Minimal setup' : '最小接入'} code={scenario.snippet} />
              </>
            ),
          },
          {
            id: 'sample',
            label: isEn ? 'Sample output' : '样例文档',
            className: 'scenario-pane',
            content: (
              <>
                <span className="pane-label">
                  {isEn
                    ? `${scenario.label} sample — rendered by MarkdownContent`
                    : `${scenario.label}样例 —— MarkdownContent 渲染`}
                </span>
                <div className="scenario-doc">
                  <MarkdownContent content={scenario.sample} />
                </div>
              </>
            ),
          },
        ]}
      />

      <p className="demo-note">
        {isEn
          ? 'All four scenarios share the same components and pure utilities; only prompts, fields, and domain preprocessing differ. /legal is the only domain-specific entry (Chinese legal documents).'
          : '四个场景共用同一套组件与纯函数；差异只在业务自己的提示词、字段与预处理。/legal 是唯一带行业约束的入口（只对中文公文书写习惯成立），其余入口与行业无关。'}
      </p>
    </div>
  );
}

export default ScenarioSection;
