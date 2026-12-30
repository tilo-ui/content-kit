/**
 * docxSamples — /docx 与审阅报告标签演示样例（纯虚构通用协议文本，无真实客户/内部数据）
 */
import type { DocxCommentEntry, DocxRevisionEntry } from '@tilo-ui/content-kit/docx';

export const DOCX_REVIEW_HTML_WITH_REVISIONS = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<style>
  .demo-title { text-align: center; font-weight: 700; font-size: 18px; }
  .demo-header-cell { background-color: #f1f5f9; color: #0f172a; font-weight: 700; text-align: center; }
  .demo-right { text-align: right; }
</style>
</head>
<body>
  <div data-section-index="0" data-page-width="595.3" data-page-height="841.9" data-margin-top="56" data-margin-right="54" data-margin-bottom="56" data-margin-left="54">
    <p class="demo-title">软件技术服务协议（演示样稿）</p>
    <p data-anchor="sec-001" data-source-anchor-id="p:body:sec-001">
      第一条 服务范围与交付周期。乙方应在合同生效后
      <span class="comment-highlight" data-comment-id="1" title="法务审阅: 请核实工作日与自然日口径">
        <del class="docx-del">15 个自然日</del><ins class="docx-ins">20 个工作日</ins>
      </span>
      内完成首期系统部署与验收文档交付。
    </p>
    <p data-anchor="sec-002" data-source-anchor-id="p:body:sec-002">
      第二条 违约责任。任一方无正当理由逾期履行主要义务的，每逾期一日按合同总额的
      <del class="docx-del">0.1%</del><ins class="docx-ins">0.05%</ins>
      支付违约金，
      <span class="comment-highlight" data-comment-id="2" title="商务审阅: 建议明确违约金上限">
        <ins class="docx-ins">累计违约金不超过合同总额的 10%。</ins>
      </span>
    </p>
    <p data-anchor="sec-003" data-source-anchor-id="p:body:sec-003">
      第三条 保密义务。双方对合作期间获知的非公开技术资料负有保密义务，期限为合同终止后三年。
    </p>
    <p class="demo-right" style="margin-top:24px;">签署日期：2026 年 12 月</p>
  </div>
  <div data-section-index="1" data-page-width="841.9" data-page-height="595.3" data-margin-top="48" data-margin-right="48" data-margin-bottom="48" data-margin-left="48">
    <p class="demo-title">附表：交付物与里程碑明细（横向 A4 节）</p>
    <table border="1" style="width:100%; border-collapse:collapse; margin-top:12px;">
      <thead>
        <tr>
          <th class="demo-header-cell" colspan="2">交付物清单</th>
          <th class="demo-header-cell">里程碑</th>
          <th class="demo-header-cell">验收责任人</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td rowspan="2">一期交付</td>
          <td>部署方案与接口说明</td>
          <td>第 10 个工作日</td>
          <td>技术负责人</td>
        </tr>
        <tr>
          <td>联调报告与操作手册</td>
          <td>第 20 个工作日</td>
          <td>项目经理</td>
        </tr>
      </tbody>
    </table>
  </div>
</body>
</html>`;

export const DOCX_REVIEW_HTML_CLEAN = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<style>
  .demo-title { text-align: center; font-weight: 700; font-size: 18px; }
  .demo-header-cell { background-color: #f1f5f9; color: #0f172a; font-weight: 700; text-align: center; }
  .demo-right { text-align: right; }
</style>
</head>
<body>
  <div data-section-index="0" data-page-width="595.3" data-page-height="841.9" data-margin-top="56" data-margin-right="54" data-margin-bottom="56" data-margin-left="54">
    <p class="demo-title">软件技术服务协议（演示定稿）</p>
    <p data-anchor="sec-001" data-source-anchor-id="p:body:sec-001">
      第一条 服务范围与交付周期。乙方应在合同生效后
      <span class="comment-highlight" data-comment-id="1" title="法务审阅: 请核实工作日与自然日口径">20 个工作日</span>
      内完成首期系统部署与验收文档交付。
    </p>
    <p data-anchor="sec-002" data-source-anchor-id="p:body:sec-002">
      第二条 违约责任。任一方无正当理由逾期履行主要义务的，每逾期一日按合同总额的 0.05% 支付违约金，
      <span class="comment-highlight" data-comment-id="2" title="商务审阅: 建议明确违约金上限">累计违约金不超过合同总额的 10%。</span>
    </p>
    <p data-anchor="sec-003" data-source-anchor-id="p:body:sec-003">
      第三条 保密义务。双方对合作期间获知的非公开技术资料负有保密义务，期限为合同终止后三年。
    </p>
    <p class="demo-right" style="margin-top:24px;">签署日期：2026 年 12 月</p>
  </div>
  <div data-section-index="1" data-page-width="841.9" data-page-height="595.3" data-margin-top="48" data-margin-right="48" data-margin-bottom="48" data-margin-left="48">
    <p class="demo-title">附表：交付物与里程碑明细（横向 A4 节）</p>
    <table border="1" style="width:100%; border-collapse:collapse; margin-top:12px;">
      <thead>
        <tr>
          <th class="demo-header-cell" colspan="2">交付物清单</th>
          <th class="demo-header-cell">里程碑</th>
          <th class="demo-header-cell">验收责任人</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td rowspan="2">一期交付</td>
          <td>部署方案与接口说明</td>
          <td>第 10 个工作日</td>
          <td>技术负责人</td>
        </tr>
        <tr>
          <td>联调报告与操作手册</td>
          <td>第 20 个工作日</td>
          <td>项目经理</td>
        </tr>
      </tbody>
    </table>
  </div>
</body>
</html>`;

export const DOCX_REVIEW_REVISIONS: DocxRevisionEntry[] = [
  {
    id: 'rev-1',
    type: 'delete',
    family: 'content_delete',
    author: '法务审阅',
    date: '2026-12-29T09:30:00Z',
    text: '15 个自然日',
    anchorId: 'p:body:sec-001',
  },
  {
    id: 'rev-2',
    type: 'insert',
    family: 'content_insert',
    author: '法务审阅',
    date: '2026-12-29T09:31:00Z',
    text: '20 个工作日',
    anchorId: 'p:body:sec-001',
  },
  {
    id: 'rev-3',
    type: 'delete',
    family: 'content_delete',
    author: '商务审阅',
    date: '2026-12-29T11:10:00Z',
    text: '0.1%',
    anchorId: 'p:body:sec-002',
  },
  {
    id: 'rev-4',
    type: 'insert',
    family: 'content_insert',
    author: '商务审阅',
    date: '2026-12-29T11:12:00Z',
    text: '0.05%',
    anchorId: 'p:body:sec-002',
  },
  {
    id: 'rev-5',
    type: 'insert',
    family: 'content_insert',
    author: '法务审阅',
    date: '2026-12-29T14:05:00Z',
    text: '累计违约金不超过合同总额的 10%。',
    anchorId: 'p:body:sec-002',
  },
];

export const DOCX_REVIEW_COMMENTS: DocxCommentEntry[] = [
  {
    anchorId: 'cmt:1',
    id: 1,
    author: '法务审阅',
    date: '2026-12-29T09:35:00Z',
    text: '建议统一按工作日计期，避免节假日引起验收争议。',
  },
  {
    anchorId: 'cmt:1-reply',
    id: 11,
    author: '商务审阅',
    date: '2026-12-29T10:00:00Z',
    text: '已与项目组确认，接受按 20 个工作日执行。',
    parentAnchorId: 'cmt:1',
  },
  {
    anchorId: 'cmt:2',
    id: 2,
    author: '商务审阅',
    date: '2026-12-29T11:15:00Z',
    text: '违约金上限已封顶为合同总额 10%，请复核。',
    resolved: true,
  },
];

export const DOCX_COMPARE_HTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head><meta charset="UTF-8" /></head>
<body>
  <h2 style="text-align:center;">技术服务协议 · 修订对比结果（V1 → V2）</h2>
  <p data-anchor="cmp-001" data-source-anchor-id="p:body:cmp-001">
    第一条 费用支付。甲方应在验收通过后
    <del class="docx-del">10 个工作日</del><ins class="docx-ins">30 个自然日</ins>
    内支付剩余尾款。
  </p>
  <p data-anchor="cmp-002" data-source-anchor-id="p:body:cmp-002">
    第二条 数据安全。<ins class="docx-ins">乙方不得向第三方泄露或留存甲方业务样本数据。</ins>
  </p>
  <p data-anchor="cmp-003" data-source-anchor-id="p:body:cmp-003">
    第三条 补充说明。<del class="docx-del">本条为旧版过渡说明，现已废止。</del>
  </p>
</body>
</html>`;

export const DOCX_COMPARE_REVISIONS: DocxRevisionEntry[] = [
  {
    id: 'cmp-r1',
    type: 'delete',
    family: 'content_delete',
    author: '对方修订',
    date: '2026-12-30T10:00:00Z',
    text: '10 个工作日',
    anchorId: 'p:body:cmp-001',
  },
  {
    id: 'cmp-r2',
    type: 'insert',
    family: 'content_insert',
    author: '对方修订',
    date: '2026-12-30T10:00:00Z',
    text: '30 个自然日',
    anchorId: 'p:body:cmp-001',
  },
  {
    id: 'cmp-r3',
    type: 'insert',
    family: 'content_insert',
    author: '法务审阅',
    date: '2026-12-30T10:20:00Z',
    text: '乙方不得向第三方泄露或留存甲方业务样本数据。',
    anchorId: 'p:body:cmp-002',
  },
  {
    id: 'cmp-r4',
    type: 'delete',
    family: 'content_delete',
    author: '法务审阅',
    date: '2026-12-30T10:35:00Z',
    text: '本条为旧版过渡说明，现已废止。',
    anchorId: 'p:body:cmp-003',
  },
];

export const DOCX_COMPARE_NO_DIFF_HTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head><meta charset="UTF-8" /></head>
<body>
  <h2 style="text-align:center;">技术服务协议 · 修订对比结果</h2>
  <p data-anchor="cmp-eq-1" data-source-anchor-id="p:body:cmp-eq-1">
    两份演示样稿文本完全一致，未出现任何增删或格式差异。
  </p>
</body>
</html>`;

export const DOCX_REPORT_MARKDOWN = `### 协议审阅摘要

1. <risk-chip level="high">高风险</risk-chip> <change-chip type="replace">修改</change-chip> **交付周期变化**：由 15 个自然日调整为 20 个工作日，建议核实与上线窗口的衔接。 <anchor-jump needle="20 个工作日" anchor-id="p:body:sec-001">定位第一条</anchor-jump>
2. <risk-chip level="medium">中风险</risk-chip> <change-chip type="insert">新增</change-chip> **违约金封顶条款**：已新增合同总额 10% 上限，与日利率 0.05% 配套。 <anchor-jump needle="累计违约金" anchor-id="p:body:sec-002">定位第二条</anchor-jump>
3. <risk-chip level="low">低风险</risk-chip> <change-chip type="delete">删除</change-chip> **保密条款复核**：三年期限属常见商业约定，无显著异常。 <anchor-jump needle="保密义务" anchor-id="p:body:sec-003">定位第三条</anchor-jump>`;

export const CONVERT_COMPLEX_TABLE_SAMPLE = `<style>
  .center-title { text-align: center; font-weight: 700; }
  .head-cell { background-color: #f1f5f9; font-weight: 700; }
</style>
<p class="center-title">项目验收明细表</p>
<table>
  <thead>
    <tr><th class="head-cell" colspan="2">交付内容</th><th class="head-cell">状态</th></tr>
  </thead>
  <tbody>
    <tr><td rowspan="2">一期模块</td><td><table><tr><td>子项 A</td></tr><tr><td>子项 B</td></tr></table></td><td>已完成</td></tr>
    <tr><td>联调报告</td><td>待复核</td></tr>
  </tbody>
</table>`;

/* ── English Demo Samples (/docx/en) ──────────────────────────────────── */

export const DOCX_REVIEW_HTML_WITH_REVISIONS_EN = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<style>
  .demo-title { text-align: center; font-weight: 700; font-size: 18px; }
  .demo-header-cell { background-color: #f1f5f9; color: #0f172a; font-weight: 700; text-align: center; }
  .demo-right { text-align: right; }
</style>
</head>
<body>
  <div data-section-index="0" data-page-width="595.3" data-page-height="841.9" data-margin-top="56" data-margin-right="54" data-margin-bottom="56" data-margin-left="54">
    <p class="demo-title">Software Technical Services Agreement (Sample)</p>
    <p data-anchor="sec-001" data-source-anchor-id="p:body:sec-001">
      Section 1. Scope of Services &amp; Delivery Timeline. Provider shall complete Phase 1 system deployment and acceptance documentation within
      <span class="comment-highlight" data-comment-id="1" title="Legal Review: Please confirm business days vs. calendar days">
        <del class="docx-del">15 calendar days</del><ins class="docx-ins">20 business days</ins>
      </span>
      following the effective date of this Agreement.
    </p>
    <p data-anchor="sec-002" data-source-anchor-id="p:body:sec-002">
      Section 2. Liquidated Damages. If either party delays performance of a material obligation without just cause, it shall pay liquidated damages equal to
      <del class="docx-del">0.1%</del><ins class="docx-ins">0.05%</ins>
      of the total contract value per day of delay,
      <span class="comment-highlight" data-comment-id="2" title="Commercial Review: Recommend capping liquidated damages">
        <ins class="docx-ins">and total liquidated damages shall not exceed 10% of the total contract value.</ins>
      </span>
    </p>
    <p data-anchor="sec-003" data-source-anchor-id="p:body:sec-003">
      Section 3. Confidentiality. Both parties shall keep confidential any non-public technical information disclosed during the cooperation for three (3) years following termination.
    </p>
    <p class="demo-right" style="margin-top:24px;">Execution Date: December 2026</p>
  </div>
  <div data-section-index="1" data-page-width="841.9" data-page-height="595.3" data-margin-top="48" data-margin-right="48" data-margin-bottom="48" data-margin-left="48">
    <p class="demo-title">Appendix: Deliverables &amp; Milestones (Landscape A4 Section)</p>
    <table border="1" style="width:100%; border-collapse:collapse; margin-top:12px;">
      <thead>
        <tr>
          <th class="demo-header-cell" colspan="2">Deliverables</th>
          <th class="demo-header-cell">Milestone</th>
          <th class="demo-header-cell">Owner</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td rowspan="2">Phase 1</td>
          <td>Deployment Plan &amp; API Spec</td>
          <td>Business Day 10</td>
          <td>Tech Lead</td>
        </tr>
        <tr>
          <td>Integration Report &amp; User Manual</td>
          <td>Business Day 20</td>
          <td>Project Manager</td>
        </tr>
      </tbody>
    </table>
  </div>
</body>
</html>`;

export const DOCX_REVIEW_HTML_CLEAN_EN = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<style>
  .demo-title { text-align: center; font-weight: 700; font-size: 18px; }
  .demo-header-cell { background-color: #f1f5f9; color: #0f172a; font-weight: 700; text-align: center; }
  .demo-right { text-align: right; }
</style>
</head>
<body>
  <div data-section-index="0" data-page-width="595.3" data-page-height="841.9" data-margin-top="56" data-margin-right="54" data-margin-bottom="56" data-margin-left="54">
    <p class="demo-title">Software Technical Services Agreement (Final)</p>
    <p data-anchor="sec-001" data-source-anchor-id="p:body:sec-001">
      Section 1. Scope of Services &amp; Delivery Timeline. Provider shall complete Phase 1 system deployment and acceptance documentation within
      <span class="comment-highlight" data-comment-id="1" title="Legal Review: Please confirm business days vs. calendar days">20 business days</span>
      following the effective date of this Agreement.
    </p>
    <p data-anchor="sec-002" data-source-anchor-id="p:body:sec-002">
      Section 2. Liquidated Damages. If either party delays performance of a material obligation without just cause, it shall pay liquidated damages equal to 0.05% of the total contract value per day of delay,
      <span class="comment-highlight" data-comment-id="2" title="Commercial Review: Recommend capping liquidated damages">and total liquidated damages shall not exceed 10% of the total contract value.</span>
    </p>
    <p data-anchor="sec-003" data-source-anchor-id="p:body:sec-003">
      Section 3. Confidentiality. Both parties shall keep confidential any non-public technical information disclosed during the cooperation for three (3) years following termination.
    </p>
    <p class="demo-right" style="margin-top:24px;">Execution Date: December 2026</p>
  </div>
  <div data-section-index="1" data-page-width="841.9" data-page-height="595.3" data-margin-top="48" data-margin-right="48" data-margin-bottom="48" data-margin-left="48">
    <p class="demo-title">Appendix: Deliverables &amp; Milestones (Landscape A4 Section)</p>
    <table border="1" style="width:100%; border-collapse:collapse; margin-top:12px;">
      <thead>
        <tr>
          <th class="demo-header-cell" colspan="2">Deliverables</th>
          <th class="demo-header-cell">Milestone</th>
          <th class="demo-header-cell">Owner</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td rowspan="2">Phase 1</td>
          <td>Deployment Plan &amp; API Spec</td>
          <td>Business Day 10</td>
          <td>Tech Lead</td>
        </tr>
        <tr>
          <td>Integration Report &amp; User Manual</td>
          <td>Business Day 20</td>
          <td>Project Manager</td>
        </tr>
      </tbody>
    </table>
  </div>
</body>
</html>`;

export const DOCX_REVIEW_REVISIONS_EN: DocxRevisionEntry[] = [
  {
    id: 'rev-1',
    type: 'delete',
    family: 'content_delete',
    author: 'Legal Review',
    date: '2026-12-29T09:30:00Z',
    text: '15 calendar days',
    anchorId: 'p:body:sec-001',
  },
  {
    id: 'rev-2',
    type: 'insert',
    family: 'content_insert',
    author: 'Legal Review',
    date: '2026-12-29T09:31:00Z',
    text: '20 business days',
    anchorId: 'p:body:sec-001',
  },
  {
    id: 'rev-3',
    type: 'delete',
    family: 'content_delete',
    author: 'Commercial Review',
    date: '2026-12-29T11:10:00Z',
    text: '0.1%',
    anchorId: 'p:body:sec-002',
  },
  {
    id: 'rev-4',
    type: 'insert',
    family: 'content_insert',
    author: 'Commercial Review',
    date: '2026-12-29T11:12:00Z',
    text: '0.05%',
    anchorId: 'p:body:sec-002',
  },
  {
    id: 'rev-5',
    type: 'insert',
    family: 'content_insert',
    author: 'Legal Review',
    date: '2026-12-29T14:05:00Z',
    text: 'and total liquidated damages shall not exceed 10% of the total contract value.',
    anchorId: 'p:body:sec-002',
  },
];

export const DOCX_REVIEW_COMMENTS_EN: DocxCommentEntry[] = [
  {
    anchorId: 'cmt:1',
    id: 1,
    author: 'Legal Review',
    date: '2026-12-29T09:35:00Z',
    text: 'Recommend using business days consistently to avoid acceptance disputes over public holidays.',
  },
  {
    anchorId: 'cmt:1-reply',
    id: 11,
    author: 'Commercial Review',
    date: '2026-12-29T10:00:00Z',
    text: 'Confirmed with the delivery team; 20 business days is accepted.',
    parentAnchorId: 'cmt:1',
  },
  {
    anchorId: 'cmt:2',
    id: 2,
    author: 'Commercial Review',
    date: '2026-12-29T11:15:00Z',
    text: 'Liquidated damages are now capped at 10% of total contract value; please review.',
    resolved: true,
  },
];

export const DOCX_COMPARE_HTML_EN = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /></head>
<body>
  <h2 style="text-align:center;">Technical Services Agreement · Redline Comparison (V1 → V2)</h2>
  <p data-anchor="cmp-001" data-source-anchor-id="p:body:cmp-001">
    Section 1. Payment Terms. Client shall pay the remaining balance within
    <del class="docx-del">10 business days</del><ins class="docx-ins">30 calendar days</ins>
    after acceptance sign-off.
  </p>
  <p data-anchor="cmp-002" data-source-anchor-id="p:body:cmp-002">
    Section 2. Data Security. <ins class="docx-ins">Provider shall not disclose or retain Client's business sample data to any third party.</ins>
  </p>
  <p data-anchor="cmp-003" data-source-anchor-id="p:body:cmp-003">
    Section 3. Supplemental Note. <del class="docx-del">This transitional provision from the prior draft is now superseded.</del>
  </p>
</body>
</html>`;

export const DOCX_COMPARE_REVISIONS_EN: DocxRevisionEntry[] = [
  {
    id: 'cmp-r1',
    type: 'delete',
    family: 'content_delete',
    author: 'Counterparty',
    date: '2026-12-30T10:00:00Z',
    text: '10 business days',
    anchorId: 'p:body:cmp-001',
  },
  {
    id: 'cmp-r2',
    type: 'insert',
    family: 'content_insert',
    author: 'Counterparty',
    date: '2026-12-30T10:00:00Z',
    text: '30 calendar days',
    anchorId: 'p:body:cmp-001',
  },
  {
    id: 'cmp-r3',
    type: 'insert',
    family: 'content_insert',
    author: 'Legal Review',
    date: '2026-12-30T10:20:00Z',
    text: "Provider shall not disclose or retain Client's business sample data to any third party.",
    anchorId: 'p:body:cmp-002',
  },
  {
    id: 'cmp-r4',
    type: 'delete',
    family: 'content_delete',
    author: 'Legal Review',
    date: '2026-12-30T10:35:00Z',
    text: 'This transitional provision from the prior draft is now superseded.',
    anchorId: 'p:body:cmp-003',
  },
];

export const DOCX_COMPARE_NO_DIFF_HTML_EN = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /></head>
<body>
  <h2 style="text-align:center;">Technical Services Agreement · Redline Comparison</h2>
  <p data-anchor="cmp-eq-1" data-source-anchor-id="p:body:cmp-eq-1">
    Both sample drafts are identical; no insertions, deletions, or formatting differences were detected.
  </p>
</body>
</html>`;

export const DOCX_REPORT_MARKDOWN_EN = `### Agreement Review Summary

1. <risk-chip level="high">High Risk</risk-chip> <change-chip type="replace">Modified</change-chip> **Delivery Timeline**: Changed from 15 calendar days to 20 business days; confirm alignment with the target launch window. <anchor-jump needle="20 business days" anchor-id="p:body:sec-001">Locate Section 1</anchor-jump>
2. <risk-chip level="medium">Medium Risk</risk-chip> <change-chip type="insert">Inserted</change-chip> **Damages Cap**: Added a 10% total contract value cap paired with the 0.05% daily rate. <anchor-jump needle="total liquidated damages" anchor-id="p:body:sec-002">Locate Section 2</anchor-jump>
3. <risk-chip level="low">Low Risk</risk-chip> <change-chip type="delete">Deleted</change-chip> **Confidentiality Review**: The three-year post-termination term aligns with standard commercial practice. <anchor-jump needle="Confidentiality" anchor-id="p:body:sec-003">Locate Section 3</anchor-jump>`;
