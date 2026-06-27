#!/usr/bin/env bun
/**
 * spec-executor SKILL.md Validation Test
 *
 * Validates the SKILL.md for:
 * 1. Structural completeness — all required sections exist
 * 2. Pre-flight question coverage — all 5 question categories present
 * 3. Mandatory todo list creation
 * 4. Commit/PR action support
 * 5. Autonomy mode support
 * 6. Execution workflow completeness — per-task flow with verification
 * 7. Kimi WebBridge integration
 * 8. Worktree convention referenced
 * 9. Safety rules completeness
 * 10. Cleanup phase defined
 * 11. Reporting format defined
 * 12. Dry-run mode defined
 * 13. Error recovery defined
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
  ["Pre-Flight Phase", /^## Pre-Flight Phase.*Single Shot/m],
  ["Phase 1: Create Mandatory Todo List", /^## Phase 1: Create Mandatory Todo List/m],
  ["Setup Phase", /^## Setup Phase/m],
  ["Execution Phase", /^## Execution Phase/m],
  ["Final Commit & PR Actions", /^## Final Commit & PR Actions/m],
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
console.log("\n📋 === 2. PRE-FLIGHT QUESTIONS (Single Shot) ===\n");

mustContain("Pre-flight: Q1 — Branch strategy", /Branch strategy/i);
mustContain("Pre-flight: Q2 — Task scope", /Task scope/i);
mustContain("Pre-flight: Q3 — Auto-commit & PR", /Auto-commit.*Pull Request|commit.*PR/i);
mustContain("Pre-flight: Q4 — Autonomy mode", /Autonomy mode/i);
mustContain("Pre-flight: Q5 — Post-exec action", /Post-execution action|Post-exec action/i);

// Branch strategy options
mustContain("Branch: worktree-new-branch option", /worktree-new-branch/);
mustContain("Branch: new-branch-in-place option", /new-branch-in-place/);
mustContain("Branch: same-branch option", /same-branch/);

// Task scope options
mustContain("Scope: all tasks option", /all-tasks/);
mustContain("Scope: from-task option", /from-task/);
mustContain("Scope: specific-tasks option", /specific-tasks/);

// Commit/PR options
mustContain("Commit: commit-no-pr option", /commit-no-pr/);
mustContain("Commit: commit-and-pr option", /commit-and-pr/);
mustContain("Commit: no-commit option", /no-commit/);
mustContain("Commit: commit-end-and-pr option", /commit-end-and-pr/);

// Autonomy mode options
mustContain("Autonomy: fully autonomous mode", /Fully autonomous/);
mustContain("Autonomy: pause-per-task mode", /[Pp]ause before each task|pause-per-task/);

// Post-exec options
mustContain("Post: leave-for-review option", /leave-for-review/);
mustContain("Post: clean-up option", /clean-up.*worktree/);
mustContain("Post: push option", /push.*branch/);

mustContain("Pre-flight: uses ask_user_question tool", /ask_user_question/);
mustContain("Pre-flight: batches questions in ONE call", /single.*ask_user_question|One call.*one batch/);
mustContain("Pre-flight: decision record", /BRANCH_STRATEGY|TASK_SCOPE|COMMIT_ACTION|AUTONOMY_MODE|POST_ACTION/);

// ──────────────────────────────────────
// 3. Mandatory Todo List
// ──────────────────────────────────────
console.log("\n📋 === 3. MANDATORY TODO LIST ===\n");

mustContain("Todo: phase heading mentions mandatory", /[Mm]andatory.*[Tt]odo|[Tt]odo.*mandatory/);
mustContain("Todo: creates todo items with subject pattern", /todo\(action="create"/);
mustContain("Todo: marks first task in_progress", /todo\(action="update".*in_progress/);
mustContain("Todo: uses todo tool", /\btodo\b.*tool/);
mustContain("Todo: one item per spec task", /One todo item per spec task|T01.*T02/);
mustContain("Todo: includes verification & cleanup items", /verification.*todo|cleanup.*todo/i);
mustContain("Todo: update after each task", /[Uu]pdate it[\s\S]*after each task completes/);
mustContain("Todo: uses activeForm for progress", /activeForm/);
mustContain("Safety: never skip todo list", /[Nn]ever skip.*todo/);

// ──────────────────────────────────────
// 4. Commit/PR Actions section
// ──────────────────────────────────────
console.log("\n📋 === 4. COMMIT & PR ACTIONS ===\n");

mustContain("Final commit: section exists", /Final Commit.*PR Actions/);
mustContain("Final commit: commit-end-and-pr handling", /commit-end-and-pr/);
mustContain("Final commit: commit-and-pr handling", /commit-and-pr/);
mustContain("Final commit: gh pr create template", /gh pr create/);

// ──────────────────────────────────────
// 5. Execution workflow
// ──────────────────────────────────────
console.log("\n📋 === 5. EXECUTION WORKFLOW ===\n");

mustContain("Inline execution: section heading", /inline-execution/);
mustContain("Inline execution: per-task workflow reference", /per-task workflow/i);
mustContain("Inline execution: each task runs in this session", /Each task runs in this session/);
mustContain("Sub-agent execution option", /subagent-driven-development/);
mustContain("Execution mode decision table", /Use mode.*Benefit/);

mustContain("Per-task: READ task file", /READ.*task|read task file/);
mustContain("Per-task: IMPLEMENT changes", /IMPLEMENT/i);
mustContain("Per-task: RUN verification", /RUN the task.s verification/);
mustContain("Per-task: COMMIT step", /COMMIT/);

mustContain("Pause-per-task: show summary before each task", /summary.*next.*wait|Starting.*T02/);
mustContain("Auto mode: do not pause", /Do NOT pause between tasks|without pausing/);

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
// 6. Kimi WebBridge integration
// ──────────────────────────────────────
console.log("\n📋 === 6. KIMI WEBBRIDGE INTEGRATION ===\n");

mustContain("WebBridge: health check", /kimi-webbridge.*status/);
mustContain("WebBridge: navigate action", /navigate/);
mustContain("WebBridge: snapshot action", /snapshot/i);
mustContain("WebBridge: screenshot action", /screenshot/);
mustContain("WebBridge: close_session on cleanup", /close_session/);
mustContain("WebBridge: session naming convention", /session.*spec-verify/);

// ──────────────────────────────────────
// 7. Worktree convention
// ──────────────────────────────────────
console.log("\n📋 === 7. WORKTREE CONVENTION ===\n");

mustContain("Worktree: path convention ~/nexg/.worktrees/", /~\/nexg\/\.worktrees\//);
mustContain("Worktree: subdirectory convention", /\.worktrees\/<repo>\//);
mustContain("Worktree: name convention spec-<slug>", /spec-<slug>/);
mustContain("Branch: convention spec/<slug>", /spec\/<slug>/);

// ──────────────────────────────────────
// 8. Safety rules
// ──────────────────────────────────────
console.log("\n📋 === 8. SAFETY RULES ===\n");

mustContain("Safety: never skip pre-flight", /[Nn]ever skip.*pre-flight/);
mustContain("Safety: never skip todo list", /[Nn]ever skip.*todo list/);
mustContain("Safety: never commit on main", /[Nn]ever commit.*main|master/);
mustContain("Safety: never force-push", /[Nn]ever force-push/);
mustContain("Safety: never destructive git", /[Nn]ever.*destructive.*git/);
mustContain("Safety: never modify spec.md in worktree", /[Nn]ever modify the spec\.md/);
mustContain("Safety: never leave WebBridge sessions open", /[Nn]ever leave.*[Ww]eb[Bb]ridge.*session/);
mustContain("Safety: never ignore verification failure", /[Nn]ever ignore.*verification/);
mustContain("Safety: always run full test suite", /[Aa]lways run.*full test suite/);

// ──────────────────────────────────────
// 9. Cleanup phase
// ──────────────────────────────────────
console.log("\n📋 === 9. CLEANUP PHASE ===\n");

mustContain("Cleanup: close WebBridge sessions", /Close.*[Ww]eb[Bb]ridge/);
mustContain("Cleanup: handle worktree per POST_ACTION", /POST_ACTION|leave-for-review|clean-up|push/);
mustContain("Cleanup: update spec.md status", /[Uu]pdate.*spec\.md.*[Ss]tatus/);
mustContain("Cleanup: mark cleanup todo completed", /todo.*cleanup.*completed|cleanup.*todo.*completed/);

// ──────────────────────────────────────
// 10. Reporting
// ──────────────────────────────────────
console.log("\n📋 === 10. REPORTING ===\n");

mustContain("Report: structured format with border", /┌─/);
mustContain("Report: task completion summary", /Tasks:.*completed/);
mustContain("Report: per-task result lines", /✅|❌/);
mustContain("Report: verification phase results", /Verification phase/);
mustContain("Report: location info", /Branch:/);
mustContain("Report: follow-ups section", /Follow-ups/);
mustContain("Report: PR link in follow-ups", /PR:.*github/);
mustContain("Report: updates spec status after", /Status.*active|Status.*done/);

// ──────────────────────────────────────
// 11. Dry Run Mode
// ──────────────────────────────────────
console.log("\n📋 === 11. DRY RUN MODE ===\n");

mustContain("Dry run: execution plan display", /execution plan/);
mustContain("Dry run: no file changes", /[Dd]o NOT.*worktree|[Dd]o NOT.*change.*file/);
mustContain("Dry run: no todo creation", /[Dd]o NOT.*todo|[Dd]o NOT.*create.*todo/);

// ──────────────────────────────────────
// 12. Error recovery
// ──────────────────────────────────────
console.log("\n📋 === 12. ERROR RECOVERY ===\n");

mustContain("Error: verification command failure handling", /Verification command.*fail/);
mustContain("Error: file edit failure handling", /File edit.*fail/);
mustContain("Error: implementation behavior mismatch", /Implementation produces wrong behavior/i);
mustContain("Error: WebBridge failure handling", /Kimi WebBridge.*error/);
mustContain("Error: git commit failure handling", /[Gg]it commit.*fail/);

// ──────────────────────────────────────
// 13. Setup phase completeness
// ──────────────────────────────────────
console.log("\n📋 === 13. SETUP PHASE ===\n");

mustContain("Setup: validates spec structure", /[Vv]alidate spec structure/);
mustContain("Setup: parses spec (task table extraction)", /task table|§11|Tasks section/);
mustContain("Setup: resolves execution order (topological sort)", /[Dd]ependency graph|topological/);
mustContain("Setup: creates worktree with branch", /git worktree add -b/);
mustContain("Setup: fallback for in-place branch", /git checkout -b/);
mustContain("Setup: WebBridge health check", /Check Kimi WebBridge health/);

// ──────────────────────────────────────
// 14. Summary checklist
// ──────────────────────────────────────
console.log("\n📋 === 14. SUMMARY CHECKLIST ===\n");

const checklistItems = [
  /[Pp]re-flight questions.*ONE batch|batch.*recorded/,
  /[Tt]odo list.*created.*mandatory/,
  /[Ww]orktree.*branch.*set up/,
  /[Tt]ask.*implemented.*per.*How/,
  /[Vv]erification.*command.*run.*passed/,
  /[Ww]eb[Bb]ridge.*UI.*test/,
  /[Ff]ull test suite/,
  /[Bb]rowser sessions.*closed/,
  /[Ww]orktree.*cleaned up/,
  /[Pp]R.*created/,
  /[Ss]pec\.md.*[Ss]tatus.*updated/,
  /[Tt]odo.*completed.*blocked/,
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
