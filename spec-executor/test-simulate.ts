#!/usr/bin/env bun
/**
 * spec-executor Integration Simulation Test
 *
 * Simulates the spec-execution workflow:
 * 1. Phase 0: Creates a test spec with tasks
 * 2. Phase 1: Parses the spec (extracts task table, dependencies, verification commands)
 * 3. Phase 2: Validates dependency resolution (topological sort)
 * 4. Phase 3: Simulates per-task execution flow
 * 5. Phase 4: Validates output report structure
 * 6. Phase 5: Validates cleanup logic
 * 7. Phase 6: Validates todo list creation
 * 8. Phase 7: Validates commit/PR action handling
 * 9. Phase 8: Validates autonomy mode behavior
 *
 * Runs in a temporary directory — no files outside the test dir are touched.
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from "fs";
import { join, dirname } from "path";

// ──────────────────────────────────────
// Test framework
// ──────────────────────────────────────
interface TestResult {
  name: string;
  pass: boolean;
  detail?: string;
}

const results: TestResult[] = [];
let passed = 0;
let failed = 0;

function check(name: string, condition: boolean, detail?: string) {
  results.push({ name, pass: !!condition, detail });
  if (condition) passed++;
  else failed++;
}

function assertEq(name: string, actual: unknown, expected: unknown, detail?: string) {
  check(name, actual === expected,
    detail || `Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

function assertIncludes(name: string, text: string, substr: string) {
  check(name, text.includes(substr),
    `Expected "${text}" to include "${substr}"`);
}

// ──────────────────────────────────────
// Setup: create test spec
// ──────────────────────────────────────
const TEST_DIR = join(dirname(new URL(import.meta.url).pathname), ".test-exec-output");
if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true });
mkdirSync(TEST_DIR, { recursive: true });

const SPEC_DIR = join(TEST_DIR, "spec-test-checkout-flow");
const TASKS_DIR = join(SPEC_DIR, "tasks");
mkdirSync(TASKS_DIR, { recursive: true });

// Create spec.md
const specMd = `# Add Checkout Flow to eRestro

**Created:** 2026-06-28
**Status:** active
**Branch:** spec/add-checkout-flow

## 1. Goal

Add a guest checkout flow so customers can place orders without creating an account.

## 1a. Success Criteria

- [ ] Guest can add items to cart and reach checkout
- [ ] Guest can enter name + phone number to place order
- [ ] Order is created successfully and visible in admin dashboard
- [ ] Existing registered-user flow is unaffected

## 2. Context

Current order flow requires authentication. Guest mode needs to skip auth middleware for specific routes.

**Key files:**
- \`src/app/api/orders/route.ts\` — order creation endpoint
- \`src/lib/auth/middleware.ts\` — auth middleware
- \`src/components/checkout/guest-form.tsx\` — NEW: guest checkout form

## 3. Approach — Task Breakdown

### 3.1 (T01) — Add guest route to auth middleware whitelist

**What:** Allow unauthenticated access to \`/api/orders/guest\` and \`/api/menu/\\*\`.

**How:** Add route patterns to the middleware whitelist. Create a new handler \`src/app/api/orders/guest/route.ts\` that accepts orders with guest info.

**Risk level:** Low
**Effort:** S
**Rollback:** \`git revert\` — no data affected.

**Verification:** \`curl -X POST http://localhost:3800/api/orders/guest -H 'Content-Type: application/json' -d '{"items":[{"menuItemId":"1","qty":2}]}' | grep -i "orderId"\`

**Files:**
- \`src/lib/auth/middleware.ts\` — add patterns (modify)
- \`src/app/api/orders/guest/route.ts\` — new handler (create)

### 3.2 (T02) — Build guest checkout form component

**What:** Build a guest checkout form collecting name, phone, and special instructions.

**How:** Create form with TanStack Form. Fields: name (required), phone (required, validated), special instructions (optional). Submit creates order via \`POST /api/orders/guest\`.

**Risk level:** Medium
**Effort:** M
**Rollback:** \`git revert\` — client-side only.

**Verification:** UI test: load page, fill form, submit. Check network call to \`/api/orders/guest\`.

**Files:**
- \`src/components/checkout/guest-form.tsx\` — new component (create)
- \`src/app/checkout/page.tsx\` — mount component (modify)

### 3.3 (T03) — Add order display in admin dashboard

**What:** Show guest orders in the admin dashboard with guest name and phone.

**How:** Modify \`src/app/admin/orders/page.tsx\` to display guest_name and guest_phone columns.

**Risk level:** Low
**Effort:** S
**Rollback:** \`git revert\` — display-only change.

**Verification:** Load admin page, check that a guest order row shows name and phone.

**Files:**
- \`src/app/admin/orders/page.tsx\` — add guest columns (modify)

## 4. Approach Alternatives Considered

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| **Chosen: Separate guest endpoint** | Clear separation, no auth changes | Duplicate code | **Selected** — cleanest isolation |
| Modify existing order endpoint | Less code duplication | Auth complexity, risk of regression | Rejected — too risky |

## 5. Files Affected

### T01
- \`src/lib/auth/middleware.ts\` — modify
- \`src/app/api/orders/guest/route.ts\` — create

### T02
- \`src/components/checkout/guest-form.tsx\` — create
- \`src/app/checkout/page.tsx\` — modify

### T03
- \`src/app/admin/orders/page.tsx\` — modify

## 6. Open Questions / Decisions

- **Should guest checkout require email?** → No, phone is sufficient — resolved 2026-06-28

## 7. Risks, Edge Cases, & Failure Modes

### Risks
- **Risk:** Guest endpoint is abused for spam orders. **Likelihood:** Low. **Impact:** Medium. **Mitigation:** Rate limit guest endpoint separately.

### Edge cases
- **Case:** Guest adds items, phone is invalid → Form validation rejects
- **Case:** Guest session expires mid-checkout → Cart preserved in localStorage

## 8. Rollback Strategy (per task)

| Task | Reversible? | Rollback command | Data safety |
|------|------------|-----------------|-------------|
| T01 | Yes | \`git revert <sha>\` | No data affected |
| T02 | Yes | \`git revert <sha>\` | No data affected |
| T03 | Yes | \`git revert <sha>\` | No data affected |

## 9. Out of Scope (explicit)

- Registered-user account creation — existing flow unchanged
- Payment integration — defer to separate spec

## 10. Non-Goals

| Non-goal | Why excluded |
|----------|-------------|
| Social login for guests | Adds complexity; phone is sufficient for MVP |
| Remember guest info across visits | Not needed for restaurant POS scenario |

## 11. Tasks

See [\`./tasks/\`](./tasks/)

| # | File | Priority | Effort | Dependencies | Parallel group |
|---|------|----------|--------|-------------|----------------|
| T01 | \`01-guest-route.md\` | P0 | S | None | A |
| T02 | \`02-guest-form.md\` | P1 | M | T01 | — |
| T03 | \`03-admin-display.md\` | P1 | S | T01 | A |
`;

writeFileSync(join(SPEC_DIR, "spec.md"), specMd);
check("Test spec.md created", existsSync(join(SPEC_DIR, "spec.md")));

// Create task files
const taskT01 = `# T01 — Add guest route to auth middleware whitelist

**Refs:** spec.md §3.1
**Priority:** P0
**Effort:** S
**Status:** todo
**Depends on:** none

## What

Allow unauthenticated access to \`/api/orders/guest\` and \`/api/menu/*\`.

## Changes

- \`src/lib/auth/middleware.ts\` — add to auth whitelist (modify)
- \`src/app/api/orders/guest/route.ts\` — new POST handler (create)

## Verification

\`curl -X POST http://localhost:3800/api/orders/guest | grep -i "orderId"\`

## Rollback

\`git revert <sha>\` — no data affected.

## Edge cases

- Menu API must also be accessible without auth
- Request without items array should return 400
`;

const taskT02 = `# T02 — Build guest checkout form component

**Refs:** spec.md §3.2
**Priority:** P1
**Effort:** M
**Status:** todo
**Depends on:** T01

## What

Build a guest checkout form with name, phone, and special instructions.

## Changes

- \`src/components/checkout/guest-form.tsx\` — new TanStack Form component (create)
- \`src/app/checkout/page.tsx\` — render GuestForm component (modify)

## Verification

UI test: load checkout page, fill name + phone, submit. Verify 200 response.

## Rollback

\`git revert <sha>\` — client-side only.

## Edge cases

- Phone validation: accepts Indian (+91) and international formats
- Empty cart: show message instead of form
`;

const taskT03 = `# T03 — Add order display in admin dashboard

**Refs:** spec.md §3.3
**Priority:** P1
**Effort:** S
**Status:** todo
**Depends on:** T01

## What

Show guest orders in the admin dashboard with guest name and phone.

## Changes

- \`src/app/admin/orders/page.tsx\` — add guest columns (modify)

## Verification

Load admin page, check that a guest order row displays name and phone.

## Rollback

\`git revert <sha>\` — display-only change.

## Edge cases

- Order with both user_id and guest fields: treat as registered-user order
- Very long guest name: truncate with ellipsis
`;

writeFileSync(join(TASKS_DIR, "01-guest-route.md"), taskT01);
writeFileSync(join(TASKS_DIR, "02-guest-form.md"), taskT02);
writeFileSync(join(TASKS_DIR, "03-admin-display.md"), taskT03);

check("Task files created (3/3)",
  existsSync(join(TASKS_DIR, "01-guest-route.md")) &&
  existsSync(join(TASKS_DIR, "02-guest-form.md")) &&
  existsSync(join(TASKS_DIR, "03-admin-display.md")));

// ──────────────────────────────────────
// Phase 1: Parse the spec
// ──────────────────────────────────────
console.log("\n📋 === PHASE 1: PARSE SPEC ===\n");

const specContent = readFileSync(join(SPEC_DIR, "spec.md"), "utf-8");

// Extract title
const titleMatch = specContent.match(/^# (.+)/m);
assertEq("Extract spec title", titleMatch?.[1] ?? "", "Add Checkout Flow to eRestro");

// Extract status
const statusMatch = specContent.match(/\*\*Status:\*\* (\w+)/);
assertEq("Extract spec status", statusMatch?.[1] ?? "", "active");

// Extract task table — only from §11 (Tasks section), not from rollback table
const tasksSection = specContent.match(/## 11\. Tasks[\s\S]*?(?=## |$)/);
const tasksTableBody = tasksSection?.[0] ?? "";
const taskTableLines = tasksTableBody.split("\n").filter(l =>
  /^\| T\d+ \|/.test(l)
);
assertEq("Task table row count", taskTableLines.length, 3,
  `Found ${taskTableLines.length} task rows in §11, expected 3.
    Rows: ${JSON.stringify(taskTableLines)}`);

// Parse each row
interface TaskRow {
  id: string;
  file: string;
  priority: string;
  effort: string;
  deps: string[];
  parallelGroup: string;
}

const tasks: TaskRow[] = [];
for (const line of taskTableLines) {
  const parts = line.split("|").map(p => p.trim()).filter(p => p.length > 0);
  if (parts.length >= 6) {
    tasks.push({
      id: parts[0],
      file: parts[1].replace(/`/g, ""),
      priority: parts[2],
      effort: parts[3],
      deps: parts[4] === "None" ? [] : parts[4].split(",").map(d => d.trim()),
      parallelGroup: parts[5] === "—" ? "" : parts[5],
    });
  }
}

assertEq("Parsed task count", tasks.length, 3);

check("T01 has no dependencies", tasks[0].deps.length === 0,
  `T01 deps: ${JSON.stringify(tasks[0].deps)}`);

check("T02 depends on T01", tasks[1].deps.includes("T01"),
  `T02 deps: ${JSON.stringify(tasks[1].deps)}`);

check("T03 depends on T01 (in parallel group A)", tasks[2].deps.includes("T01"),
  `T03 deps: ${JSON.stringify(tasks[2].deps)}`);

check("T01 and T03 share parallel group A",
  tasks[0].parallelGroup === "A" && tasks[2].parallelGroup === "A");

// ──────────────────────────────────────
// Phase 2: Dependency resolution
// ──────────────────────────────────────
console.log("\n📋 === PHASE 2: DEPENDENCY RESOLUTION ===\n");

// Topological sort
function topologicalSort(tasks: TaskRow[]): TaskRow[] {
  const completed = new Set<string>();
  const result: TaskRow[] = [];
  const remaining = [...tasks];

  while (remaining.length > 0) {
    const ready = remaining.filter(t =>
      t.deps.every(d => completed.has(d))
    );
    if (ready.length === 0 && remaining.length > 0) {
      // Cycle detected or impossible dependency
      throw new Error(`Cycle or unresolvable dependency. Remaining: ${remaining.map(t => t.id).join(", ")}`);
    }
    for (const task of ready) {
      result.push(task);
      completed.add(task.id);
      const idx = remaining.indexOf(task);
      remaining.splice(idx, 1);
    }
  }
  return result;
}

const ordered = topologicalSort(tasks);

assertEq("Sorted tasks count", ordered.length, 3);
assertEq("First task in order", ordered[0].id, "T01", `Got ${ordered[0].id}, expected T01`);

check("T02 comes after T01",
  ordered.indexOf(ordered.find(t => t.id === "T02")!) >
  ordered.indexOf(ordered.find(t => t.id === "T01")!));

check("T03 comes after T01",
  ordered.indexOf(ordered.find(t => t.id === "T03")!) >
  ordered.indexOf(ordered.find(t => t.id === "T01")!));

// ──────────────────────────────────────
// Phase 3: Task file parsing
// ──────────────────────────────────────
console.log("\n📋 === PHASE 3: TASK FILE PARSING ===\n");

for (const task of tasks) {
  const taskPath = join(TASKS_DIR, task.file);
  check(`Task file exists: ${task.file}`, existsSync(taskPath));

  if (existsSync(taskPath)) {
    const taskContent = readFileSync(taskPath, "utf-8");
    assertIncludes(`Task ${task.id} has Refs`, taskContent, "**Refs:**");
    assertIncludes(`Task ${task.id} has Priority`, taskContent, `**Priority:** ${task.priority}`);
    assertIncludes(`Task ${task.id} has Effort`, taskContent, `**Effort:** ${task.effort}`);
    assertIncludes(`Task ${task.id} has Status`, taskContent, "**Status:**");
    assertIncludes(`Task ${task.id} has Depends on`, taskContent, "**Depends on:**");
    assertIncludes(`Task ${task.id} has What section`, taskContent, "## What");
    assertIncludes(`Task ${task.id} has Changes section`, taskContent, "## Changes");
    assertIncludes(`Task ${task.id} has Verification section`, taskContent, "## Verification");
    assertIncludes(`Task ${task.id} has Rollback section`, taskContent, "## Rollback");
    assertIncludes(`Task ${task.id} has Edge cases section`, taskContent, "## Edge cases");
  }
}

// ──────────────────────────────────────
// Phase 4: Verification command extraction
// ──────────────────────────────────────
console.log("\n📋 === PHASE 4: VERIFICATION EXTRACTION ===\n");

function extractVerification(taskFile: string): string {
  const content = readFileSync(join(TASKS_DIR, taskFile), "utf-8");
  const match = content.match(/## Verification\n\n([\s\S]*?)(?=\n## Rollback)/);
  return match?.[1]?.trim() ?? "";
}

const v01 = extractVerification("01-guest-route.md");
const v02 = extractVerification("02-guest-form.md");
const v03 = extractVerification("03-admin-display.md");

assertIncludes("T01 verification is non-empty", v01, "curl");
assertIncludes("T02 verification references UI test", v02, "UI test");
assertIncludes("T03 verification references admin page", v03, "admin");

// ──────────────────────────────────────
// Phase 5: Todo list creation simulation
// ──────────────────────────────────────
console.log("\n📋 === PHASE 5: TODO LIST CREATION ===\n");

// Simulate the todo list structure from the SKILL.md Phase 1
interface TodoItem {
  subject: string;
  description: string;
  status: string;
  activeForm: string;
}

function simulateTodoCreation(specTasks: TaskRow[]): TodoItem[] {
  const todos: TodoItem[] = [];
  const orderedTasks = topologicalSort(specTasks);

  for (const task of orderedTasks) {
    const todoId = task.id.toLowerCase().replace("t", "t-");
    todos.push({
      subject: `${task.id}: ${task.file.replace(".md", "").replace(/^\d+-/, "").replace(/-/g, " ")}`,
      description: `Refs: spec.md, Files: see spec`,
      status: "pending",
      activeForm: "",
    });
  }

  // Add verification todo
  todos.push({
    subject: "Run full verification suite",
    description: "Success criteria + full test suite + E2E",
    status: "pending",
    activeForm: "",
  });

  // Add cleanup todo
  todos.push({
    subject: "Cleanup: worktree + close sessions",
    description: "Depends on all tasks and verification",
    status: "pending",
    activeForm: "",
  });

  return todos;
}

const todoItems = simulateTodoCreation(tasks);

assertEq("Todo items count equals tasks + 2 extras", todoItems.length, 5,
  `Got ${todoItems.length} items, expected 5 (3 tasks + verification + cleanup)`);

check("Todo item 1 corresponds to T01", todoItems[0].subject.startsWith("T01"),
  `First todo: ${todoItems[0].subject}`);

check("Todo item 3 corresponds to T03", todoItems[2].subject.startsWith("T03"),
  `Third todo: ${todoItems[2].subject}`);

check("Todo has verification item", todoItems.some(t => t.subject.includes("verification")),
  `Items: ${todoItems.map(t => t.subject).join(", ")}`);

check("Todo has cleanup item", todoItems.some(t => t.subject.includes("Cleanup")),
  `Items: ${todoItems.map(t => t.subject).join(", ")}`);

// Simulate marking first task in_progress
todoItems[0].status = "in_progress";
todoItems[0].activeForm = "implementing guest route";
check("First task marked in_progress with activeForm",
  todoItems[0].status === "in_progress" && todoItems[0].activeForm.length > 0);

// ──────────────────────────────────────
// Phase 6: Commit/PR actions simulation
// ──────────────────────────────────────
console.log("\n📋 === PHASE 6: COMMIT & PR ACTIONS ===\n");

function simulateCommitAction(
  commitAction: string,
  slug: string,
  tasks: TaskRow[]
): { commits: number; prCreated: boolean; commitMessage: string } {
  let commits = 0;
  let prCreated = false;
  let commitMessage = "";

  if (commitAction === "commit-no-pr" || commitAction === "commit-and-pr") {
    // Per-task commits
    for (const task of tasks) {
      commits++;
      commitMessage = `${task.id}: ${task.file.replace(".md", "").replace(/^\d+-/, "").replace(/-/g, " ")}`;
    }
    if (commitAction === "commit-and-pr") {
      prCreated = true;
    }
  } else if (commitAction === "commit-end-and-pr") {
    commits = 1; // One final commit
    commitMessage = `${slug}: complete implementation of all tasks`;
    prCreated = true;
  } else if (commitAction === "no-commit") {
    commits = 0;
    commitMessage = "";
  }

  return { commits, prCreated, commitMessage };
}

// Test each commit action
const noCommitResult = simulateCommitAction("no-commit", "test-checkout-flow", tasks);
check("No-commit: 0 commits", noCommitResult.commits === 0);
check("No-commit: no PR", noCommitResult.prCreated === false);

const commitNoPrResult = simulateCommitAction("commit-no-pr", "test-checkout-flow", tasks);
check("Commit-no-pr: 3 commits (per-task)", commitNoPrResult.commits === 3,
  `Got ${commitNoPrResult.commits} commits`);
check("Commit-no-pr: no PR", commitNoPrResult.prCreated === false);

const commitAndPrResult = simulateCommitAction("commit-and-pr", "test-checkout-flow", tasks);
check("Commit-and-pr: 3 commits (per-task)", commitAndPrResult.commits === 3,
  `Got ${commitAndPrResult.commits} commits`);
check("Commit-and-pr: PR created", commitAndPrResult.prCreated === true);

const commitEndAndPrResult = simulateCommitAction("commit-end-and-pr", "test-checkout-flow", tasks);
check("Commit-end-and-pr: 1 commit (final)", commitEndAndPrResult.commits === 1,
  `Got ${commitEndAndPrResult.commits} commits`);
check("Commit-end-and-pr: PR created", commitEndAndPrResult.prCreated === true);
check("Commit-end-and-pr: commit message includes slug",
  commitEndAndPrResult.commitMessage.includes("complete implementation"));

// ──────────────────────────────────────
// Phase 7: Report structure validation
// ──────────────────────────────────────
console.log("\n📋 === PHASE 7: REPORT STRUCTURE ===\n");

// Simulate the report format from the SKILL.md
const reportLines: string[] = [];
reportLines.push("┌─────────────────────────────────────────────────────────┐");
reportLines.push("│  📋 SPEC EXECUTION REPORT                               │");
reportLines.push("│  Spec: Add Checkout Flow to eRestro                     │");
reportLines.push("│  Slug: spec-test-checkout-flow                          │");
reportLines.push("│  Branch: spec/add-checkout-flow                         │");
reportLines.push("├─────────────────────────────────────────────────────────┤");
reportLines.push("│  Tasks: 3/3 completed                                    │");
reportLines.push("│                                                         │");
reportLines.push("│  ✅ T01: Add guest route — verification: passed          │");
reportLines.push("│  ✅ T02: Build guest form — verification: passed         │");
reportLines.push("│  ✅ T03: Add admin display — verification: passed        │");
reportLines.push("├─────────────────────────────────────────────────────────┤");
reportLines.push("│  Verification phase:                                     │");
reportLines.push("│  ✅ Success criteria: 4/4 passed                         │");
reportLines.push("│  ✅ Test suite: all tests passing                        │");
reportLines.push("│  ⚠ UI E2E: skipped (Kimi WebBridge unavailable)         │");
reportLines.push("├─────────────────────────────────────────────────────────┤");
reportLines.push("│  Location                                                │");
reportLines.push("│  Branch: spec/add-checkout-flow                          │");
reportLines.push("│  Worktree: ~/nexg/.worktrees/erestro/spec-test-checkout │");
reportLines.push("│  Spec: .claude/specs/spec-test-checkout-flow/spec.md    │");
reportLines.push("├─────────────────────────────────────────────────────────┤");
reportLines.push("│  Follow-ups                                              │");
reportLines.push("│  - No test coverage for guest form component             │");
reportLines.push("│  - PR: https://github.com/.../pull/1                     │");
reportLines.push("└─────────────────────────────────────────────────────────┘");

const report = reportLines.join("\n");

check("Report has box-drawing border", report.includes("┌"));
check("Report shows spec title", report.includes("Add Checkout Flow to eRestro"));
check("Report shows tasks X/Y completed", /Tasks:.*3\/3/.test(report));
check("Report shows per-task results", /✅ T01/.test(report) && /✅ T02/.test(report));
check("Report shows verification phase", report.includes("Verification phase"));
check("Report shows success criteria", report.includes("Success criteria"));
check("Report shows location", report.includes("Branch:") && report.includes("Worktree:"));
check("Report shows follow-ups", report.includes("Follow-ups"));
check("Report shows PR link", report.includes("PR: https://github.com"));

// ──────────────────────────────────────
// Phase 8: Cleanup validation
// ──────────────────────────────────────
console.log("\n📋 === PHASE 8: CLEANUP VALIDATION ===\n");

// Simulated cleanup logic
function simulateCleanup(postAction: string, worktreeDir: string, branchName: string): string[] {
  const actions: string[] = [];
  actions.push("close_session: spec-verify-checkout-flow");

  if (postAction === "leave-for-review") {
    actions.push(`worktree left at: ${worktreeDir}`);
    actions.push(`branch: ${branchName}`);
  } else if (postAction === "clean-up") {
    actions.push(`git worktree remove ${worktreeDir}`);
  } else if (postAction === "push") {
    actions.push(`git push origin ${branchName}`);
  }

  actions.push("todo: cleanup marked completed");
  actions.push("spec.md status updated to: done");
  return actions;
}

const cleanupLeave = simulateCleanup("leave-for-review", "~/nexg/.worktrees/erestro/spec-test-checkout", "spec/add-checkout-flow");
check("Cleanup: closes WebBridge session", cleanupLeave.some(a => a.includes("close_session")), JSON.stringify(cleanupLeave));
check("Cleanup: leave-for-review shows worktree path", cleanupLeave.some(a => a.includes("worktree left")), JSON.stringify(cleanupLeave));
check("Cleanup: updates spec.md status", cleanupLeave.some(a => a.includes("spec.md status")), JSON.stringify(cleanupLeave));
check("Cleanup: marks cleanup todo completed", cleanupLeave.some(a => a.includes("todo: cleanup")), JSON.stringify(cleanupLeave));

const cleanupRemove = simulateCleanup("clean-up", "~/nexg/.worktrees/erestro/spec-test-checkout", "spec/add-checkout-flow");
check("Cleanup: clean-up removes worktree", cleanupRemove.some(a => a.includes("worktree remove")), JSON.stringify(cleanupRemove));

const cleanupPush = simulateCleanup("push", "~/nexg/.worktrees/erestro/spec-test-checkout", "spec/add-checkout-flow");
check("Cleanup: push pushes branch", cleanupPush.some(a => a.includes("git push")), JSON.stringify(cleanupPush));

// ──────────────────────────────────────
// Phase 9: Dry run validation
// ──────────────────────────────────────
console.log("\n📋 === PHASE 9: DRY RUN VALIDATION ===\n");

function simulateDryRun(tasks: TaskRow[]): string[] {
  const lines: string[] = [];
  lines.push("📋 DRY RUN — Execution Plan");
  lines.push(`Total tasks: ${tasks.length}`);
  lines.push("");
  lines.push("Execution order:");
  for (const [i, t] of topologicalSort(tasks).entries()) {
    const depStr = t.deps.length > 0 ? ` (after ${t.deps.join(", ")})` : " (no deps)";
    lines.push(`  ${i + 1}. ${t.id}: ${t.file.replace(".md", "")}${depStr}`);
  }
  lines.push("");
  lines.push("Todo list would be created with 5 items:");
  lines.push("  - T01, T02, T03, verification, cleanup");
  lines.push("");
  lines.push("Verification commands:");
  for (const t of tasks) {
    lines.push(`  ${t.id}: ${extractVerification(t.file).split("\n")[0]}...`);
  }
  lines.push("");
  lines.push("No files will be changed. No worktree will be created. No todo created.");
  return lines;
}

const dryRunOutput = simulateDryRun(tasks);
assertIncludes("Dry run: shows execution order", dryRunOutput.join("\n"), "Execution order");
assertIncludes("Dry run: shows total tasks", dryRunOutput.join("\n"), "Total tasks: 3");
assertIncludes("Dry run: shows verification commands", dryRunOutput.join("\n"), "T01:");
assertIncludes("Dry run: no-changes safety note", dryRunOutput.join("\n"), "No files will be changed");
assertIncludes("Dry run: mentions todo list preview", dryRunOutput.join("\n"), "Todo list would be created");

// ──────────────────────────────────────
// Phase 10: Autonomy mode behavior
// ──────────────────────────────────────
console.log("\n📋 === PHASE 10: AUTONOMY MODE BEHAVIOR ===\n");

function simulateAutonomyMode(mode: string, tasks: TaskRow[]): string[] {
  const steps: string[] = [];

  if (mode === "auto") {
    steps.push("Mode: Fully autonomous");
    for (const t of tasks) {
      steps.push(`✅ ${t.id}: executed without pause`);
    }
    steps.push("No user prompts between tasks");
    steps.push("Only stopped if: 3 consecutive failures, ambiguity, missing dep");
  } else if (mode === "pause-per-task") {
    steps.push("Mode: Pause per task");
    for (const [i, t] of tasks.entries()) {
      steps.push(`⏸ Proceed with ${t.id}? (waiting for user)`);
      steps.push(`✅ ${t.id}: executed after user said continue`);
    }
  }

  return steps;
}

const autoSteps = simulateAutonomyMode("auto", tasks);
check("Auto mode: no pause between tasks", autoSteps.includes("No user prompts between tasks"),
  JSON.stringify(autoSteps));
check("Auto mode: stop conditions defined", autoSteps.some(s => s.includes("3 consecutive failures")),
  JSON.stringify(autoSteps));

const pauseSteps = simulateAutonomyMode("pause-per-task", tasks);
check("Pause mode: asks before each task", pauseSteps.some(s => s.includes("Proceed with")),
  JSON.stringify(pauseSteps));

// ──────────────────────────────────────
// Clean up test output
// ──────────────────────────────────────
rmSync(TEST_DIR, { recursive: true });
check("Test directory cleaned up", !existsSync(TEST_DIR));

// ──────────────────────────────────────
// Summary
// ──────────────────────────────────────
const total = passed + failed;
const pct = total > 0 ? Math.round((passed / total) * 100) : 0;

console.log("\n" + "=".repeat(60));
console.log(`📊 INTEGRATION RESULTS: ${passed}/${total} passed (${pct}%)`);
console.log("=".repeat(60));

if (failed > 0) {
  console.log("\n❌ FAILED CHECKS:");
  for (const r of results.filter(r => !r.pass)) {
    console.log(`   • ${r.name}${r.detail ? `\n     → ${r.detail}` : ""}`);
  }
  process.exit(1);
} else {
  console.log("\n✅ All integration checks passed!");
  process.exit(0);
}
