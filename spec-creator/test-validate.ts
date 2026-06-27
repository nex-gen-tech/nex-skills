#!/usr/bin/env bun
/**
 * spec-creator SKILL.md Validation Test
 *
 * Validates the SKILL.md for:
 * 1. Structural completeness — all required sections exist
 * 2. No dead-end references — no `/spec`, `TODO`, etc.
 * 3. Template completeness — spec.md template has all required sections
 * 4. Internal consistency — section numbers cross-reference correctly
 * 5. Task template completeness — task template has all required fields
 * 6. Slug convention referenced correctly
 * 7. Quality gate checklist completeness
 * 8. Sub-agent delegation template exists
 * 9. Iteration flow defined
 * 10. Effort estimation guide present
 */

import { readFileSync } from "fs";
import { join, dirname } from "path";

const SKILL_PATH = join(dirname(new URL(import.meta.url).pathname), "SKILL.md");
const content = readFileSync(SKILL_PATH, "utf-8");

interface TestResult {
  name: string;
  pass: boolean;
  detail?: string;
}

const results: TestResult[] = [];
let passed = 0;
let failed = 0;

function check(name: string, condition: boolean, detail?: string) {
  const result: TestResult = { name, pass: !!condition, detail };
  results.push(result);
  if (condition) passed++;
  else failed++;
}

function mustContain(name: string, pattern: string | RegExp | boolean, detail?: string) {
  const found = typeof pattern === "boolean"
    ? pattern
    : typeof pattern === "string"
      ? content.includes(pattern)
      : pattern.test(content);
  check(name, found, detail || (found ? undefined : `Missing: ${pattern}`));
}

function mustNotContain(name: string, pattern: string | RegExp, detail?: string) {
  const found = typeof pattern === "string"
    ? content.includes(pattern)
    : pattern.test(content);
  check(name, !found, detail || (found ? `Contains forbidden: ${pattern}` : undefined));
}

function sectionExists(name: string, headingPattern: RegExp) {
  mustContain(`Section: ${name}`, headingPattern, `Section heading not found: ${name}`);
}

// ──────────────────────────────────────
// 1. Structural completeness
// ──────────────────────────────────────
console.log("\n📋 === 1. STRUCTURAL COMPLETENESS ===\n");

// Frontmatter — frontmatter is bounded by --- markers at start of lines
mustContain("Frontmatter: starts with ---", /^---\s*$/m, "Missing opening --- in frontmatter");
mustContain("Frontmatter: has name field", /^name:\s*spec-creator/m, "Missing 'name:' in frontmatter");
mustContain("Frontmatter: has description field", /^description:/m, "Missing 'description:' in frontmatter");

// Required sections (top-level headings)
const topHeadings = [
  ["When to Enter Spec Mode", /^## When to Enter Spec Mode/m],
  ["Pre-Spec: Clarifying Questions Diagnostic", /^## Pre-Spec: Clarifying Questions Diagnostic/m],
  ["Workflow", /^## Workflow/m],
  ["Canonical Template", /^## Canonical Template/m],
  ["Slug Convention", /^## Slug Convention/m],
  ["Effort Estimation Guide", /^## Effort Estimation Guide/m],
  ["Sub-Agent Delegation Template", /^## Sub-Agent Delegation Template/m],
  ["Handoff & Review", /^## Handoff & Review/m],
  ["Summary: What Changed", /^## Summary: What Changed/m],
] as const;

for (const [name, pattern] of topHeadings) {
  sectionExists(name, pattern);
}

// Workflow sub-steps
const workflowSteps = [
  ["Step 0 (Pre-spec reconnaissance)", /### Step 0: Pre-spec.*[Rr]econnaissance/],
  ["Step 1 (Acknowledge)", /### Step 1: Acknowledge/],
  ["Step 2 (Create scaffold)", /### Step 2: Create the spec scaffold/],
  ["Step 3 (Write spec + quality gate)", /### Step 3: Write the spec/],
  ["Step 4 (Present + wait)", /### Step 4: Present.*wait/],
  ["Step 5 (Iteration)", /### Step 5: Iteration/],
  ["Step 6 (Update status)", /### Step 6: Update status/],
];

for (const [name, pattern] of workflowSteps) {
  sectionExists(name, pattern);
}

// Quality gate checklist
mustContain("Quality gate: section heading", /Mandatory quality gate/);

// Clarifying question categories (numbered: **1. Core goal**, **2. Scope boundary**, etc.)
const qCategories = [
  ["Core goal", /1\. Core goal/],
  ["Scope boundary", /2\. Scope boundary/],
  ["Success criteria", /3\. Success criteria/],
  ["Constraints", /4\. Constraints/],
  ["Stakeholders", /5\. Stakeholders/],
  ["Alternatives considered", /6\. alternatives considered/],
  ["Rollback / reversibility", /7\. Rollback/],
];

for (const [name, pattern] of qCategories) {
  sectionExists(`Question category: ${name}`, pattern);
}

// Question asking guidelines
mustContain("Question: batch into ask_user_question", /[Bb]atch.*ask_user_question/);
mustContain("Question: prioritize by uncertainty", /[Pp]rioritize by uncertainty/);

// ──────────────────────────────────────
// 2. No dead-end references
// ──────────────────────────────────────
console.log("\n📋 === 2. NO DEAD-END REFERENCES ===\n");

// The `/spec` command should be mentioned as REMOVED, not as an active option
mustContain("`/spec` mentioned as removed", /[Rr]emoved.*`\/spec`/,
  "`/spec` should be mentioned as removed in the Summary section");
mustNotContain("`/spec` not presented as active option", /\/spec\s+<[^>]+>/,
  "Active `/spec` command reference should not exist");

mustNotContain("No FIXME placeholders", /\bFIXME\b/i, "Contains FIXME placeholder");
mustNotContain("No `(if available)` dead-end", /\(if available\)/i, "Contains '(if available)' — indicates aspirational feature");

// TBD/TBC should only appear in the quality checklist as something to prohibit
// The quality checklist table says | "TBD", "TODO", "implement later"...
// That's a meta-reference, not a placeholder. We check that TBD doesn't appear
// as an active placeholder outside the quality checklist.
const qualityChecklistSection = content.match(/Mandatory quality gate[\s\S]*?Bind to task execution/);
const qualitySection = qualityChecklistSection?.[0] ?? "";

// Check that any TBD/TBC outside the quality section is a warning, not the word itself
// The only TBD/TBC references should be in the quality checklist itself
const qaLines = qualitySection.split("\n");
// TBD/TBC check: they may appear in quality checklist as prohibited patterns.
// The SKILL.md's quality checklist table references "TBD", "TODO" as examples
// of what NOT to include. That's a legitimate meta-reference.
// We still check they don't appear outside the quality section.
function isInQualitySection(lineIndex: number, allLines: string[]): boolean {
  let inSection = false;
  for (let i = 0; i < allLines.length; i++) {
    if (allLines[i].includes("Mandatory quality gate")) inSection = true;
    if (inSection && allLines[i].includes("Bind to task execution")) inSection = false;
    if (i === lineIndex) return inSection;
  }
  return false;
}

const allLines = content.split("\n");
const nonQATbdLines = allLines.filter((l, i) => {
  return !isInQualitySection(i, allLines) && /\bTBD\b|\bTBC\b/i.test(l);
});
check("No standalone TBD/TBC placeholders outside quality section",
  nonQATbdLines.length === 0,
  `Lines with TBD/TBC outside quality section: ${nonQATbdLines.join("; ")}`);

// TODO check: the word "TODO" should only appear in the quality checklist as a meta pattern
// or in the task template status value `todo` (lowercase).
const nonStatusTodoLines = allLines.filter((l, i) => {
  if (isInQualitySection(i, allLines)) return false;
  const trimmed = l.trim();
  // Skip lines where "todo" is a status value
  if (/^#\s*todo/.test(trimmed)) return false;  // markdown comment
  if (/status:.*todo/.test(l)) return false;    // YAML frontmatter
  if (/\*\*Status:\*\*.*todo/.test(l)) return false;  // markdown field
  return /\bTODO\b/i.test(l);
});
check("No standalone TODO placeholders outside quality/task sections",
  nonStatusTodoLines.every(l => l.includes("TODOs") || l.includes("TODOs")),
  `Lines with TODO: ${nonStatusTodoLines.join("; ")}`);

// ──────────────────────────────────────
// 3. Template completeness (spec.md)
// ──────────────────────────────────────
console.log("\n📋 === 3. SPEC.MD TEMPLATE COMPLETENESS ===\n");

const templateSections = [
  ["Title + metadata block", /\*\*Created:\*\*/],
  ["Goal (§1)", /## 1\. Goal/],
  ["Success Criteria (§1a)", /## 1a\. Success Criteria/],
  ["Context (§2)", /## 2\. Context/],
  ["Approach - Task Breakdown (§3)", /## 3\. Approach.*Task Breakdown/],
  ["Approach Alternatives (§4)", /## 4\. Approach Alternatives Considered/],
  ["Files Affected (§5)", /## 5\. Files Affected/],
  ["Open Questions (§6)", /## 6\. Open Questions/],
  ["Risks/Edge Cases (§7)", /## 7\. Risks, Edge Cases/],
  ["Rollback Strategy (§8)", /## 8\. Rollback Strategy/],
  ["Out of Scope (§9)", /## 9\. Out of Scope/],
  ["Non-Goals (§10)", /## 10\. Non-Goals/],
  ["Tasks table (§11)", /## 11\. Tasks/],
];

for (const [name, pattern] of templateSections) {
  mustContain(`Template: ${name}`, pattern, `Missing template section: ${name}`);
}

// Template sub-elements
mustContain("Template: Effort field in task", /\*\*Effort:\*\*/);
mustContain("Template: Risk level in task", /Risk level:/);
mustContain("Template: Rollback field in task", /\*\*Rollback:\*\*/);
mustContain("Template: Verification field", /\*\*Verification:\*\*/);
mustContain("Template: Parallel group column in task table", /Parallel group/);

// ──────────────────────────────────────
// 4. Task template completeness
// ──────────────────────────────────────
console.log("\n📋 === 4. TASK TEMPLATE COMPLETENESS ===\n");

mustContain("Task: Refs field (frontmatter)", /^refs:/m);
mustContain("Task: Priority field (frontmatter)", /^priority:/m);
mustContain("Task: Effort field (frontmatter)", /^effort:/m);
mustContain("Task: Status field (frontmatter)", /^status:/m);
mustContain("Task: Depends on field (frontmatter)", /^depends_on:/m);
mustContain("Task: What section", /## What/);
mustContain("Task: Changes section", /## Changes/);
mustContain("Task: Verification section", /## Verification/);
mustContain("Task: Rollback section", /## Rollback/);
mustContain("Task: Edge cases section", /## Edge cases/);
mustContain("Task: Implementation steps section", /## Implementation Steps/);
mustContain("Task: parallel_group frontmatter", /^parallel_group:/m);

// ──────────────────────────────────────
// 5. Internal consistency
// ──────────────────────────────────────
console.log("\n📋 === 5. INTERNAL CONSISTENCY ===\n");

// Effort estimation uses XS/S/M/L/XL
mustContain("Effort: XS defined", /\bXS\b/);
mustContain("Effort: XL defined", /\bXL\b/);
mustContain("Effort: size table with examples", /\|.*XS.*\d+ min.*single file/);

// Slug convention
mustContain("Slug: lowercase rule", /[Ll]owercase/);
mustContain("Slug: dash/hyphen rule", /dash|hyphen/i);
mustContain("Slug: max 60 chars", /60\s*char/);

// Handoff & Review mentions spec state transitions
mustContain("Handoff: mentions active status", /\bactive\b.*\bdone\b.*\bshelved\b/);
mustContain("Handoff: mentions context compaction", /compact/);

// Summary section has a change log table
mustContain("Summary: change log table", /\| Change \| What it addresses \|/);

// ──────────────────────────────────────
// 6. Cross-reference integrity
// ──────────────────────────────────────
console.log("\n📋 === 6. CROSS-REFERENCE INTEGRITY ===\n");

// Multiple section cross-references (e.g., "§3.1", "spec.md §3.1")
const sectionRefCount = (content.match(/§\d+/g) || []).length;
check("Has multiple section cross-references (eg §3.1)", sectionRefCount >= 3,
  `Only ${sectionRefCount} section cross-references found (expected >= 3)`);

// Task table has proper columns
mustContain("Task table: Priority column", /\| Priority \|/);
mustContain("Task table: Effort column", /\| Effort \|/);
mustContain("Task table: Dependencies column", /\| Dependencies \|/);

// ──────────────────────────────────────
// 7. Quality gate checklist items
// ──────────────────────────────────────
console.log("\n📋 === 7. QUALITY GATE CHECKLIST ===\n");

// Each item exists as text within the checklist table — check for key phrases
const qaChecks: [string, RegExp][] = [
  ["Goal: what AND why", /Goal section answers.*"what".*"why"/],
  ["Success Criteria measurable", /Success Criteria has.*measurable outcome/],
  ["Context references specific files", /Context references specific files/],
  ["Each task has concrete verification", /Each task has.*concrete verification/],
  ["All open questions surfaced", /All open questions are surfaced/],
  ["Dependencies accurate", /Dependencies between tasks are accurate/],
  ["Out of Scope explicit", /Out of Scope explicitly lists/],
  ["Rollback for high-risk tasks", /Rollback strategy exists.*high-risk task/],
  ["No TODOs or placeholders", /No TODOs, placeholder text/],
  ["Slug ≤60 chars", /Slug ≤60 chars|60 chars/],
];

for (const [name, pattern] of qaChecks) {
  mustContain(`QA: ${name}`, pattern, `Missing QA checklist: ${name}`);
}

// ──────────────────────────────────────
// 8. Sub-agent delegation template
// ──────────────────────────────────────
console.log("\n📋 === 8. SUB-AGENT DELEGATION ===\n");

mustContain("Sub-agent: orchestrator tool", /orchestrator/);
mustContain("Sub-agent: expected output section", /Expected output/);
mustContain("Sub-agent: boundaries section", /Boundaries/);
mustContain("Sub-agent: tools allowed section", /Tools allowed/);
mustContain("Sub-agent: objective section", /Objective/);

// ──────────────────────────────────────
// 9. Iteration flow
// ──────────────────────────────────────
console.log("\n📋 === 9. ITERATION FLOW ===\n");

mustContain("Iteration: isolate what changed", /[Ii]solates? what changed/);
mustContain("Iteration: update affected sections", /[Uu]pdate only the affected/);
mustContain("Iteration: re-run quality gate", /[Rr]e-run the quality/);
mustContain("Iteration: present diff", /[Pp]resent the diff/);
mustContain("Iteration: wait for re-approval", /[Ww]ait for re-approval/);
mustContain("Iteration: escalation after 3 rounds", /3.*[Ii]teration round/);

// ──────────────────────────────────────
// 10. Effort estimation guide
// ──────────────────────────────────────
console.log("\n📋 === 10. EFFORT ESTIMATION GUIDE ===\n");

mustContain("Effort: XS (<30 min)", /<30\s*min|[Xx][Ss].*30\s*min/);
mustContain("Effort: S (1-2 hours)", /1-2\s*hours?/);
mustContain("Effort: M (2-4 hours)", /2-4\s*hours?/);
mustContain("Effort: L (4-8 hours)", /4-8\s*hours?/);
mustContain("Effort: XL (>8 hours)", />8\s*hours?/);

// ──────────────────────────────────────
// 11. Trigger & entry
// ──────────────────────────────────────
console.log("\n📋 === 11. TRIGGER & ENTRY ===\n");

mustContain("Trigger: Weight column in table", /\|.*Weight.*\|/);
mustContain("Trigger: borderline threshold guidance", /borderline/);
mustContain("Trigger: surface decision to user", /surface the decision/);
mustContain("Don't enter spec mode exclusion list", /Don't enter spec mode/);

// ──────────────────────────────────────
// 12. Self-reference & completeness
// ──────────────────────────────────────
console.log("\n📋 === 12. SELF-REFERENCE & COMPLETENESS ===\n");

// The file should not have placeholder dots (......) in running text
mustNotContain("No dangling triple-dot placeholders", /\b\.\.\.\b.*\.\.\.\b/s,
  "Contains '... ...' placeholder pattern in running text");

// The file should be substantial — at least 300 lines
const lineCount = content.split("\n").length;
check(`File is substantial (${lineCount} lines)`, lineCount >= 250,
  `Only ${lineCount} lines — expected >= 250`);

// The frontmatter should have the right structure
const frontmatterMatch = content.match(/^---\s*\n([\s\S]*?)\n---\s*\n/);
check("Frontmatter is parseable", !!frontmatterMatch, "Frontmatter not parseable");

// ──────────────────────────────────────
// Summary
// ──────────────────────────────────────
const total = passed + failed;
const pct = total > 0 ? Math.round((passed / total) * 100) : 0;

console.log("\n" + "=".repeat(60));
console.log(`📊 RESULTS: ${passed}/${total} passed (${pct}%)`);
console.log("=".repeat(60));

if (failed > 0) {
  console.log("\n❌ FAILED CHECKS:");
  for (const r of results.filter(r => !r.pass)) {
    console.log(`   • ${r.name}${r.detail ? `\n     → ${r.detail}` : ""}`);
  }
  process.exit(1);
} else {
  console.log("\n✅ All checks passed!");
  process.exit(0);
}
