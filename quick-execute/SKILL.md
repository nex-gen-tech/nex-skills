---
name: quick-execute
description: "\"Execute a small, clear task without ceremony. For single-file fixes, minor features, config changes, and any change that takes <30 min and touches ≤3 files. Understand → implement → verify → commit → done. No spec, no worktree, no pre-flight questions.\""
---

# Quick Execute

Execute a small, clearly-defined task without the overhead of the full spec
pipeline. This is the "just fix it" skill — for when you know what to do and
the scope is small.

**Core principle:** Keep moving. Understand what's needed, make the change,
prove it works, and move on. No ceremony.

---

## When to Use Quick Execute vs. Spec Creator

Before starting, gate the task against these criteria. If **all** are true,
quick-execute is the right choice:

| Criterion | Check | If NO → use |
|-----------|-------|-------------|
| **Scope ≤3 files** | How many files will change? → `wc -l` of files touched | spec-creator |
| **Scope ≤30 min** | Can you estimate the work within 30 min? | spec-creator |
| **Clear requirements** | Do you know exactly what to build/fix without ambiguity? | spec-creator (clarifying questions first) |
| **Low risk** | Is the change reversible? (`git revert` suffices) | spec-creator (rollback strategy needed) |
| **No coordination** | Does this affect only your code, no other service/repo/team? | spec-creator (§5 Stakeholders) |
| **No new dependencies** | No new libraries, services, DB tables, or infra? | spec-creator (§4 Alternatives) |

If any criterion is NO, switch to `spec-creator` instead. If all are YES,
proceed with quick-execute.

**Trigger phrases:** "fix this", "change this", "add this small thing",
"update this config", "bump this dependency", "quick fix for..."

---

## The Flow

```
┌──────────────────────────────────────────────────────┐
│  1. Triage — gate the task (is it really quick?)      │
│  2. Understand — read the code that needs changing    │
│  3. Implement — make the change                       │
│  4. Verify — prove it works with fresh evidence       │
│  5. Commit — structured commit message                │
│  6. Done — report summary                             │
└──────────────────────────────────────────────────────┘
```

---

## Step 1: Triage

Run the gating table above. If the task doesn't qualify, don't proceed —
switch to `spec-creator`.

If the user's request is ambiguous in scope (e.g., "improve the checkout
page"), ask clarifying questions via `ask_user_question` before deciding.
Use exactly **one question** with the gating criteria:

> This sounds like it might need more than a quick fix. Quick-execute is
> for tasks under 30 min / 3 files / clear requirements / low risk.
> Does this match? If not, I'll switch to spec-creator for a fuller plan.

### What qualifies as "quick"

| Category | Example | Fits? |
|----------|---------|-------|
| Typo / copy fix | Fix misspelled button label | ✅ |
| Config value change | Update API URL, toggle feature flag | ✅ |
| CSS / style tweak | Change padding, color, font size | ✅ |
| Dependency version bump | `bun add zod@3.24` | ✅ |
| One-line bug fix | Off-by-one, null check, wrong variable | ✅ |
| Add a small route | New API endpoint with no business logic | ✅ |
| Rename a function/variable | Mechanical rename (1 file) | ✅ |
| Add a field to existing model | Single field, no migration | ✅ |
| New feature with 2+ files | Multi-file feature | ❌ → spec-creator |
| Design ambiguity | "Make it better" / "Improve UX" | ❌ → spec-creator |
| Cross-cutting change | Same change in 5+ files | ❌ → spec-creator |
| Data migration | Schema change, data backfill | ❌ → spec-creator |
| Security-sensitive | Auth, payments, PII handling | ❌ → spec-creator |

---

## Step 2: Understand

Read the files that will need to change. Use `ctx_read` or `shell` to inspect:

```bash
# List files to understand scope
ls -la src/lib/auth/middleware.ts
wc -l src/lib/auth/middleware.ts

# Read the relevant section
grep -n "functionName\|export\|TODO\|FIXME" src/lib/auth/middleware.ts
```

**Confirm understanding before implementing:**
- Do you know which function/variable/block to change?
- Do you know the expected behavior after the change?
- If UI: do you know the exact visual/styling change?
- If config: do you know the exact key, its current value, and its new value?

If any of these is unclear, go back to triage. You may need the full
spec-creator pipeline after all.

---

## Step 3: Implement

Make the change. Use `edit` or `write` for precise, targeted changes.

**Rules:**
- **One change per commit.** If the task has multiple logical changes (e.g.,
  fix the bug AND update the test), commit them together if they form one
  logical unit. If they're independent, commit separately.
- **Don't refactor adjacent code.** Quick-execute is strictly scoped. If
  you see something else that needs fixing, either (a) ignore it and note
  it in the report, or (b) switch to a separate quick-execute if it's
  independently small.
- **Don't add tests unless explicitly asked.** Quick-execute assumes the
  existing test coverage is adequate. If the fix needs a regression test,
  add it as part of the fix (one commit together).

---

## Step 4: Verify

**Iron rule: No "done" claim without fresh verification evidence.**

Run the verification for this specific change. This must be an actual command
with actual output, not "should work" or "looks correct."

### For code changes

```bash
# Run type check
bun run typecheck 2>/dev/null || npx tsc --noEmit

# Run relevant tests (not the full suite — just the files in scope)
bun test src/lib/auth/middleware.test.ts   # If that test file exists
bun test --filter "guest"                   # If a descriptive filter works

# If no tests exist for the changed code:
# Manual verification — command + expected output
curl -X GET http://localhost:3800/api/endpoint
# Expected: 200 with body {"status":"ok"}
```

### For config / infra changes

```bash
# Parse and validate config
bun run --eval "console.log(JSON.parse(require('fs').readFileSync('config.json','utf8'))).featureFlag"

# Or use the tool/CLI that consumes the config
kubectl get configmap/my-config -o yaml | grep feature_flag
```

### For UI changes

```bash
# Kimi WebBridge — navigate to the changed page, snapshot
curl -s -X POST http://127.0.0.1:10086/command \
  -H 'Content-Type: application/json' \
  -d '{"action":"navigate","args":{"url":"http://localhost:3800/checkout"},"session":"quick-verify"}'
curl -s -X POST http://127.0.0.1:10086/command \
  -H 'Content-Type: application/json' \
  -d '{"action":"snapshot","args":{},"session":"quick-verify"}'
```

### Verification failure handling

| Failure | Action |
|---------|--------|
| TypeScript error | Fix the type error, re-verify |
| Test failure | Check if it's the changed code (fix) or pre-existing (note in report) |
| Wrong output | Debug: check assumptions, re-read the code, fix, re-verify |
| Bug not fixed | Go back to Step 2 — you may have misunderstood the problem |

**3 attempts max.** If verification fails after 3 attempts, stop and report
to the user. This is not a spec-executor task — 3 retries is the limit.

---

## Step 5: Commit

Commit with a structured message. The format:

```
<type>: <short description>

<one line explaining what and why>
```

Types:

| Type | When |
|------|------|
| `fix` | Bug fix |
| `feat` | New feature (small) |
| `chore` | Config, deps, tooling |
| `refactor` | Code restructure (behavior preserved) |
| `style` | CSS, formatting, visual-only |
| `docs` | Documentation |
| `test` | Adding/fixing tests |

Examples:

```
fix: handle null user in session middleware

Null user caused crash when middleware accessed user.id.
Now returns early with 401 if user is null.
```

```
chore: bump zod from 3.22 to 3.24

Bumps the zod dependency. No breaking changes in our usage
(the upgraded validation schemas remain compatible).
```

Commit command:

```bash
git add -A
git commit -m "fix: handle null user in session middleware

Null user caused crash when middleware accessed user.id.
Now returns early with 401 if user is null."
```

---

## Step 6: Report

Present a minimal report:

```
✅ quick-execute: <description>

Files changed:
  - src/lib/auth/middleware.ts — added null check

Verification:
  - `bun test --filter middleware` → 3/3 passing
  - Manual: `curl http://localhost:3800/api/auth` → 401 as expected

Commit: abc1234 — fix: handle null user in session middleware

Next steps: Nothing needed. Change is committed and verified.
```

If something was deferred or noted during implementation:

```
⚠ Deferred:
  - The adjacent `handleRoleCheck` function also has the same null
    pattern, but fixing it is out of scope for this change.
```

---

## When Quick-Execute Fails

### Task is actually complex (Step 1 failure)

You started quick-execute but discovered the task is bigger than expected.
This can happen when:

- Reading the code reveals the change touches more files than estimated
- The requirements are ambiguous
- The change has downstream effects you didn't anticipate

**Action:** Stop. Report what was discovered and switch to `spec-creator`:

```
⛔ Quick-execute aborted — task is larger than estimated.

Initial estimate: 1 file, 15 min
Actual scope:    3 files + 2 test files, unknown effort

Issue: The auth middleware change requires updating both the
middleware.ts and the session store, which affects 2 other routes.

Switching to spec-creator for a proper plan.
```

### Verification fails consistently (Step 4 failure)

```bash
❌ Quick-execute failed — verification failing after 3 attempts.

Attempt 1: TypeScript error — fixed the type
Attempt 2: Test failing — wrong expected output
Attempt 3: Still failing — root cause not understood

Next: Recommend debugging skill or manual investigation.
```

---

## Safety Rules

| Rule | Why |
|------|-----|
| Always gate before executing | Prevents using the wrong tool for the job |
| Never claim "done" without fresh verification | Keeps you honest — no "should work" |
| Never refactor adjacent code | Scope creep is the biggest risk of quick-execute |
| Max 3 verification attempts | If it takes more, you need a different approach |
| Never commit on main/master | Always on a branch |
| Always close Kimi sessions | Don't leave browser sessions dangling |
| Always note deferred work | Prevents losing track of things you chose not to fix |

---

## Integration

**Pipeline position:**

```
small/clear task → quick-execute
ambiguous/large task → spec-creator → ...
```

**Related skills (defined in the same library):**

| Skill | When to use instead |
|-------|---------------------|
| `spec-creator` | When the task doesn't qualify for quick-execute (any gate criterion fails) |
| `fix-bug` | When you need systematic root cause analysis — not just a known fix |
| `explore` | When you need to understand unfamiliar code before deciding what to change |
| `spec-executor` | When the task became larger than expected and needs proper execution |

---

## Summary Checklist

Before reporting done:

- [ ] Task qualified for quick-execute (all gating criteria passed)
- [ ] Files were read and understood before implementation
- [ ] Change was implemented (edit/write)
- [ ] Verification was run (fresh evidence, not assumption)
- [ ] Tests pass (relevant tests, at minimum)
- [ ] Commit was made with structured message
- [ ] No dangling Kimi WebBridge sessions
- [ ] Report delivered
