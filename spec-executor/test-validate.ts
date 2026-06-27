#!/usr/bin/env bun
/**
 * spec-executor SKILL.md Validation Test
 *
 * Validates the SKILL.md for:
 * 1. Structural completeness — all required sections exist
 * 2. Pre-flight question coverage — all 4 question categories present
 * 3. Execution workflow completeness — per-task flow with verification
 * 4. Kimi WebBridge integration
 * 5. Worktree convention referenced
 * 6. Safety rules completeness
 * 7. Cleanup phase defined
 * 8. Reporting format defined
 * 9. Dry-run mode defined
 * 10. Error recovery defined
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

// Frontmatter
mustContain("Frontmatter: starts with ---", /^---\s*$/m);
mustContain("Frontmatter: name = spec-executor", /^name:\s*spec-executor/m);
mustContain("Frontmatter: description field", /^description:/m);

// Top-level headings
const topHeadings: [string, RegExp][] = [
  ["When to Use", /^## When to Use/m],
  ["Pre-Flight Phase", /^## Pre-Flight Phase/m],
  ["Setup Phase", /^## Setup Phase/m],
  ["Execution Phase", /^## Execution Phase/m],
  ["Verification Phase", /^## Verification Phase/m],
  ["Cleanup Phase", /^## Cleanup Phase/m],
  ["Reporting", /^## Reporting/m],
  ["Dry Run Mode", /^## Dry Run Mode/m],
  ["Safety Rules", /^## Safety Rules/m],
  ["Worktree Convention Reference", /^## Worktree Convention Reference/m],
  ["Tool Selection During Execution", /^## Tool Selection During Execution/m],
  ["Summary Checklist", /^## Summary Checklist/m],
];

for (const [name, pattern] of topHeadings) {
  sectionExists(name, pattern);
}

// ──────────────────────────────────────
// 2. Pre-flight questions
// ──────────────────────────────────────
console.log("\n📋 === 2. PRE-FLIGHT QUESTIONS ===\n");

mustContain("Pre-flight: Q1 — Branch strategy", /Branch strategy/i);
mustContain("Pre-flight: Q2 — Task scope", /Task scope/i);
mustContain("Pre-flight: Q3 — Approval mode", /Approval mode/i);
mustContain("Pre-flight: Q4 — Post-exec action", /[Pp]ost-exec.*action|[Pp]ost-execution action/);

// All 4 options within branch strategy
mustContain("Branch: worktree-new-branch option", /worktree-new-branch/);
mustContain("Branch: new-branch-in-place option", /new-branch-in-place/);
mustContain("Branch: same-branch option", /same-branch/);

// Task scope options
mustContain("Scope: all tasks option", /all-tasks/);
mustContain("Scope: from-task option", /from-task/);
mustContain("Scope: specific-tasks option", /specific-tasks/);

// Approval mode options
mustContain("Approval: autonomous mode", /Fully autonomous|auto/);
mustContain("Approval: pause-per-task mode", /[Pp]ause.*before each task|pause-per-task/);

// Post-exec options
mustContain("Post: leave-for-review option", /leave-for-review/);
mustContain("Post: clean-up option", /clean-up.*worktree/);
mustContain("Post: push option", /push.*branch/);

mustContain("Pre-flight: uses ask_user_question tool", /ask_user_question/);
mustContain("Pre-flight: batches questions", /batch them into a[\s\S]*single call/i);
mustContain("Pre-flight: decision record", /BRANCH_STRATEGY|TASK_SCOPE|APPROVAL_MODE|POST_ACTION/);

// ──────────────────────────────────────
// 3. Execution workflow
// ──────────────────────────────────────
console.log("\n📋 === 3. EXECUTION WORKFLOW ===\n");

mustContain("Inline execution: section heading", /inline-execution/);
mustContain("Inline execution: per-task workflow reference", /per-task workflow/i);
mustContain("Inline execution: each task runs in this session", /Each task runs in this session/);
mustContain("Sub-agent execution option", /subagent-driven-development/);
mustContain("Execution mode decision table", /Use mode.*Benefit/);

mustContain("Verification: exit code check", /exit code.*≠.*0/);
mustContain("Verification: retry loop", /3 attempt|retry|3 consecutive/);
mustContain("Verification: procedure support", /multi-step procedure|procedure.*not.*command/);

mustContain("Error: 3 consecutive failures handling", /3 consecutive failure/);
mustContain("Error: STOP on failure", /STOP/);

mustContain("Failure: verification command fails", /Verification command.*fail/);
mustContain("Failure: file edit fails", /File edit.*fail/);
mustContain("Failure: implementation behavior mismatch", /Implementation produces wrong behavior/i);
mustContain("Failure: WebBridge failure", /Kimi WebBridge.*error/);
mustContain("Failure: git commit fails", /[Gg]it commit.*fail/);

// ──────────────────────────────────────
// 4. Kimi WebBridge integration
// ──────────────────────────────────────
console.log("\n📋 === 4. KIMI WEBBRIDGE INTEGRATION ===\n");

mustContain("WebBridge: health check", /kimi-webbridge.*status/);
mustContain("WebBridge: navigate action", /navigate/);
mustContain("WebBridge: snapshot action", /snapshot/i);
mustContain("WebBridge: screenshot action", /screenshot/);
mustContain("WebBridge: close_session on cleanup", /close_session/);
mustContain("WebBridge: session naming convention", /session.*spec-verify/);

// ──────────────────────────────────────
// 5. Worktree convention
// ──────────────────────────────────────
console.log("\n📋 === 5. WORKTREE CONVENTION ===\n");

mustContain("Worktree: path convention ~/nexg/.worktrees/", /~\/nexg\/\.worktrees\//);
mustContain("Worktree: subdirectory convention", /\.worktrees\/<repo>\//);
mustContain("Worktree: name convention spec-<slug>", /spec-<slug>/);
mustContain("Branch: convention spec/<slug>", /spec\/<slug>/);

// ──────────────────────────────────────
// 6. Safety rules
// ──────────────────────────────────────
console.log("\n📋 === 6. SAFETY RULES ===\n");

mustContain("Safety: never skip pre-flight", /[Nn]ever skip.*pre-flight/);
mustContain("Safety: never commit on main", /[Nn]ever commit.*main|master/);
mustContain("Safety: never force-push", /[Nn]ever force-push/);
mustContain("Safety: never destructive git", /[Nn]ever.*destructive.*git/);
mustContain("Safety: never modify spec.md in worktree", /[Nn]ever modify the spec\.md/);
mustContain("Safety: never leave WebBridge sessions open", /[Nn]ever leave.*[Ww]eb[Bb]ridge.*session/);
mustContain("Safety: never ignore verification failure", /[Nn]ever ignore.*verification/);
mustContain("Safety: always run full test suite", /[Aa]lways run.*full test suite/);

// ──────────────────────────────────────
// 7. Cleanup phase
// ──────────────────────────────────────
console.log("\n📋 === 7. CLEANUP PHASE ===\n");

mustContain("Cleanup: close WebBridge sessions", /Close.*[Ww]eb[Bb]ridge/);
mustContain("Cleanup: handle worktree per POST_ACTION", /POST_ACTION|leave-for-review|clean-up|push/);
mustContain("Cleanup: update spec.md status", /[Uu]pdate.*spec\.md.*[Ss]tatus/);

// ──────────────────────────────────────
// 8. Reporting
// ──────────────────────────────────────
console.log("\n📋 === 8. REPORTING ===\n");

mustContain("Report: structured format with border", /┌─/);
mustContain("Report: task completion summary", /Tasks:.*completed/);
mustContain("Report: per-task result lines", /✅|❌/);
mustContain("Report: verification phase results", /Verification phase/);
mustContain("Report: location info", /Branch:/);
mustContain("Report: follow-ups section", /Follow-ups/);
mustContain("Report: updates spec status after", /Status.*active|Status.*done/);

// ──────────────────────────────────────
// 9. Dry Run Mode
// ──────────────────────────────────────
console.log("\n📋 === 9. DRY RUN MODE ===\n");

mustContain("Dry run: execution plan display", /execution plan/);
mustContain("Dry run: no file changes", /[Dd]o NOT.*worktree|[Dd]o NOT.*change.*file/);

// ──────────────────────────────────────
// 10. Error recovery
// ──────────────────────────────────────
console.log("\n📋 === 10. ERROR RECOVERY ===\n");

// Already covered in §3 — these are re-checks to ensure comprehensive coverage
mustContain("Error: verification command failure handling", /Verification command.*fail/);
mustContain("Error: file edit failure handling", /File edit.*fail/);
mustContain("Error: implementation behavior mismatch", /Implementation produces wrong behavior/i);
mustContain("Error: WebBridge failure handling", /Kimi WebBridge.*error/);
mustContain("Error: git commit failure handling", /[Gg]it commit.*fail/);

// ──────────────────────────────────────
// 11. Setup phase completeness
// ──────────────────────────────────────
console.log("\n📋 === 11. SETUP PHASE ===\n");

mustContain("Setup: validates spec structure", /[Vv]alidate spec structure/);
mustContain("Setup: parses spec (task table extraction)", /task table|§11|Tasks section/);
mustContain("Setup: resolves execution order (topological sort)", /[Dd]ependency graph|topological/);
mustContain("Setup: creates worktree with branch", /git worktree add -b/);
mustContain("Setup: fallback for in-place branch", /git checkout -b/);
mustContain("Setup: WebBridge health check", /Check Kimi WebBridge health/);

// ──────────────────────────────────────
// 12. Summary checklist
// ──────────────────────────────────────
console.log("\n📋 === 12. SUMMARY CHECKLIST ===\n");

const checklistItems = [
  /[Pp]re-flight questions.*asked/,
  /[Ww]orktree.*branch.*set up/,
  /[Tt]ask.*implemented.*per.*How/,
  /[Vv]erification.*command.*run.*passed/,
  /[Ww]eb[Bb]ridge.*UI.*test/,
  /[Ff]ull test suite/,
  /[Bb]rowser sessions.*closed/,
  /[Ww]orktree.*cleaned up/,
  /[Ss]pec\.md.*[Ss]tatus.*updated/,
  /[Rr]eport.*delivered/,
];

for (const [i, pattern] of checklistItems.entries()) {
  mustContain(`Checklist item ${i + 1}:`, pattern,
    `Summary checklist item #${i + 1} missing: ${pattern}`);
}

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
