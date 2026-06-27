---
name: subagent-driven-development
description: "\"Execute spec tasks by dispatching fresh sub-agents per task with isolated context, per-task review, and a final whole-spec review. Preferred over inline execution for specs with 3+ independent tasks. Keeps the main session clean and enables model tiering (cheap for mechanical, capable for review).\""
---

# Subagent-Driven Development

Execute a spec by dispatching a fresh sub-agent per task, a task review
after each (spec compliance + code quality), and a broad final review.

**Core principle:** Fresh sub-agent per task + task review + broad final
review = high quality, fast iteration.

**Why sub-agents:** You delegate to specialized agents with isolated context.
They never inherit your session's history — you construct exactly what they
need. This preserves your own context for coordination and prevents context
pollution between tasks.

---

## When to Use

```
Use subagent-driven-development when:
├── You have an approved spec with tasks
├── Tasks are mostly independent (few cross-task dependencies)
└── You want quality gates (review between tasks)

Use inline-execution (spec-executor) when:
├── Tasks are tightly coupled (each builds directly on previous)
└── Only 1-2 tasks total

Use neither when:
├── Spec hasn't been written → write it first (spec-creator)
├── Spec hasn't been approved → get approval first
```

---

## Prerequisites

Before running this skill:

1. **An approved spec** exists at `.claude/specs/spec-<slug>/spec.md`
2. **A worktree or branch** is set up (via spec-executor's Setup Phase, or manually)
3. **Todo list** is created with all tasks from the spec's task table
4. **Progress ledger** is initialized at `<spec-dir>/progress.md` (see spec-executor for format)

---

## The Process

```
┌──────────────────────────────────────────────────────┐
│  1. Read plan, note global constraints, create todos  │
│  2. For each task (dependency order):                 │
│     ├── a. Build task brief (extract task from plan)  │
│     ├── b. Dispatch implementer sub-agent             │
│     ├── c. Sub-agent implements, tests, commits       │
│     ├── d. Build review package (git diff)            │
│     ├── e. Dispatch reviewer sub-agent                │
│     ├── f. If reviewer flags issues → fix sub-agent   │
│     └── g. Update progress ledger                     │
│  3. Run full verification suite                       │
│  4. Update spec status + progress ledger              │
│  5. Forward to spec-finish for merge/PR/discard       │
└──────────────────────────────────────────────────────┘
```

---

## Step 1: Pre-Flight

### Read the spec

Read `.claude/specs/spec-<slug>/spec.md` and extract:

- **Global constraints** — project-wide requirements (version floors, naming rules, platform requirements)
- **Task table** (§11) — task IDs, files, priorities, dependencies, parallel groups
- **Success criteria** (§1a) — what constitutes "done"
- **Interface contracts** — what each task exposes to others (from the `**Interface**` blocks in §3)

### Check progress ledger

Read `<spec-dir>/progress.md` if it exists. Tasks already marked complete
are DONE — do not re-dispatch them. Resume from the first incomplete task.

```bash
cat .claude/specs/spec-<slug>/progress.md 2>/dev/null || echo "No ledger found — starting fresh"
```

### Create todos

For each incomplete task, create a todo entry.

---

## Step 2: Per-Task Loop

For each task in resolved dependency order (topological sort):

### a. Build the task brief

Extract the task's content into a focused brief file. Include:

- The task's "What", "How", "Implementation Steps", "Verification", "Rollback", "Edge cases"
- Interface contracts it consumes (from earlier tasks' `## Outputs` sections)
- The global constraints that bind this task
- The report format it should return

Save to: `<spec-dir>/briefs/T01-brief.md`

### b. Dispatch implementer sub-agent

```typescript
orchestrator agent="builder" task="
  Objective: Implement task T01 from the spec brief.
  
  Brief file: .claude/specs/spec-<slug>/briefs/T01-brief.md
  
  Read that file first — it is your complete requirements.
  
  Expected output:
  1. Implement the changes described in the brief
  2. Run the verification command from the brief
  3. Commit with structured message:
     T01: <short description>
     
     Task: T01 from <slug>/spec.md
     What: <from brief>
     Verification: <command + result>
  4. Write a report file at .claude/specs/spec-<slug>/briefs/T01-report.md
     containing:
     - STATUS: DONE | DONE_WITH_CONCERNS | NEEDS_CONTEXT | BLOCKED
     - Commits: <sha1>, <sha2>
     - Verification: <command> → <output>
     - Test results: <N/N passing>
     - Concerns: <if any>
     - Edge cases tested: <list>
  
  Boundaries:
  - Do NOT modify files outside the scope of your task
  - Do NOT modify spec.md or the progress ledger
  - Do NOT run the full test suite — only the task-specific verification
  - Respect existing code patterns (naming, error handling, style)
"
```

**Model selection:**
| Task complexity | Model to use |
|----------------|-------------|
| 1-2 files, complete code in spec | `deepseek/deepseek-v4-flash` (cheap) |
| 3-5 files, integration concerns | `anthropic/claude-sonnet-4-20250514` (mid) |
| New architecture, cross-cutting | `anthropic/claude-opus-4-20250514` (capable) |

### c. Handle implementer status

The implementer returns one of four statuses:

| Status | Action |
|--------|--------|
| **DONE** | Generate review package → dispatch reviewer |
| **DONE_WITH_CONCERNS** | Read concerns. If about correctness/scope, address before review. If observations (e.g., "file is getting large"), note and proceed to review. |
| **NEEDS_CONTEXT** | Provide missing context and re-dispatch with same model |
| **BLOCKED** | Assess: (1) more context → re-dispatch same model; (2) needs better reasoning → re-dispatch with capable model; (3) task too large → split; (4) plan wrong → escalate to user |

Never ignore a BLOCKED status or force the same model to retry without changes.

### d. Build the review package

After the implementer commits, build a diff for the reviewer:

```bash
# Record the base commit before this task
BASE_COMMIT=$(git rev-parse HEAD~1 2>/dev/null || echo "unknown")

# Generate review package
git log --oneline $BASE_COMMIT..HEAD
git diff --stat $BASE_COMMIT..HEAD
git diff -U10 $BASE_COMMIT..HEAD > .claude/specs/spec-<slug>/briefs/T01-review.diff
```

Save the paths — the reviewer needs them.

### e. Dispatch reviewer sub-agent

```typescript
orchestrator agent="reviewer" task="
  Objective: Review task T01 from spec <slug>.
  
  Review package: .claude/specs/spec-<slug>/briefs/T01-review.diff
  Task brief: .claude/specs/spec-<slug>/briefs/T01-brief.md
  Implementer report: .claude/specs/spec-<slug>/briefs/T01-report.md
  
  Read the brief first (it is the ground truth for requirements).
  Then read the diff. Then read the implementer's report.
  
  Required verdicts (both required):
  
  1. SPEC COMPLIANCE: Does the implementation match the brief?
     - All requirements implemented?
     - Any extra/unrequested features? (over-building)
     - Edge cases from the brief handled?
     - Verification command matches expected behavior?
  
  2. CODE QUALITY: Is the implementation well-built?
     - Follows existing codebase patterns?
     - No obvious bugs or race conditions?
     - Appropriate error handling? (not "TODO: handle errors")
     - No dead code, commented-out code, or debug artifacts?
  
  Output format:
  - STATUS: APPROVED | CHANGES_REQUESTED
  - Spec compliance: ✅ or ❌ with details
  - Code quality: ✅ or ⚠️ or ❌ with details
  - Findings (Critical / Important / Minor):
    - <finding description> [file:line]
  - If CHANGES_REQUESTED: list of required fixes
"
```

**Model selection:** Use at minimum mid-tier. For large diffs, use capable.

### f. Handle reviewer findings

| Severity | Action |
|----------|--------|
| **Critical** | Must fix before proceeding. Dispatch fix sub-agent. |
| **Important** | Must fix before proceeding. Dispatch fix sub-agent. |
| **Minor** | Record in progress ledger. Final review will triage. |
| **Plan-mandated finding** | If reviewer flags something the plan requires, present both to user — don't dismiss or auto-fix. |

**Fix sub-agent dispatch:**

```typescript
orchestrator agent="fixer" task="
  Objective: Fix the following issues from task T01 review:
  
  <list findings from reviewer>
  
  Task brief: .claude/specs/spec-<slug>/briefs/T01-brief.md
  
  Implement fixes, re-run the verification command, and update the report file.
  Covering tests: <test file paths from brief>
  
  Report format (append to briefs/T01-report.md):
  - FIX: <what was changed>
  - Verification: <command> → <output>
"
```

After fixes are applied, re-dispatch the reviewer. Repeat until APPROVED.

### g. Update the progress ledger

After the review passes, append to the progress ledger:

```bash
echo "| T01 | Add guest route | ✅ done | $BASE_COMMIT..$(git rev-parse HEAD) | curl test: passed |" >> .claude/specs/spec-<slug>/progress.md
```

Also mark the todo as complete.

---

## Step 3: Final Verification

After all tasks complete and pass review:

### Run the spec's success criteria

For each criterion in §1a of spec.md, verify it. Run the actual commands,
check the actual behavior.

### Run the full test suite

```bash
bun run test 2>/dev/null || bun test 2>/dev/null || \
npm test 2>/dev/null || npx vitest run 2>/dev/null
```

All existing tests must still pass. If new tests were added, they should pass too.

### Update progress ledger

```bash
echo "" >> .claude/specs/spec-<slug>/progress.md
echo "## Verification" >> .claude/specs/spec-<slug>/progress.md
echo "- Success criteria: X/Y passed" >> .claude/specs/spec-<slug>/progress.md
echo "- Full suite: N/N passing" >> .claude/specs/spec-<slug>/progress.md
```

---

## Step 4: Report

Present a structured summary:

```
┌─────────────────────────────────────────────────────────┐
│  📋 SPEC EXECUTION REPORT (Subagent-Driven)             │
│  Spec: <Title>                                          │
│  Slug: <slug>                                           │
│  Branch: <branch>                                       │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  Tasks: X/Y completed                                    │
│                                                         │
│  ✅ T01: <title> — review: approved                      │
│     Commits: abc123..def456                              │
│     Reviewer notes: <one line>                           │
│                                                         │
│  ✅ T02: <title> — review: approved                      │
│     Commits: def456..ghi789                              │
│                                                         │
│  ❌ T03: <title> — FAILED (see progress ledger)          │
│                                                         │
├─────────────────────────────────────────────────────────┤
│  Verification:                                           │
│  ✅ Success criteria: X/Y passed                         │
│  ✅ Test suite: N/N passing                              │
│                                                         │
├─────────────────────────────────────────────────────────┤
│  Next step: run spec-finish for merge/PR/cleanup options │
└─────────────────────────────────────────────────────────┘
```

---

## Step 5: Forward to spec-finish

After the report, suggest running `spec-finish`:

> Implementation complete. Run the **spec-finish** skill to decide next steps:
> merge locally, push + PR, keep the branch, or discard.

---

## Durable Progress Recovery

If context gets compacted mid-execution:

1. Read `.claude/specs/spec-<slug>/progress.md` — the ledger shows completed tasks with commit SHAs
2. Read `spec.md` — the task table shows remaining tasks
3. Resume from the first task NOT marked complete in the ledger
4. Check `git log` to confirm the commits exist
5. Do NOT re-dispatch completed tasks

The progress ledger is append-only and survives compaction. Trust it over
your in-memory recollection.

---

## Model Selection Quick Reference

| Role | Recommended model | Rationale |
|------|-------------------|-----------|
| Implementer (mechanical, 1-2 files, code in plan) | `deepseek/deepseek-v4-flash` | Fast, cheap — transcription + testing |
| Implementer (3-5 files, integration) | `anthropic/claude-sonnet-4-20250514` | Needs pattern matching |
| Implementer (new architecture, cross-cutting) | `anthropic/claude-opus-4-20250514` | Design judgment |
| Task reviewer | `anthropic/claude-sonnet-4-20250514` (small diff) / `anthropic/claude-opus-4-20250514` (large diff) | Judgment on quality |
| Fix sub-agent | Same model as the implementer | Consistent with original work |
| Final whole-spec verification | `anthropic/claude-opus-4-20250514` | Cross-task consistency |

---

## Safety Rules

| Rule | Why |
|------|-----|
| Never start implementation on main/master | Branch isolation is non-negotiable |
| Never skip task review | Both spec compliance AND code quality required |
| Never dispatch multiple implementers in parallel | Conflicts on shared files |
| Never make a sub-agent read the whole plan file | Hand it its task brief only |
| Never skip scene-setting context | Sub-agent needs to know where task fits |
| Never ignore sub-agent questions | Answer before letting them proceed |
| Never accept "close enough" on spec compliance | Reviewer found spec issues = not done |
| Never skip review loops | Reviewer found issues = fixer fixes = review again |
| Never let self-review replace actual review | Both are needed |
| Never tell a reviewer what not to flag | Let them raise findings, adjudicate in review loop |
| Never force-push | Explicit approval required |
| Never move to next task while review has open Critical/Important issues | Fix first, then proceed |
| Never re-dispatch a task the progress ledger marks complete | Check ledger + git log after compaction |

---

## Integration

**Pipeline position:**

```
spec-creator → spec-executor (Setup) → subagent-driven-development → spec-finish
```

**Related skills (defined in the same library):**

| Skill | Role |
|-------|------|
| `spec-creator` | Creates the spec this skill executes |
| `spec-executor` | Handles pre-flight, setup (worktree + branch), and verification phase. This skill replaces its inline execution phase. |
| `spec-finish` | Runs after all tasks complete — merge/PR/keep/discard options |
