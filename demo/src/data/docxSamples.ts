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

/* ── /convert Word HTML → Markdown 演示样例（中英双语） ───────────────── */

export const DOCX_CONVERT_HTML_ZH = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<style>
  .docx-title { text-align: center; font-weight: 700; font-size: 18px; margin: 0 0 12px; }
  .docx-subtitle { text-align: center; color: #475569; font-size: 13px; margin: 0 0 14px; }
  .docx-right { text-align: right; color: #334155; margin-top: 16px; }
  .docx-th { background-color: #f1f5f9; color: #0f172a; font-weight: 700; text-align: center; }
</style>
</head>
<body>
  <p class="docx-title">项目验收确认单（演示样稿）</p>
  <p class="docx-subtitle">编号：DEMO-2026-019 · 供 Word HTML 转换对照</p>
  <p>根据双方签署的技术服务协议，已完成第一阶段部署与联调测试。常规概要如下：</p>

  <table border="1" style="width:100%; border-collapse:collapse; margin:10px 0;">
    <thead>
      <tr>
        <th class="docx-th">核查项</th>
        <th class="docx-th">约定标准</th>
        <th class="docx-th">核查结果</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>核心接口可用性</td>
        <td>连续 72 小时无异常中断</td>
        <td>已通过</td>
      </tr>
      <tr>
        <td>安全审计检查</td>
        <td>无高危漏洞</td>
        <td>已通过</td>
      </tr>
    </tbody>
  </table>

  <p>复杂合并表头、跨行单元格与嵌套子表示例：</p>

  <table border="1" style="width:100%; border-collapse:collapse; margin:10px 0;">
    <thead>
      <tr>
        <th class="docx-th" colspan="2">阶段与交付内容</th>
        <th class="docx-th">责任方</th>
        <th class="docx-th">状态</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td rowspan="2">一期交付</td>
        <td>
          <table>
            <tr><td>子项 A：部署脚本与环境说明</td></tr>
            <tr><td>子项 B：接口契约与回滚方案</td></tr>
          </table>
        </td>
        <td>技术团队</td>
        <td>已完成</td>
      </tr>
      <tr>
        <td>验收测试报告与操作手册</td>
        <td>项目经理</td>
        <td>待复核</td>
      </tr>
    </tbody>
  </table>

  <p class="docx-right">签署日期：2026 年 12 月 30 日</p>
</body>
</html>`;

export const DOCX_CONVERT_HTML_EN = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<style>
  .docx-title { text-align: center; font-weight: 700; font-size: 18px; margin: 0 0 12px; }
  .docx-subtitle { text-align: center; color: #475569; font-size: 13px; margin: 0 0 14px; }
  .docx-right { text-align: right; color: #334155; margin-top: 16px; }
  .docx-th { background-color: #f1f5f9; color: #0f172a; font-weight: 700; text-align: center; }
</style>
</head>
<body>
  <p class="docx-title">Project Acceptance Checklist (Sample)</p>
  <p class="docx-subtitle">Ref: DEMO-2026-019 · Word HTML conversion sample</p>
  <p>Under the executed Technical Services Agreement, Phase 1 deployment and integration testing are complete. Summary of standard checks:</p>

  <table border="1" style="width:100%; border-collapse:collapse; margin:10px 0;">
    <thead>
      <tr>
        <th class="docx-th">Check Item</th>
        <th class="docx-th">Target Standard</th>
        <th class="docx-th">Result</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Core API Availability</td>
        <td>72 continuous hours without outage</td>
        <td>Passed</td>
      </tr>
      <tr>
        <td>Security Audit</td>
        <td>No critical vulnerabilities</td>
        <td>Passed</td>
      </tr>
    </tbody>
  </table>

  <p>Merged headers, rowspan cells, and nested sub-table example:</p>

  <table border="1" style="width:100%; border-collapse:collapse; margin:10px 0;">
    <thead>
      <tr>
        <th class="docx-th" colspan="2">Phase &amp; Deliverables</th>
        <th class="docx-th">Owner</th>
        <th class="docx-th">Status</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td rowspan="2">Phase 1</td>
        <td>
          <table>
            <tr><td>Sub-item A: Deployment scripts &amp; runbook</td></tr>
            <tr><td>Sub-item B: API spec &amp; rollback plan</td></tr>
          </table>
        </td>
        <td>Engineering</td>
        <td>Done</td>
      </tr>
      <tr>
        <td>Acceptance report &amp; user manual</td>
        <td>Project Manager</td>
        <td>Pending</td>
      </tr>
    </tbody>
  </table>

  <p class="docx-right">Signed on: December 30, 2026</p>
</body>
</html>`;

/* ── /docx 多样例扩展：横竖混排长表 / 仅修订无批注 / 无修订定稿 / 仅格式修订 ── */

function buildLongMilestoneRows(locale: 'zh' | 'en', count = 24): string {
  const isEn = locale === 'en';
  return Array.from({ length: count }, (_, idx) => {
    const n = idx + 1;
    const phase = isEn ? `Stage ${Math.ceil(n / 6)}` : `第 ${Math.ceil(n / 6)} 阶段`;
    const task = isEn
      ? `Checklist item #${String(n).padStart(2, '0')} — verify module contract and export format`
      : `核查项 #${String(n).padStart(2, '0')} — 校验模块接口契约与导出样式一致性`;
    const owner = isEn
      ? n % 2 === 0
        ? 'Tech Lead'
        : 'QA Reviewer'
      : n % 2 === 0
        ? '技术负责人'
        : '质量复核';
    const day = isEn ? `Day ${n * 2}` : `第 ${n * 2} 个工作日`;
    return `<tr><td>${n}</td><td>${phase}</td><td>${task}</td><td>${owner}</td><td>${day}</td></tr>`;
  }).join('\n        ');
}

export const DOCX_MULTIPAGE_HTML_ZH = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<style>
  .demo-title { text-align: center; font-weight: 700; font-size: 18px; margin-bottom: 10px; }
  .demo-kicker { text-align: center; color: #64748b; font-size: 12px; margin-bottom: 18px; }
  .demo-header-cell { background-color: #f1f5f9; color: #0f172a; font-weight: 700; text-align: center; }
  .demo-right { text-align: right; }
  table.long-table { width: 100%; border-collapse: collapse; font-size: 12px; }
  table.long-table th, table.long-table td { border: 1px solid #cbd5e1; padding: 6px 8px; line-height: 1.45; }
</style>
</head>
<body>
  <div data-section-index="0" data-page-width="595.3" data-page-height="841.9" data-margin-top="56" data-margin-right="54" data-margin-bottom="56" data-margin-left="54">
    <p class="demo-title">年度系统交付与验收规范（横竖混排样例）</p>
    <p class="demo-kicker">第一节 · A4 竖排说明页</p>
    <p data-anchor="mp-001" data-source-anchor-id="p:body:mp-001">
      第一条 适用范围。本规范适用于本年度全部模块上线验收，覆盖需求核查、接口联调、性能抽测与文档归档等环节。
    </p>
    <p data-anchor="mp-002" data-source-anchor-id="p:body:mp-002">
      第二条 排期说明。完整验收明细表位于下一节横排附表中，共
      <del class="docx-del">20 项</del><ins class="docx-ins">24 项</ins>
      核查条目；切换至「分页视图」可查看跨页拆分与表头自动重复效果。
    </p>
    <p data-anchor="mp-003" data-source-anchor-id="p:body:mp-003">
      第三条 归档要求。所有签字确认单须在验收通过后五个工作日内上传至项目文档库，并保留修订记录。
    </p>
  </div>
  <div data-section-index="1" data-page-width="841.9" data-page-height="595.3" data-margin-top="48" data-margin-right="48" data-margin-bottom="48" data-margin-left="48">
    <p class="demo-title">附表：全量验收核查明细表（A4 横排节 · 跨页重复表头）</p>
    <table class="long-table">
      <thead>
        <tr>
          <th class="demo-header-cell">序号</th>
          <th class="demo-header-cell">所属阶段</th>
          <th class="demo-header-cell">核查内容</th>
          <th class="demo-header-cell">责任人</th>
          <th class="demo-header-cell">计划节点</th>
        </tr>
      </thead>
      <tbody>
        ${buildLongMilestoneRows('zh', 24)}
      </tbody>
    </table>
  </div>
  <div data-section-index="2" data-page-width="595.3" data-page-height="841.9" data-margin-top="56" data-margin-right="54" data-margin-bottom="56" data-margin-left="54">
    <p class="demo-title">签署与确认页（恢复 A4 竖排）</p>
    <p data-anchor="mp-end" data-source-anchor-id="p:body:mp-end">
      本规范自双方签署之日起生效，前附横排明细表与正文具有同等效力。
    </p>
    <p class="demo-right" style="margin-top:40px;">甲方代表（签章）：________________</p>
    <p class="demo-right" style="margin-top:16px;">乙方代表（签章）：________________</p>
    <p class="demo-right" style="margin-top:16px;">日期：2026 年 12 月 30 日</p>
  </div>
</body>
</html>`;

export const DOCX_MULTIPAGE_HTML_EN = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<style>
  .demo-title { text-align: center; font-weight: 700; font-size: 18px; margin-bottom: 10px; }
  .demo-kicker { text-align: center; color: #64748b; font-size: 12px; margin-bottom: 18px; }
  .demo-header-cell { background-color: #f1f5f9; color: #0f172a; font-weight: 700; text-align: center; }
  .demo-right { text-align: right; }
  table.long-table { width: 100%; border-collapse: collapse; font-size: 12px; }
  table.long-table th, table.long-table td { border: 1px solid #cbd5e1; padding: 6px 8px; line-height: 1.45; }
</style>
</head>
<body>
  <div data-section-index="0" data-page-width="595.3" data-page-height="841.9" data-margin-top="56" data-margin-right="54" data-margin-bottom="56" data-margin-left="54">
    <p class="demo-title">Annual Delivery &amp; Acceptance Specification (Mixed Sections)</p>
    <p class="demo-kicker">Section 1 · A4 Portrait Overview</p>
    <p data-anchor="mp-001" data-source-anchor-id="p:body:mp-001">
      Section 1. Scope. This specification governs module acceptance across requirements review, integration verification, performance spot checks, and document archiving.
    </p>
    <p data-anchor="mp-002" data-source-anchor-id="p:body:mp-002">
      Section 2. Schedule. The full checklist appears in the landscape appendix below with
      <del class="docx-del">20 items</del><ins class="docx-ins">24 items</ins>;
      switch to Paginated view to inspect cross-page splitting with repeated table headers.
    </p>
    <p data-anchor="mp-003" data-source-anchor-id="p:body:mp-003">
      Section 3. Archiving. Signed acceptance sheets must be uploaded within five business days along with revision history.
    </p>
  </div>
  <div data-section-index="1" data-page-width="841.9" data-page-height="595.3" data-margin-top="48" data-margin-right="48" data-margin-bottom="48" data-margin-left="48">
    <p class="demo-title">Appendix: Full Acceptance Checklist (A4 Landscape · Repeated Header)</p>
    <table class="long-table">
      <thead>
        <tr>
          <th class="demo-header-cell">#</th>
          <th class="demo-header-cell">Stage</th>
          <th class="demo-header-cell">Verification Item</th>
          <th class="demo-header-cell">Owner</th>
          <th class="demo-header-cell">Target</th>
        </tr>
      </thead>
      <tbody>
        ${buildLongMilestoneRows('en', 24)}
      </tbody>
    </table>
  </div>
  <div data-section-index="2" data-page-width="595.3" data-page-height="841.9" data-margin-top="56" data-margin-right="54" data-margin-bottom="56" data-margin-left="54">
    <p class="demo-title">Signature Page (Portrait A4)</p>
    <p data-anchor="mp-end" data-source-anchor-id="p:body:mp-end">
      This specification takes effect upon execution by both parties. The landscape appendix forms an integral part of this document.
    </p>
    <p class="demo-right" style="margin-top:40px;">Client Representative: ________________</p>
    <p class="demo-right" style="margin-top:16px;">Provider Representative: ________________</p>
    <p class="demo-right" style="margin-top:16px;">Date: December 30, 2026</p>
  </div>
</body>
</html>`;

export const DOCX_MULTIPAGE_REVISIONS_ZH: DocxRevisionEntry[] = [
  {
    id: 'mp-r1',
    type: 'delete',
    family: 'content_delete',
    author: '项目管理',
    date: '2026-12-30T08:00:00Z',
    text: '20 项',
    anchorId: 'p:body:mp-002',
  },
  {
    id: 'mp-r2',
    type: 'insert',
    family: 'content_insert',
    author: '项目管理',
    date: '2026-12-30T08:02:00Z',
    text: '24 项',
    anchorId: 'p:body:mp-002',
  },
];

export const DOCX_MULTIPAGE_REVISIONS_EN: DocxRevisionEntry[] = [
  {
    id: 'mp-r1',
    type: 'delete',
    family: 'content_delete',
    author: 'Project Office',
    date: '2026-12-30T08:00:00Z',
    text: '20 items',
    anchorId: 'p:body:mp-002',
  },
  {
    id: 'mp-r2',
    type: 'insert',
    family: 'content_insert',
    author: 'Project Office',
    date: '2026-12-30T08:02:00Z',
    text: '24 items',
    anchorId: 'p:body:mp-002',
  },
];

export const DOCX_REVISIONS_ONLY_HTML_ZH = `<!DOCTYPE html>
<html lang="zh-CN">
<head><meta charset="UTF-8" /></head>
<body>
  <h2 style="text-align:center;">保密承诺函（仅修订无批注样例）</h2>
  <p data-anchor="ro-001" data-source-anchor-id="p:body:ro-001">
    第一条 保密范围。包括双方交换的源码、接口说明及
    <del class="docx-del">会议纪要</del><ins class="docx-ins">书面与电子会议纪要</ins>。
  </p>
  <p data-anchor="ro-002" data-source-anchor-id="p:body:ro-002">
    第二条 保密期限。自本函签署之日起 <ins class="docx-ins">五年内</ins> 持续有效。
  </p>
  <p data-anchor="ro-003" data-source-anchor-id="p:body:ro-003">
    第三条 通知方式。重要变更应提前十个工作日以书面形式通知对方。
  </p>
</body>
</html>`;

export const DOCX_REVISIONS_ONLY_HTML_EN = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /></head>
<body>
  <h2 style="text-align:center;">Confidentiality Undertaking (Revisions Only)</h2>
  <p data-anchor="ro-001" data-source-anchor-id="p:body:ro-001">
    Section 1. Scope. Covers exchanged source code, API documentation, and
    <del class="docx-del">meeting notes</del><ins class="docx-ins">written and electronic meeting notes</ins>.
  </p>
  <p data-anchor="ro-002" data-source-anchor-id="p:body:ro-002">
    Section 2. Term. Remains effective for <ins class="docx-ins">five (5) years</ins> from execution.
  </p>
  <p data-anchor="ro-003" data-source-anchor-id="p:body:ro-003">
    Section 3. Notices. Material updates require ten business days prior written notice.
  </p>
</body>
</html>`;

export const DOCX_REVISIONS_ONLY_ITEMS_ZH: DocxRevisionEntry[] = [
  {
    id: 'ro-r1',
    type: 'delete',
    family: 'content_delete',
    author: '法务审核',
    date: '2026-12-29T10:00:00Z',
    text: '会议纪要',
    anchorId: 'p:body:ro-001',
  },
  {
    id: 'ro-r2',
    type: 'insert',
    family: 'content_insert',
    author: '法务审核',
    date: '2026-12-29T10:01:00Z',
    text: '书面与电子会议纪要',
    anchorId: 'p:body:ro-001',
  },
  {
    id: 'ro-r3',
    type: 'insert',
    family: 'content_insert',
    author: '安全团队',
    date: '2026-12-29T15:20:00Z',
    text: '五年内',
    anchorId: 'p:body:ro-002',
  },
];

export const DOCX_REVISIONS_ONLY_ITEMS_EN: DocxRevisionEntry[] = [
  {
    id: 'ro-r1',
    type: 'delete',
    family: 'content_delete',
    author: 'Legal Counsel',
    date: '2026-12-29T10:00:00Z',
    text: 'meeting notes',
    anchorId: 'p:body:ro-001',
  },
  {
    id: 'ro-r2',
    type: 'insert',
    family: 'content_insert',
    author: 'Legal Counsel',
    date: '2026-12-29T10:01:00Z',
    text: 'written and electronic meeting notes',
    anchorId: 'p:body:ro-001',
  },
  {
    id: 'ro-r3',
    type: 'insert',
    family: 'content_insert',
    author: 'Security Team',
    date: '2026-12-29T15:20:00Z',
    text: 'five (5) years',
    anchorId: 'p:body:ro-002',
  },
];

export const DOCX_CLEAN_FINAL_HTML_ZH = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<style>
  .demo-title { text-align: center; font-weight: 700; font-size: 18px; }
  .demo-right { text-align: right; color: #334155; }
</style>
</head>
<body>
  <p class="demo-title">软件技术服务协议（清洁定稿）</p>
  <p>本样例不包含任何修订痕迹或批注，演示工具栏自动收起后的纯阅读状态。</p>
  <p>第一条 服务交付。乙方应按双方确认的里程碑计划完成部署、测试及培训支持，并提交完整的运维手册。</p>
  <p>第二条 质量保证。验收通过后提供十二个月的免费缺陷修复服务，重大故障在四个工作小时内响应。</p>
  <p class="demo-right" style="margin-top:28px;">定稿日期：2026 年 12 月 30 日</p>
</body>
</html>`;

export const DOCX_CLEAN_FINAL_HTML_EN = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<style>
  .demo-title { text-align: center; font-weight: 700; font-size: 18px; }
  .demo-right { text-align: right; color: #334155; }
</style>
</head>
<body>
  <p class="demo-title">Software Technical Services Agreement (Clean Final)</p>
  <p>This sample contains no tracked changes or comments, demonstrating the clean reading layout with the review panel automatically hidden.</p>
  <p>Section 1. Delivery. Provider shall complete deployment, testing, and training milestones and deliver an up-to-date operations manual.</p>
  <p>Section 2. Warranty. Provider includes twelve (12) months of defect remediation following acceptance, with a four-business-hour response for critical incidents.</p>
  <p class="demo-right" style="margin-top:28px;">Finalized: December 30, 2026</p>
</body>
</html>`;

export const DOCX_COMPARE_FORMAT_ONLY_HTML_ZH = `<!DOCTYPE html>
<html lang="zh-CN">
<head><meta charset="UTF-8" /></head>
<body>
  <h2 style="text-align:center;">技术服务协议 · 仅格式与结构修订样例</h2>
  <p data-anchor="fmt-001" data-source-anchor-id="p:body:fmt-001">
    两份文稿的正文文字保持一致，但存在段落字体/行距格式调整以及表格列宽结构变动，因此不能误报为「无差异」。
  </p>
  <p data-anchor="fmt-002" data-source-anchor-id="p:body:fmt-002">
    第二条 交付说明。正文内容未改，仅标题字重与表格边框属性发生修订。
  </p>
</body>
</html>`;

export const DOCX_COMPARE_FORMAT_ONLY_HTML_EN = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /></head>
<body>
  <h2 style="text-align:center;">Technical Services Agreement · Format &amp; Structure Revisions Only</h2>
  <p data-anchor="fmt-001" data-source-anchor-id="p:body:fmt-001">
    The body text matches in both versions, but paragraph formatting and table column layout changed — so this must not be falsely reported as "No Diff".
  </p>
  <p data-anchor="fmt-002" data-source-anchor-id="p:body:fmt-002">
    Section 2. Delivery Note. Wording is unchanged; only heading weight and table border attributes were updated.
  </p>
</body>
</html>`;

export const DOCX_COMPARE_FORMAT_ONLY_REVISIONS_ZH: DocxRevisionEntry[] = [
  {
    id: 'fmt-r1',
    type: 'format',
    family: 'formatting',
    author: '版式审校',
    date: '2026-12-30T11:00:00Z',
    text: '调整段落行距为 1.5 倍并统一标题字重',
    anchorId: 'p:body:fmt-001',
  },
  {
    id: 'fmt-r2',
    type: 'structure',
    family: 'table_structure',
    author: '版式审校',
    date: '2026-12-30T11:05:00Z',
    text: '调整附表边框与列宽比例',
    anchorId: 'p:body:fmt-002',
  },
];

export const DOCX_COMPARE_FORMAT_ONLY_REVISIONS_EN: DocxRevisionEntry[] = [
  {
    id: 'fmt-r1',
    type: 'format',
    family: 'formatting',
    author: 'Formatting Reviewer',
    date: '2026-12-30T11:00:00Z',
    text: 'Updated paragraph line spacing to 1.5x and normalized heading weight',
    anchorId: 'p:body:fmt-001',
  },
  {
    id: 'fmt-r2',
    type: 'structure',
    family: 'table_structure',
    author: 'Formatting Reviewer',
    date: '2026-12-30T11:05:00Z',
    text: 'Adjusted appendix table border style and column width ratios',
    anchorId: 'p:body:fmt-002',
  },
];
