---
name: spec-executor
description: "Execute a spec by reading spec.md and tasks/ from .claude/specs/spec-<slug>/, setting up a clean worktree+branch, asking ALL pre-flight clarifying questions in a single shot (including commit/PR and autonomy mode), creating a mandatory todo list, running each task in dependency order with verification (including Kimi WebBridge browser testing), and cleaning up. Use after a spec has been written and approved."
---

# Spec Executor

Execute a structured spec end-to-end. Given a path to `.claude/specs/spec-<slug>/`, this skill:

1. **Asks ALL pre-flight questions in one shot** — branch strategy, task scope, commit/PR action, autonomy mode, post-exec action — batched into a single `ask_user_question` call
2. **Creates a mandatory todo list** — uses the `todo` tool to track every task
3. **Sets up a clean workspace** — git worktree + branch for isolation
4. **Runs each task in dependency order** — implement, verify, commit (tracked via `todo` tool)
5. **Tests via browser** — uses Kimi WebBridge for UI verification when applicable
6. **Validates** — runs the spec's success criteria, full test suite, E2E checks
7. **Cleans up** — closes browser sessions, removes worktree (or leaves for review)
8. **Reports** — per-task summary with verification results

---

## When to Use

Execute a spec when **all** of these are true:

| Condition | Check |
|-----------|-------|
| A spec exists at `.claude/specs/spec-<slug>/spec.md` | ☐ |
| The spec has been **approved** (Status is `active` or user says go ahead) | ☐ |
| The spec has at least one task with a clear implementation path | ☐ |

**Trigger phrases**: "execute the spec", "run the spec", "implement the spec",
"start working on the spec", "do the tasks", or when the user explicitly
approves a spec and says to begin.

**Don't use** when: the spec is in draft and hasn't been approved, or the
tasks need further discussion before implementation.

---

## Related Skills

This executor is part of a skills pipeline. These companion skills are
defined in the same skills library:

| Skill | When to use |
|-------|-------------|
| **spec-creator** | Before this skill — write and approve the spec first |
| **subagent-driven-development** | During execution — dispatch per-task subagents with isolated context and review. Preferred for specs with 3+ independent tasks. |
| **spec-finish** | After this skill — verify tests, present merge/PR/keep/discard options |

---

## Pre-Flight Phase — Single Shot

Do not skip this phase. Before any file is changed or any command is run,
ask the user ALL questions in a **single** `ask_user_question` call. Never
ask in free-form text. Never ask questions one-by-one. One call, one batch.

The questions below are the **5 mandatory decisions**. Present them together:

### Question 1: Branch strategy

How should the work be isolated?

| Option | Label | Description |
|--------|-------|-------------|
| **Worktree + new branch** (Recommended) | `worktree-new-branch` | Create a git worktree at `~/nexg/.worktrees/<repo>/spec-<slug>` with a new branch `spec/<slug>`. Full isolation — current checkout stays untouched. |
| **New branch in current checkout** | `new-branch-in-place` | Create a new branch `spec/<slug>` in the current repo without a worktree. Faster but no isolation. |
| **Same branch, no new branch** | `same-branch` | Work directly on the current branch. Only for trivial specs. Commits interleave with existing work. |

### Question 2: Task scope

Which tasks should be executed?

| Option | Label | Description |
|--------|-------|-------------|
| **All tasks** (Recommended) | `all-tasks` | Execute every task in dependency order (T01, T02, ...). |
| **From a specific task onward** | `from-task` | Start from a specific task (e.g., T03) and execute remaining tasks. Use when earlier tasks are already done. |
| **Specific tasks only** | `specific-tasks` | Execute only the named tasks (e.g., T01, T03). Dependencies are still resolved — depended-on tasks run first if not already done. |

### Question 3: Auto-commit & Pull Request action

What to do with changes after each task and after all tasks complete?

| Option | Label | Description |
|--------|-------|-------------|
| **Auto-commit per task, no PR** (Recommended) | `commit-no-pr` | Each task is committed to the branch automatically after verification passes. No pull request is created. Branch remains for manual review/merge. |
| **Auto-commit per task + raise PR** | `commit-and-pr` | Each task is committed automatically. After all tasks complete, a PR is created on GitHub (via `gh pr create`) targeting the base branch. |
| **No auto-commit, no PR** | `no-commit` | Changes are left unstaged/uncommitted. No PR. User handles commits manually. |
| **Commit once at end + raise PR** | `commit-end-and-pr` | No per-task commits. All changes committed in one shot at the end, then a PR is created. |

### Question 4: Autonomy mode

How much should the executor pause and ask vs. run autonomously?

| Option | Label | Description |
|--------|-------|-------------|
| **Fully autonomous** (Recommended) | `auto` | Execute all tasks without pausing. Only stop on failure (3 retries exhausted) or all tasks complete. Do NOT ask for permission between tasks. Only ask if something unexpected blocks you (ambiguous spec, new info, external dependency). Progress is reported as tasks complete. |
| **Pause before each task** | `pause-per-task` | After each task completes (or fails), pause and show a summary. Wait for user to say "continue" before the next task. Use when user wants tight oversight. |

### Question 5: Post-execution action

What to do with the workspace after execution finishes?

| Option | Label | Description |
|--------|-------|-------------|
| **Show summary, leave worktree for review** (Recommended) | `leave-for-review` | Keep the worktree and branch. User can inspect, test, and merge manually. |
| **Show summary, clean up worktree** | `clean-up` | Remove the worktree after showing the summary. Branch remains in the parent repo. |
| **Show summary, push branch** | `push` | Push the branch to the remote. Only if the repo has a remote and the user approves the push. |

### Decision record

Right after the user answers the single batch, record the decisions:

```
BRANCH_STRATEGY=<worktree-new-branch|new-branch-in-place|same-branch>
TASK_SCOPE=<all|from-T03|T01,T03>
COMMIT_ACTION=<commit-no-pr|commit-and-pr|no-commit|commit-end-and-pr>
AUTONOMY_MODE=<auto|pause-per-task>
POST_ACTION=<leave-for-review|clean-up|push>
```

These decisions are locked for the entire execution. Do not re-ask mid-execution
unless the user explicitly changes their mind.

---

## Phase 1: Create Mandatory Todo List

**This phase is mandatory. Never skip it.**

After the pre-flight questions are answered, immediately create a todo list
using the `todo` tool. One todo item per spec task, in execution order:

```yaml
# For each task T01, T02, ... in resolved execution order:
todo(action="create", 
     subject="T01: <task title from spec>", 
     description="Refs: spec.md §3.1, Files: file1.ts, file2.ts",
     owner="spec-executor",
     activeForm="<present-continuous description>")
```

**Todo list structure:**

| Task | Subject pattern | ActiveForm |
|------|----------------|------------|
| T01 | `T01: <title>` | e.g. `implementing guest route` |
| T02 | `T02: <title>` | e.g. `building guest form` |
| ... | ... | ... |

**Verification & cleanup tasks** (add these as separate todo items):

```yaml
todo(action="create",
     subject="Run full verification suite",
     description="Success criteria + full test suite + E2E",
     blockedBy=[T01.id, T02.id, ...])

todo(action="create",
     subject="Cleanup: worktree + close sessions",
     description="Depends on all tasks and verification")
```

**Mark the first task `in_progress` immediately** after creating the list:

```yaml
todo(action="update", id=<T01.id>, status="in_progress")
```

The todo list is the **source of truth** for tracking progress. Update it
after each task completes. The progress ledger in `progress.md` is the
durable backup.

---

## Setup Phase

### 1. Validate spec structure

```shell
# Check spec.md exists
test -f "<spec-dir>/spec.md" && echo "spec.md: OK" || echo "spec.md: MISSING"

# Check tasks directory exists
test -d "<spec-dir>/tasks" && echo "tasks/: OK" || echo "tasks/: MISSING"

# Count task files
ls "<spec-dir>/tasks/"*.md 2>/dev/null | wc -l
```

If spec.md is missing, STOP and report. If tasks/ is empty, the spec has no
executable work — STOP and report.

### 2. Parse the spec

Read `spec.md` and extract:

- **Title** (first `# ` heading)
- **Status** (from metadata)
- **Task table** from §11 (Tasks section) — parse the markdown table to get:
  - Task ID (T01, T02, ...)
  - Task file name (`01-task-name.md`)
  - Priority (P0, P1, P2)
  - Effort (XS, S, M, L, XL)
  - Dependencies (comma-separated task IDs or "None")
  - Parallel group (optional, letter like A, B)
- **Success criteria** from §1a
- **Rollback strategy** from §8

Use `ctx_read` or `shell(grep)` to extract the task table. The task table
is the source of truth for execution order.

### 3. Resolve execution order

Build a dependency graph from the task table and sort **topologically**:

```
Algorithm:
1. Collect all tasks and their dependencies
2. Tasks with no dependencies are ready immediately
3. After a task completes, remove it from the dependency list
   of all tasks that depend on it
4. Repeat until all tasks are done
5. If a dependency cycle is detected → STOP, report to user
```

The dependency column format from the spec template:
```
| T01 | `01-task-name.md` | P0 | S | None | — |
| T02 | `02-task-name.md` | P1 | M | T01 | — |
| T03 | `03-task-name.md` | P1 | L | None | A |
| T04 | `04-task-name.md` | P2 | XS | T02, T03 | — |
```

Parse with: `grep '| T' <spec-dir>/spec.md | tail -n +3` (skip table header).

For parallel groups (same letter in Parallel group column), tasks CAN be
executed simultaneously. For v1, execute them sequentially in dependency
order — no parallelism.

### 4. Set up worktree (if applicable)

**If BRANCH_STRATEGY = worktree-new-branch:**

```shell
# Determine repo root and repo name
REPO_ROOT=$(git rev-parse --show-toplevel)
REPO_NAME=$(basename "$REPO_ROOT")
WORKTREE_DIR="$HOME/nexg/.worktrees/$REPO_NAME/spec-<slug>"
BRANCH_NAME="spec/<slug>"

# Check if worktree already exists
if [ -d "$WORKTREE_DIR" ]; then
  echo "Worktree already exists at $WORKTREE_DIR"
  echo "Options: use existing, or delete and recreate"
  # Ask user via single question: "Worktree exists — reuse or recreate?"
  # For autonomous mode: reuse if it has the right branch, else fail
fi

# Create worktree + branch
git worktree add -b "$BRANCH_NAME" "$WORKTREE_DIR" HEAD

# Verify
cd "$WORKTREE_DIR"
git status
echo "Working in: $WORKTREE_DIR"
echo "Branch: $(git branch --show-current)"
```

**If BRANCH_STRATEGY = new-branch-in-place:**

```shell
REPO_ROOT=$(git rev-parse --show-toplevel)
BRANCH_NAME="spec/<slug>"

# Create branch from current state
git checkout -b "$BRANCH_NAME"

# Verify
git status
echo "Branch: $(git branch --show-current)"
```

**If BRANCH_STRATEGY = same-branch:**

```shell
REPO_ROOT=$(git rev-parse --show-toplevel)
echo "Branch: $(git branch --show-current)"
echo "⚠ Working on existing branch — no isolation."
```

### 5. Check Kimi WebBridge health (if UI testing may be needed)

Only if the spec involves UI changes (a component, page, form, or visual element):

```shell
~/.kimi-webbridge/bin/kimi-webbridge status
```

Expected: `{"running": true, "extension_connected": true, ...}`.

If not healthy, follow `~/.pi/agent/skills/kimi-webbridge/references/operations.md`
to diagnose. If it can't be brought online, note this in the final report —
UI verification will be skipped.

---

## Execution Phase

### Execution mode decision

Based on the plan's task structure, choose the appropriate execution mode:

| If tasks are... | Use mode | Benefit |
|----------------|----------|---------|
| **Mostly independent** (few cross-task dependencies) | `subagent-driven-development` | Fresh subagent per task, isolated context, per-task review, faster |
| **Tightly coupled** (each task builds directly on the prior one's internals) | `inline-execution` (below) | No handoff overhead, shared context between tasks |
| **Single task** (1-3 files) | `inline-execution` | Overhead of subagent dispatch not worth it |

**If AUTONOMY_MODE = pause-per-task:**
Before starting each task, show a brief summary of what's next and wait for
user confirmation via `ask_user_question`:
```
Starting T02: <title>
  Dependencies: T01 ✅ done
  Effort: M
  Files: src/file.ts, src/other.ts
  Verification: curl http://...

Proceed with T02?
```

**If AUTONOMY_MODE = auto:**
Do NOT pause between tasks. Execute all tasks in order. Only stop on:
- 3 consecutive verification failures on the same task
- Task has unresolved ambiguity (spec doesn't specify something critical)
- External dependency is missing or broken (no dev server, API key missing)
- User interrupts you

**If using subagent-driven-development:**
1. Read the subagent-driven-development skill
2. Follow its process: fresh subagent per task + task reviewer per task
3. The executor (this session) handles coordination, todo list updates, ledger updates, and verification
4. Return here for the Verification Phase after all tasks complete

**If using inline-execution:**
Follow the per-task workflow below. Each task runs in this session.

### Per-task workflow (inline execution)

For each task in topological order:

```
1. 🎯 Mark todo as in_progress
   todo(action="update", id=<task-id>, status="in_progress", activeForm="implementing <title>")

2. 📖 READ the task file from tasks/<task-file>
   ctx_read <spec-dir>/tasks/<task-file>

3. 🛠 IMPLEMENT the changes per the task's "How" section
   Use edit/write/create as needed. Follow the spec's approach exactly.
   If the spec leaves ambiguity, make a reasonable decision and note it.

4. ✅ RUN the task's verification command
   From the task's "## Verification" section. Run the exact command.
   Expected: exit code 0.

   If verification fails:
     - Diagnose the failure (check stderr, logs)
     - Fix the issue
     - Re-run verification
     - Max 3 attempts
     - On 3rd failure: STOP, update todo to blocked, surface to user

5. 💾 COMMIT (based on COMMIT_ACTION)
   If COMMIT_ACTION = commit-no-pr or commit-and-pr:
     git add -A
     git commit -m "T<id>: <short title>

     Task: <task-file>
     Verification: <result>
     Ref: <spec-slug>"

   If COMMIT_ACTION = no-commit or commit-end-and-pr:
     Leave changes uncommitted. Track them in the progress ledger.

6. 📝 Update todo
   todo(action="update", id=<task-id>, status="completed")
   Also update progress.md ledger with commit SHAs

7. 🔄 Update spec.md Status to record progress
   If a task failed: spec.md stays at "active" (partial)
   If task passed: increment completed counter
```

| Failure scenario | Action |
|-----------------|--------|
| **Verification command fails (exit code ≠ 0)** | Check stderr, diagnose root cause, fix and retry. If the verification command itself is wrong (typo, wrong path), fix the command and retry. |
| **File edit fails** | Confirm the file path exists and is writable. Check for unexpected content changes since the spec was written. |
| **Implementation produces wrong behavior** | Read the task's Edge cases section — test each one. If behavior doesn't match, adjust implementation. |
| **Kimi WebBridge returns errors** | Re-check daemon status (`~/.kimi-webbridge/bin/kimi-webbridge status`). If unhealthy, skip UI testing for this task. |
| **Git commit fails (merge conflict, dirty tree)** | Do NOT force. Abort the commit, show the conflict, report to user. |

### Handling verification that is a procedure (not a command)

Some tasks have verification as a multi-step procedure:

```
## Verification

1. Set cookie to 29 min ago
2. Confirm toast appears within 30s
3. Set cookie to 31 min ago
4. Confirm modal appears
```

In this case, execute each step manually. If the procedure says "confirm X
appears" and it's a UI element, use Kimi WebBridge to check.

### After 3 consecutive failures

```
❌ T01: <task title> — 3 consecutive failures
   Attempt 1: Verification 'curl ...' failed with exit code 1 — file not found
   Fix: Created directory src/lib/auth/
   Attempt 2: Verification 'curl ...' failed with exit code 7 — connection refused
   Fix: Started dev server
   Attempt 3: Verification 'curl ...' failed — cookie missing in response
   Recommendation: Check middleware.ts — the cookie write may not be executing

   → STOPPING. Cannot proceed without user input.
```

Do NOT continue to the next task. STOP and surface to the user.

---

## Final Commit & PR Actions

After ALL tasks complete, handle the COMMIT_ACTION and PR creation:

### If COMMIT_ACTION = commit-end-and-pr
```shell
git add -A
git commit -m "<slug>: complete implementation of all tasks"
```

### If COMMIT_ACTION = commit-and-pr or commit-end-and-pr
```shell
# Create PR via GitHub CLI
gh pr create \
  --title "<spec title>" \
  --body "## Summary

Implements spec: \`<slug>\`

## Tasks

- T01: ...
- T02: ...

## Verification

- ✅ Success criteria: all passed
- ✅ Test suite: all passing
- ✅ UI E2E: verified

Closes #<issue> (if applicable)" \
  --base main \
  --head <BRANCH_NAME>
```

If `gh` is not authenticated or the repo has no remote, skip PR creation and
show the user the commands to create one manually.

---

## Verification Phase (Full Suite)

After ALL tasks complete, run the spec's full verification:

### 1. Run success criteria checks (§1a of spec.md)

For each criterion in the spec's §1a (Success Criteria), verify it:

```shell
# Example: check disk usage stays below 80%
# Each criterion needs a specific check
```

For criteria that are automated commands, run them exactly as written.
For criteria that are behavioral (e.g., "User sees a toast"), use Kimi
WebBridge to validate.

### 2. Run the project's test suite

```shell
# Attempt common test commands — use the first one that works
# Try in order:
cd <worktree-or-repo>
bun run test 2>/dev/null || bun test 2>/dev/null || \
npm test 2>/dev/null || npx vitest run 2>/dev/null || \
echo "No test runner found — check package.json"
```

Run the full suite. If tests were already passing before this spec, all
existing tests must still pass (no regressions). If tests fail:

1. Check if the failure is in the new code or existing code
2. If existing code: it was already broken — note this in the report
3. If new code: fix the failing test
4. If no test exists for the new feature: note this as a follow-up

### 3. Kimi WebBridge E2E walkthrough (if UI changes)

For UI-related specs, do a browser-based end-to-end walkthrough:

```shell
# Pre-flight: confirm daemon is healthy
~/.kimi-webbridge/bin/kimi-webbridge status
```

Then navigate through the key user flows that were changed:

1. **Navigate** to the app's URL (local dev server or staging)
2. **Snapshot** the initial state
3. **Click/Fill** to interact with the changed UI
4. **Snapshot** after interaction to verify the change works
5. **Network tool** to confirm API calls if applicable
6. **Screenshot** for evidence

Use a single Kimi WebBridge session named `spec-verify-<slug>`.

---

## Cleanup Phase

### 1. Close Kimi WebBridge sessions

```shell
# Close the verification session
curl -s -X POST http://127.0.0.1:10086/command \
  -H 'Content-Type: application/json' \
  -d '{"action":"close_session","args":{},"session":"spec-verify-<slug>"}'
```

### 2. Handle worktree (based on POST_ACTION)

**If POST_ACTION = leave-for-review:**

```shell
echo "Worktree left at: <WORKTREE_DIR>"
echo "Branch: <BRANCH_NAME>"
echo "To clean up later:"
echo "  git -C <WORKTREE_DIR> add -A && git -C <WORKTREE_DIR> commit -m 'final'"
echo "  git worktree remove <WORKTREE_DIR>"
```

**If POST_ACTION = clean-up:**

```shell
# Stage any uncommitted changes
cd <WORKTREE_DIR>
git add -A
git status  # Show what would be committed
echo "Uncommitted changes shown above — committing..."
git commit -m "<slug>: final changes" 2>/dev/null || true

# Remove worktree
cd "$REPO_ROOT"
git worktree remove <WORKTREE_DIR>

# If the branch was created only for this worktree, ask before deleting
# (Leave the branch — it can be deleted after merge/review)
```

**If POST_ACTION = push:**

```shell
cd <WORKTREE_DIR> 2>/dev/null || cd "$REPO_ROOT"
git push origin <BRANCH_NAME>
echo "Branch pushed: <BRANCH_NAME>"
echo "Create PR: <remote-url>/pull/new/<BRANCH_NAME>"
```

### 3. Mark cleanup todo as completed

```yaml
todo(action="update", id=<cleanup-todo-id>, status="completed")
```

### 4. Update spec.md status

```shell
# In the spec file (original, not worktree copy), update Status:
# If all tasks done → "active" (or "done" if no verification remaining)
# spec.md is at the original location, not in worktree
```

---

## Reporting

After execution completes (successfully or with failures), deliver a
structured report:

```
┌─────────────────────────────────────────────────────────┐
│  📋 SPEC EXECUTION REPORT                               │
│  Spec: <Title>                                          │
│  Slug: <slug>                                           │
│  Branch: <BRANCH_NAME>                                  │
│  Worktree: <WORKTREE_DIR> (or "in-place")               │
├─────────────────────────────────────────────────────────┤
│  Tasks: X/Y completed                                    │
│                                                         │
│  ✅ T01: <title> — verification: passed                  │
│  ✅ T02: <title> — verification: passed                  │
│  ❌ T03: <title> — FAILED (3 attempts, see above)        │
│                                                         │
├─────────────────────────────────────────────────────────┤
│  Verification phase:                                     │
│  ✅ Success criteria: 4/5 passed                         │
│     - Criterion 1: ✅                                    │
│     - Criterion 2: ✅                                    │
│     - Criterion 3: ⚠ Could not verify (no dev server)   │
│  ✅ Test suite: all tests passing                        │
│  ✅ UI E2E: walked through main flow, screenshots taken  │
│                                                         │
├─────────────────────────────────────────────────────────┤
│  Location                                                │
│  Branch: <BRANCH_NAME>                                   │
│  Worktree: <WORKTREE_DIR>                                │
│  Spec: <spec-dir>/spec.md                                │
│                                                         │
├─────────────────────────────────────────────────────────┤
│  Follow-ups                                              │
│  - T03 needs manual investigation                        │
│  - No test coverage for the new timeout component         │
│  - Kimi WebBridge was unavailable during verification     │
│  - PR: https://github.com/.../pull/<num> (if created)    │
└─────────────────────────────────────────────────────────┘
```

### Update spec status

After delivery, if all tasks completed successfully:
- Set `Status: active` in `spec.md` (if more verification remains)
- Set `Status: done` in `spec.md` (if fully complete)

If some tasks failed:
- Set `Status: active` (work is partial)
- Mark completed tasks in the task table

---

## Dry Run Mode

If the user asks for a "dry run" or "preview" before execution:

1. Parse the spec and show the execution plan (task order, dependency graph)
2. Show what worktree/branch would be created
3. List each task's verification command
4. Show what the todo list would look like
5. Do NOT create worktree, do NOT change any files, do NOT create todo
6. Ask: "This is what will happen — proceed?"

---

## Safety Rules

These rules are not optional:

| Rule | Why |
|------|-----|
| **Never skip the pre-flight questions** | User must decide branch strategy, scope, commit/PR action, autonomy mode, and post-exec action upfront. Batch them in ONE call. |
| **Never skip the todo list creation** | The todo list is the mandatory progress tracker. Without it, progress can't be resumed after compaction. |
| **Never commit on main/master branch** | Always use a feature branch (`spec/<slug>`) |
| **Never force-push** | `git push --force` is forbidden unless explicitly approved |
| **Never run destructive git commands** | No `git reset --hard`, `git clean -fd`, `git branch -D` without explicit approval |
| **Never modify the spec.md in the worktree** | The spec is the source of truth — keep it pristine. Only update Status in the ORIGINAL spec.md (not worktree copy) |
| **Never leave Kimi WebBridge sessions open** | Always close sessions after verification is complete |
| **Never ignore a verification failure** | If verification fails and you can't fix it in 3 attempts, STOP |
| **Always run the full test suite before reporting done** | Partial verification is not "done" |
| **Always emerge on the worktree branch** | After setup, all work happens inside the worktree. The original checkout stays untouched. |

---

## Progress Ledger (Durable State)

The executor's in-memory state is lost on context compaction or `/clear`.
The progress ledger provides a durable record that survives both. The todo
list (created in Phase 1) is the primary tracker; this ledger is the backup.

**Format (append-only, stored alongside the spec):**

```
<spec-dir>/progress.md
```

**Content:**

```markdown
# Progress: <spec-title>

## Ledger

| # | Task | Status | Commits | Verification |
|---|------|--------|---------|--------------|
| T01 | Add guest route | ✅ done | abc123..def456 | curl test: passed |
| T02 | Build guest form | ✅ done | def456..ghi789 | UI test: passed |
| T03 | Admin display | ❌ failed (3 attempts) | — | See notes below |

## Commit SHAs

- T01: `abc1234` — initial implementation
- T01: `def4567` — fix after review
- T02: `ghi7890` — implementation

## Notes

- T03 failed: Kimi WebBridge session was unavailable during UI verification
- Full suite: 42/42 passing before T03 attempt
```

**Rules:**

1. **Write after each task completes** — before starting the next task, append to `progress.md`
2. **Record commit SHAs** — use `git rev-parse HEAD` to capture the tip commit after each task
3. **Read on resume** — if this session is resuming after compaction, read `progress.md` and the todo list to determine which tasks still need execution
4. **Don't re-execute completed tasks** — a task is complete if its ledger entry shows ✅ done
5. **Don't trust memory over the ledger** — if your context says "T01 is done" but the ledger says otherwise, trust the ledger

**Resume logic:**

```python
# Pseudocode for resume after compaction
spec = read_json("<spec-dir>/spec.md")
ledger = read_markdown_table("<spec-dir>/progress.md", "Ledger")

tasks = parse_tasks(spec)
completed = {row["#"] for row in ledger if row["Status"] == "✅ done"}

to_execute = [t for t in topological_sort(tasks) if t.id not in completed]

if len(to_execute) < len(tasks):
    print(f"Resuming: {len(tasks) - len(to_execute)}/{len(tasks)} tasks already complete")
    print(f"Will execute: {[t.id for t in to_execute]}")
```

## Model Selection Guidance

Different phases and tasks benefit from different model tiers. Using the
right model for each job saves cost without sacrificing quality.

| Phase / Task type | Recommended model | Why |
|-------------------|-------------------|-----|
| **Mechanical implementation** (1-2 files, clear spec, complete code in plan) | Fast/cheap (e.g. deepseek-v4-flash) | Transcription + testing — minimal judgment needed |
| **Standard implementation** (3-5 files, integration concerns) | Mid-tier | Needs pattern matching across files |
| **Complex implementation** (new architecture, cross-cutting change) | Most capable | Design judgment, broad codebase understanding |
| **Task review / code review** | Mid-tier to capable (scale with diff size) | Judgment on quality, not just correctness |
| **Spec writing** | Most capable | Context synthesis, design decisions, clarity |
| **Bug fix (mechanical)** | Fast/cheap | Narrow scope, clear expected outcome |
| **Bug fix (investigation)** | Most capable | Root cause analysis needs broad context |
| **Final whole-spec verification** | Most capable | Cross-task consistency, edge case coverage |

**Cost vs. speed tradeoff:** Cheaper models may take 2-3× more turns on
multi-step work, potentially costing more overall. Use mid-tier as the
floor for reviewers and for tasks with prose descriptions. Use cheap models
only when the plan already contains the complete code to write.

---

## Worktree Convention Reference

Following the project convention defined in AGENTS.md:

```
ALL git worktrees for repos under ~/nexg/ live at:
  ~/nexg/.worktrees/<repo>/<name>

Examples:
  ~/nexg/.worktrees/erestro/spec-add-session-timeout
  ~/nexg/.worktrees/aix/spec-fix-compaction

Name convention: spec-<slug>
Branch convention: spec/<slug>

For repos NOT under ~/nexg/:
  Use <project-dir>/.worktrees/spec-<slug>/
```

---

## Tool Selection During Execution

| Phase | Preferred tool | Why |
|-------|---------------|-----|
| Reading task files | `ctx_read` | Auto-selects mode, compresses output |
| Reading spec.md | `ctx_read` | Same |
| Editing files | `edit` (or `ctx_edit`) | Precise text replacement |
| Creating new files | `write` | Only option for new files |
| Shell commands | `shell` | Persistent sessions, compressed output, background mode |
| Git operations | `shell` with named session | Persistent directory state |
| Kimi WebBridge | `shell` HTTP requests | Direct curl calls to daemon |
| User questions | `ask_user_question` | NEVER use free-form text for questions. Batch into single call. |
| Sub-agent tasks | `orchestrator` | Delegate large exploration to sub-agents |
| Spec file reading | `ctx_read` | Auto-selects mode |
| **Todo tracking** | **`todo` tool** | **Mandatory for every task. Always create the list before execution. Never use `todo` if you don't have access to it — use the progress ledger as fallback.** |

---

## Summary Checklist

Before reporting the execution as complete, verify:

- [ ] Pre-flight questions were asked in ONE batch and recorded
- [ ] Todo list was created (mandatory) — one item per task + verification + cleanup
- [ ] Worktree/branch was set up correctly
- [ ] Each task was implemented per its "How" section
- [ ] Each task's verification command was run and passed
- [ ] Todo list was updated after each task (status + activeForm)
- [ ] Progress ledger was updated after each task (commit SHAs recorded)
- [ ] Kimi WebBridge sessions were used for UI testing (if applicable)
- [ ] Full test suite was run (no regressions)
- [ ] All browser sessions are closed
- [ ] Worktree is either cleaned up or instructions provided
- [ ] PR was created (if COMMIT_ACTION includes PR)
- [ ] Spec.md Status is updated
- [ ] All todo items are marked completed (or blocked for failures)
- [ ] Progress ledger reflects final state
- [ ] Report was delivered to the user
- [ ] If all tasks done: consider running `spec-finish` for merge/PR/cleanup options
