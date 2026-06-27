---
name: spec-creator
description: "Create structured spec documents (.claude/specs/spec-<slug>/spec.md + tasks/) before non-trivial work. Use when the task is complex (new feature, refactor, architecture decision, migration, ambiguity) to ensure clarity, scope, and a shared plan before writing code."
---

# Spec Creator

Create a **structured spec** before writing code for any non-trivial change. A good spec catches blind spots, forces concrete decisions, and scopes the work into verifiable tasks. The act of writing it is the value — the file is a record.

---

## When to Enter Spec Mode

Enter spec mode when **any** of these triggers is true:

| Trigger | Example | Weight |
|---------|---------|--------|
| **New feature** | Adding a checkout flow, user dashboard, background worker | Medium |
| **Refactor (impact-driven)** | Restructuring >3 files OR touching shared/infra code that affects other modules | Medium |
| **Architecture decision** | Choosing a DB engine, auth strategy, caching layer, deployment pattern | High |
| **Migration** | Schema change, data backfill, service split, dependency upgrade with breaking changes | High |
| **Geniune ambiguity** | Multiple valid approaches, unclear requirements, competing design trade-offs | High |
| **Coordination** | Work spans services, repos, people, or teams | High |
| **User explicitly asks** | "Write a spec", "Plan this out", "How should we approach X" | — |

**Modified threshold:** if the trigger feels borderline (e.g. a 2-file change that touches critical infra), surface the decision to the user instead of deciding unilaterally:
```
Note: This change touches [critical area] but is only [N] files. 
Shall I write a quick spec, or go straight to code?
```

**Don't enter spec mode for:** typo fixes, single-file edits with no ripple effects, simple questions, doc-only changes, throwaway experiments.

---

## Pre-Spec: Clarifying Questions Diagnostic

Before writing any spec text, resolve ambiguity by asking the right questions. This prevents wasted spec work on wrong assumptions.

### When to ask questions

- **Always** when the "Ambiguity" trigger is active
- **When** the user's request underspecifies any of: scope, target users, success criteria, constraints, or non-goals
- **When** you can think of 2+ valid approaches with different trade-offs
- **When** the impact crosses service/repo/team boundaries

### Question categories (use as a pick-list, not a script)

Ask only the categories that are genuinely unresolved. Don't ask everything for every spec.

| Category | Why it matters | Example questions |
|----------|---------------|-------------------|
| **1. Core goal** | Surface implicit expectations | "What specific problem does this solve?" / "What's the primary outcome you want?" / "Is this feature for end users, internal ops, or both?" |
| **2. Scope boundary** | Prevent scope creep | "What's the minimum viable version of this?" / "Which parts of this request are must-have vs nice-to-have?" / "Are there any sub-features you explicitly want to defer?" |
| **3. Success criteria** | Define done measurably | "How will you know this works correctly?" / "Are there quantitative targets (latency, throughput, error rate)?" / "What would constitute a failure of this change?" |
| **4. Constraints** | Surface non-obvious limits | "Are there any hard constraints on the approach? (time, budget, existing stack, compliance)" / "Does this need to work offline / with limited connectivity?" / "Any existing decisions already made that I should take as given?" |
| **5. Stakeholders & dependents** | Catch coordination needs | "Who else is affected by this change?" / "Does this block other work, or is it blocked by something?" / "Does this need review/approval from anyone else?" |
| **6. alternatives considered** | Expose preferences | "Are there any approaches you already have in mind?" / "Have you tried something similar before that didn't work?" / "Any approach you want me to explicitly avoid?" |
| **7. Rollback / reversibility** | Plan for failure | "How risky does this feel to you?" / "Is it acceptable to ship and fix forward, or does this need a rollback plan before deploy?" |

### Asking guidelines

- **Batch questions into one `ask_user_question` call** (up to 4 questions per call). Never ask in free-form text.
- **Prioritize by uncertainty** — ask the 3-4 categories with the highest ambiguity first. If more remain, note them as open questions in the spec and they can be resolved during implementation.
- **Don't ask questions the spec itself will answer** — e.g. "What files will change?" is your job to figure out, not the user's.
- **If the user gives a vague answer**, note it as an unresolved open question in the spec and move on rather than drilling further.

---

## Workflow

### Step 0: Pre-spec — Codebase reconnaissance

Before writing the approach, understand the current state:

1. **Read key files.** Use `ctx_read` (or fallback `read`) on relevant files mentioned in the user's request or discovered via `ctx_find`/`ctx_grep`.
2. **For large exploration** (>3 files or >500 lines total), delegate to a sub-agent (Section 11 has the delegation template). Keep the main session window clean.
3. **Identify existing patterns** — naming conventions, error handling style, testing patterns, config management. The spec's approach should match.
4. **Check for existing specs** in `.claude/specs/` that touch the same area. Cross-reference dependencies.

If reconnaissance reveals the scope is significantly larger or different from what the user described, go back to clarifying questions before writing.

### Step 1: Acknowledge + Enter spec mode

One-line acknowledgement → announce "Entering spec mode" → run the clarifying questions diagnostic (Pre-Spec section above) if needed.

### Step 2: Create the spec scaffold

Create the directory structure manually (the `/spec` command is not available):

```
<project-root>/.claude/specs/spec-<slug>/
├── spec.md
└── tasks/
    └── 01-first-task.md
```

Use the canonical template below for `spec.md`.

### Step 3: Write the spec

Populate each section with concrete detail. Be specific about files, routes, data shapes, and constraints.

**Mandatory quality gate before Step 4:**
Before presenting the spec to the user, run this self-review:

### Structural completeness

| Check | Pass/Fail |
|-------|-----------|
| Goal section answers "what" AND "why" (not just what changes but why it matters) | ☐ |
| Success Criteria has at least one measurable outcome per goal | ☐ |
| Context references specific files that were read (not just "the codebase") | ☐ |
| Each task has a concrete verification command or procedure | ☐ |
| All open questions are surfaced (marked `→ Open`), not hidden | ☐ |
| Dependencies between tasks are accurate (circular deps will cause blocking) | ☐ |
| Out of Scope explicitly lists things the user might expect but won't get | ☐ |
| Rollback strategy exists for each high-risk task | ☐ |
| No TODOs, placeholder text, or dangling "..." remain | ☐ |
| The slug is ≤60 chars, lowercase, hyphen-separated | ☐ |

### Content quality — "No Placeholders"

Every task step must contain the actual content the engineer needs, not a placeholder for it:

| Check | Pass/Fail |
|-------|-----------|
| NO "TBD", "TODO", "implement later", or "fill in details" — every action is concrete | ☐ |
| NO "Add appropriate error handling" / "add validation" / "handle edge cases" without showing the actual code | ☐ |
| NO "Write tests" without showing the test code — the exact test file and assertions | ☐ |
| NO "Similar to Task N" — repeat the code; the engineer may read tasks out of order | ☐ |
| NO steps that describe what to do without showing how — code blocks required for code steps | ☐ |
| NO references to types, functions, or methods not defined in any task | ☐ |
| Every verification step has an EXACT command with EXPECTED output (not just "test it") | ☐ |
| Every step that changes code SHOWS the changed code inline (not just "modify the function") | ☐ |

### Bite-sized steps

Each implementation task must be broken into atomic steps. A task is not a single "Implement X" — it's a sequence:

| Check | Pass/Fail |
|-------|-----------|
| Each task is broken into 2-5 minute atomic steps (write test → run → implement → verify → commit) | ☐ |
| No step spans more than one logical action | ☐ |

Fix any failures before proceeding. If too many sections are thin (Goal, Context, Approach), go back to clarifying questions. If content quality checks fail, rewrite the task steps with exact code and commands — never defer.

### Step 4: Present + wait for go-ahead

Summarize: one line + open question count or quality score.

> Spec written: `<title>` (X tasks, Y open questions, Z quality checks passed out of 10)

**Do not start coding until the user explicitly approves.**

### Step 5: Iteration (if user requests changes)

When the user says "change X" or "I want a different approach":

1. **Isolate what changed.** Is it scope? Approach? A single task? Constraint? Pinpoint precisely.
2. **Update only the affected sections** in spec.md. If a task is affected, update the task file too.
3. **Update the task table** (section 11) if task order, count, or dependencies changed.
4. **Re-run the quality gate** (Step 3's checklist) — at minimum verify the changed sections pass.
5. **Present the diff.** "Changed: section 3 (approach now uses queue instead of direct write), section 5 (removed Redis dependency)."
6. **Wait for re-approval.** Do not start coding.

If the user makes more than 3 iteration rounds, suggest a fresh look: "We've iterated X times — want me to rewrite the spec from scratch with everything we've learned?"

### Step 6: Update status as work proceeds

- Update `Status:` in `spec.md` through `draft → active → done → shelved`
- Mark tasks `in_progress` while working, `completed` when done
- If a task uncovers something that invalidates the spec, pause → update the spec → re-present to the user before continuing

---

## Canonical Template

```
<project-root>/.claude/specs/spec-<slug>/
├── spec.md
└── tasks/
    ├── 01-task-name.md
    └── 02-task-name.md
```

### spec.md template

```markdown
# <Title>

**Created:** YYYY-MM-DD
**Status:** draft | active | done | shelved
**Branch:** <name>

## 1. Goal

What does this change achieve? One paragraph. Answer both **what** (the change)
and **why** (the outcome it creates).

## 1a. Success Criteria

How we know the goal is met. Should be measurable or at least verifiable.

- [ ] Criterion 1 — e.g. "Order checkout completes in <2s p95"
- [ ] Criterion 2 — e.g. "Zero regression in existing test suite"
- [ ] Criterion 3 — e.g. "Disk usage stays below 80% for 7 days"

If a criterion is not measurable, explain why (e.g. "subjective UX feel —
will be user-tested").

## 2. Context

What exists today? Why is the current behavior insufficient? What constraints
and design decisions are already locked in? Reference specific files and
routes where the change lives.

**Key files:**
- `path/to/file.ts` — what it does

**Design constraints (confirmed):**
- Constraint A
- Constraint B

**Related specs:**
- `.claude/specs/spec-<slug>/` — dependency or related work (optional)

## 3. Approach — Task Breakdown

Ordered by execution sequence or impact. Each subsection maps to exactly one
task file under `./tasks/`.

For parallel tasks, prefix with `[PARALLEL]` — these can be done simultaneously.

### 3.1 (T01) — One-line task title

**What:** What exactly needs to change. What's the input/output contract?

**How:** Implementation approach. Specific files, specific changes. Reference
existing patterns where relevant.

**Interface (for dependent tasks):** What this task exposes that later tasks consume.
```typescript
// Exact type signature
function exportedFunction(param: Type): ReturnType
```

**Risk level:** Low | Medium | High
**Effort:** XS | S | M | L | XL
**Rollback:** How to undo this task if it goes wrong. (Required for High-risk tasks.)

**Verification:** How to confirm it works. Must be an executable command
or procedure, not a hand-wavy "test it."

**Files:**
- `path/to/file.ts` — specific change

### 3.2 (T02) — Next task

...

## 4. Approach Alternatives Considered

For every non-trivial design decision (approach choice, library choice,
architectural pattern), document what was considered and why the chosen
approach won. This prevents re-litigation during implementation.

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| Chosen approach A | Pro1, Pro2 | Con1 | **Selected** — reason |
| Alternative B | Pro1 | Con1, Con2 | Rejected — reason |
| Alternative C | Pro1, Pro2 | Con1, Con2, Con3 | Rejected — reason |

If no alternatives exist (the approach is forced by constraints), say so explicitly.

## 5. Files Affected

Grouped by task. This is the **single source of truth** for which files change.
If a file appears in multiple tasks, list it under the primary task and note
the secondary changes.

### T01
- `path/to/file.ts` — what changes (create/modify/delete)

### T02
- `path/to/file.ts` — what changes

## 6. Open Questions / Decisions

- **Question A** → **Answer** (resolved YYYY-MM-DD)
- **Question B** → Open

Unresolved questions are NOT blockers unless marked `[BLOCKER]`. Assume a
default direction for unblocked questions so implementation can proceed.

## 7. Risks, Edge Cases, & Failure Modes

### Risks (high-level)
- **Risk:** What could go wrong. **Likelihood:** Low/Med/High. **Impact:** Low/Med/High. **Mitigation:** How we prevent or catch it.

### Edge cases (specific scenarios)
- **Case:** e.g. "User submits order while payment webhook is in flight"
  **Expected behavior:** e.g. "Order shows as pending, payment processed on webhook arrival"
  **Handling in code:** e.g. "Order state machine allows pending→confirmed transition only from webhook"
- **Case:** ...
- **Case:** ...

### Failure modes & recovery
- **Failure:** e.g. "S3 backup fails mid-upload"
  **Detection:** e.g. "cronjob logs error, alert fires"
  **Recovery:** e.g. "Next cron run retries; manual `kubectl create job ...` if urgent"
- **Failure:** ...

## 8. Rollback Strategy (per task)

| Task | Reversible? | Rollback command | Data safety |
|------|------------|-----------------|-------------|
| T01 | Yes/No/Partial | `git revert <sha>` or restore command | Schema/data unaffected |
| T02 | Yes | `kubectl rollout undo deploy/X` | Data preserved by migration rollback |
| T03 | No | None — destructive operation | Must verify before running |

## 9. Out of Scope (explicit)

- Thing A — why it's not included (will be deferred to separate spec / out of scope entirely)
- Thing B

## 10. Non-Goals

Distinct from Out of Scope: these are things someone might reasonably expect
the spec to address, but are deliberately excluded as design choices.

| Non-goal | Why excluded |
|----------|-------------|
| Performance optimization beyond target | Target is <2s p95; further optimization is premature |
| Multi-region support | Only single-region for MVP; revisit after user growth |

## 11. Tasks

See [`./tasks/`](./tasks/)

| # | File | Priority | Effort | Dependencies | Parallel group |
|---|------|----------|--------|-------------|----------------|
| T01 | `01-task-name.md` | P0 | M | None | A |
| T02 | `02-task-name.md` | P1 | S | T01 | — |
| T03 | `03-task-name.md` | P1 | L | None | A |
| T04 | `04-task-name.md` | P2 | XS | T02 | — |

Tasks in the same Parallel group letter (A, B, ...) can be done simultaneously.
Dependencies crossing parallel groups mean the depended-on task must finish first.
```

### tasks/01-first-task.md template

```markdown
---
id: T01
title: Task title
refs: spec.md §3.1
priority: P0 | P1 | P2
effort: XS | S | M | L | XL
status: todo
  # todo | in-progress | done | blocked
depends_on: none  # or T02, T03
parallel_group: ""  # or A, B
---

# T01 — Task title

## What

One sentence. What's the input/output contract of this change?

## Changes

- `file.ts` — specific change (create/modify/delete)

## Implementation Steps

Break the task into atomic steps. Each step is one action (2-5 minutes):

- [ ] **Step 1: Write the failing test**

```typescript
// Exact test code here
test('should do X', () => {
  const result = functionUnderTest(input);
  expect(result).toEqual(expected);
});
```

- [ ] **Step 2: Run test to confirm it fails**

Run: `bun test path/to/test.test.ts`
Expected: FAIL — "function not defined" or assertion fails

- [ ] **Step 3: Write minimal implementation**

```typescript
// Exact implementation code here
function functionUnderTest(input: string): Output {
  return { result: input };
}
```

- [ ] **Step 4: Run test to confirm it passes**

Run: `bun test path/to/test.test.ts`
Expected: PASS — all tests green

- [ ] **Step 5: Commit**

```bash
git add path/to/test.ts path/to/impl.ts
git commit -m "T01: short description"
```

## Verification

Exact command to confirm this task works, with expected output:

```bash
# Example:
curl -X POST http://localhost:3800/api/endpoint | jq '.status'
# Expected output: "success"
```

## Rollback

How to undo this task if it goes wrong. Not required if reversal is trivial
(`git revert`), but required for High-risk tasks.

## Edge cases

- Case 1: expected behavior
- Case 2: expected behavior
```

### Notes on step granularity

- **Each step is ONE action** (write a test, run a command, implement a function, commit). Never combine "implement and test" into one step.
- **Exact code in every code step.** If the step says "modify function X", show the modified function in full.
- **Exact commands with expected output.** Every verification step must include both the exact command AND what output confirms success.
- **Interfaces between tasks.** If this task produces something another task consumes, add an `## Outputs` section:
  ```
  ## Outputs (consumed by later tasks)
  
  - `src/lib/auth/checkoutGuard()` — function that checks if route is whitelisted
    Signature: `checkoutGuard(req: Request): { allowed: boolean; reason?: string }`
  ```

---

## Slug Convention

Slug for the directory name:
- Lowercase, no spaces
- Replace non-alphanumeric with dashes
- Trim leading/trailing dashes
- Max 60 chars

Examples: `redesign-checkout-flow`, `add-user-dashboard`, `migrate-payments-to-stripe`

---

## Effort Estimation Guide

| Size | Meaning | Example |
|------|---------|--------|
| **XS** | <30 min, single file change | Add a new route handler, update a config value |
| **S** | 1-2 hours, 1-2 files | New feature on existing pattern, small refactor |
| **M** | 2-4 hours, 2-5 files | Multi-file feature, moderate refactor |
| **L** | 4-8 hours, 5-10 files | New sub-system, cross-cutting change |
| **XL** | >8 hours, >10 files or cross-service | Migration, new service, architectural change |

These are rough — adjust based on the specific change, not the template defaults.

---

## Content Quality Standards

A spec is only as good as the content inside it. The template ensures structure;
these rules ensure substance.

### The "No Placeholders" Rule (Ironclad)

Every step in every task must contain the **actual content** the implementer needs.
These are **plan failures** — never write them:

| Red flag | Why it's a failure | Fix |
|----------|-------------------|-----|
| "TBD", "TODO", "implement later", "fill in details" | Defers the decision to the implementer, who has less context | Make the decision now, or mark it as an open question in §6 with a default assumption |
| "Add appropriate error handling" / "add validation" | Tells *what* without showing *how*. The implementer doesn't know what "appropriate" means here | Show the exact error handling: `if (!input) throw new ValidationError("message")` |
| "Write tests" (without test code) | Same — every implementer will write different tests, likely missing the ones you intended | Show the test code inline. If it's long, at minimum show the key assertions and test structure |
| "Similar to Task N" | The implementer may read tasks out of order, or Task N may change during execution | Repeat the code. DRY doesn't apply to plans — plans are not source code |
| Steps that describe without showing | "Modify the function to accept an options parameter" → which function? what options? show it | Show the modified function signature and body |
| "Handle edge cases" (without listing them) | Edge cases are the most common source of bugs. If you can't list them, you haven't thought about them | List each edge case with expected behavior |
| References to undefined things | Types, functions, or methods mentioned but not defined in any task | Define the interface in the task that creates it, or add a task to define shared types |
| "Productionize" / "Polish" / "Clean up" | These mean different things to every engineer | Be specific: "Rename `foo` to `bar`", "Add JSDoc to all public methods" |
| Placeholder error messages | `throw new Error("An error occurred")` instead of a specific message | Write the actual error message contextual to the feature |
| `console.log` in production code | Indicates unfinished work | Remove or replace with proper logging |
| `// TODO: implement` in code blocks | Shows the code block was written as a sketch, not as an actual plan | Write the actual implementation, or if genuinely unknown, mark as open question + default assumption |
| ": // ..." or dangling "..." in code | Same as TODO — incomplete | Fill in the complete code |

### Self-review before presenting

After writing a task, scan every step for the patterns above. If any match,
rewrite the step with actual content. This is non-negotiable.

### Interface Contracts Between Tasks

When tasks have dependencies, each task must document what it **consumes** from
earlier tasks and what it **produces** for later tasks. Use an `## Outputs` section
in the task file:

```markdown
## Outputs (consumed by later tasks)

- `src/lib/auth/checkoutGuard()` — checks if route is whitelisted
  Signature: `checkoutGuard(req: Request): { allowed: boolean; reason?: string }`
```

And an `## Inputs` section if it depends on earlier tasks:

```markdown
## Inputs (from earlier tasks)

- `checkoutGuard()` from T01 — middleware guard function
```

This prevents type mismatches across tasks (function called `clearLayers()` in T02
but `clearFullLayers()` in T05 is a bug the spec should catch).

---

## Sub-Agent Delegation Template

For large codebase exploration during Step 0 (pre-spec reconnaissance), delegate to a sub-agent to preserve main session context:

```
orchestrator agent="explorer" task="
  Objective: Read files X, Y, Z and summarize the current architecture.
  Expected output: For each file, (a) its role, (b) relevant patterns,
  (c) any red flags or constraints relevant to [spec goal].
  Tools allowed: ctx_read, ctx_find, ctx_grep.
  Boundaries: Do NOT modify any files. Do NOT write any code.
"
```

The summary comes back as structured text you can reference in the Context
section of the spec.

---

## Handoff & Review

- When the spec is complete and approved, set `Status: active` in `spec.md` and begin work.
- Update `Status: done` when all tasks are complete.
- If context gets compacted mid-spec, the `.claude/specs/` directory is the durable record — nothing is lost.
- If a spec is no longer relevant, set `Status: shelved` and write a one-line reason at the top.

---

## Summary: What Changed in this Version

If you're reading an older copy of this skill, the following improvements
were made:

| Change | What it addresses |
|--------|-------------------|
| Clarifying Questions Diagnostic (Pre-Spec) | Prevents writing specs on wrong assumptions |
| Success Criteria (§1a) | Makes "done" measurable |
| Approach Alternatives (§4) | Prevents re-litigation of design decisions |
| Risk/Edge Cases/Failure Modes (§7) | Exhaustive failure coverage beyond high-level risks |
| Rollback Strategy (§8) | Ensures every task has an undo path |
| Non-Goals (§10) | Disambiguates "not doing" vs "deferred" vs "irrelevant" |
| Effort estimation (XS–XL per task) | Enables scope negotiation |
| Parallel task groups (column in §11) | Supports DAG-like dependencies, not just linear chains |
| Quality gate checklist (Step 3) | Self-review before presenting to the user |
| Iteration workflow (Step 5) | Formal modification flow instead of starting over |
| Sub-agent delegation template | Saves main-session context during reconnaissance |
| Removed `/spec` command reference | Eliminated dead-end feature reference |
| Modified trigger threshold | Surface borderline decisions to the user instead of forcing |
| **Content Quality Standards (§New)** | "No Placeholders" rule prevents vague/incomplete task steps |
| **Interface Contracts (Outputs/Inputs in tasks)** | Prevents type/signature mismatches between dependent tasks |
| **Bite-sized step granularity** | Each task broken into 2-5 min atomic steps with exact code + commands |
| **YAML frontmatter in task files** | Machine-parseable task metadata (id, priority, effort, status, deps) |
