---
name: refactor
description: "\"Behavior-preserving code restructuring. Given a current state and a target design: understand the current code, plan incremental steps, execute one step at a time, and verify behavior preservation after each step (tests pass, output identical). Prevents scope creep and regression.\""
---

# Refactor

Restructure existing code without changing its behavior. Every step must
preserve the external contract — same inputs, same outputs, same side
effects.

**Core principle:** Make one structural change. Verify it preserved behavior.
Repeat. Never combine restructuring with behavioral change.

---

## When to Use

| Trigger | Example |
|---------|---------|
| Code is hard to understand | A 300-line function with nested conditionals |
| Adding a new feature requires untangling existing code first | "I need to extract this middleware logic before I can add the guest path" |
| Code has duplication | Same validation logic in 3 route handlers |
| Module boundaries are blurred | "The auth middleware also handles session management" |
| A type needs to change | "We need to migrate from `any` to a proper discriminated union" |
| Tech debt repayment | "This file has 5 `eslint-disable` comments" |

**Don't use when:** you're adding features (use `spec-creator`/`quick-execute`), fixing a bug (use `fix-bug`), or making cosmetic changes that don't affect structure.

---

## Critical Rule: Never Combine Refactoring with Feature Work

```
BAD:  "Refactor the middleware AND add guest checkout support"
      → If a test fails, is it the refactor or the new feature?
      → Can't ship one without the other
      → Regression is harder to isolate

GOOD: "Refactor the middleware" → verify → commit
      "Add guest checkout support" → verify → commit
      → Each commit has a single purpose
      → Can ship or revert independently
      → Regression is trivial to bisect
```

**If the user asks for refactoring + feature in one request:** split it.
Run `refactor` first, then `spec-creator` or `quick-execute` for the
feature change.

---

## The Flow

```
┌──────────────────────────────────────────────────────┐
│  1. Understand current state                         │
│     Read the code, identify responsibilities         │
│                                                      │
│  2. Design target state                              │
│     Write the desired structure (pseudocode/outline) │
│                                                      │
│  3. Find the seam                                    │
│     Identify safe insertion points                   │
│                                                      │
│  4. Plan incremental steps                           │
│     Each step is reversible and verifiable            │
│                                                      │
│  5. Execute one step at a time                       │
│     change → verify → commit → next                  │
│                                                      │
│  6. Verify the whole                                 │
│     Full test suite, final structure dump            │
└──────────────────────────────────────────────────────┘
```

---

## Step 1: Understand Current State

Read the code fully before planning any changes.

### What to identify

| What | Example finding |
|------|----------------|
| **Responsibilities** | This function does: auth check (A), data formatting (B), and logging (C) |
| **Side effects** | Writes to DB, sends email, modifies global state |
| **Callers + dependents** | Called by: guest route, order route, admin route (3 callers) |
| **Types + interfaces** | Takes `Request, NextFunction`, returns `void` |
| **Internal dependencies** | Uses helper `formatOrder()` from `src/lib/format.ts` |
| **External dependencies** | Calls `db.users.findById()`, `slack.sendMessage()` |
| **Test coverage** | `middleware.test.ts` covers the main path, misses error cases |

### Document the contract

Write down what the code MUST still do after the refactor:

```bash
# Current callers
grep -rn "extractUserData" src/ --include="*.ts" | grep -v "test\|__tests__\|node_modules"

# Current behavior — trace one call
# (look at the test to see expected behavior)
bun test --filter "extractUserData"
```

**Output:** A bullet list of everything the code does, grouped by
responsibility. This becomes your **behavior preservation checklist**.

```markdown
### Behavior Preservation Checklist

Must preserve (for `authMiddleware`):
- [ ] Rejects unauthenticated requests with 401
- [ ] Attaches user to req.user for authenticated requests
- [ ] Calls next() after processing
- [ ] Logs auth failures to the audit log
- [ ] Skips whitelisted routes (login, health, docs)
```

---

## Step 2: Design Target State

Describe the desired structure. Don't write implementation — write the
signature, responsibilities, and relationships.

### Format

```markdown
### Target State: authMiddleware refactor

Responsibilities:
- Middleware → only auth decision (authenticated? → attach user or 401)
- Extraction logic → moved to separate module `auth/extract-user.ts`
- Logging → handled by middleware caller, not middleware itself

New files:
- `src/lib/auth/decide-auth.ts` — pure function: `(req) → { user | null, reason? }`
- `src/lib/auth/attach-user.ts` — middleware wrapping decide-auth

Deleted files: none

Changed files:
- `src/lib/auth/middleware.ts` — slimmed to orchestration only
```

---

## Step 3: Find the Seam

Identify **how** to insert the new structure without breaking the old one.

A "seam" is a place where the code has a natural boundary:

| Seam type | Example | Refactoring technique |
|-----------|---------|----------------------|
| **Type boundary** | `FormData` vs `ApiPayload` | Extract adapter at the boundary |
| **Pure function** | `validateEmail(email: string): boolean` | Extract, no side effects → safe to move |
| **Middleware boundary** | Express middleware chain | Extract one middleware into multiple |
| **Export boundary** | What the module exports vs internal | Extract internal helpers, keep same exports |
| **Test boundary** | What the tests exercise | Test the extracted function directly |

For each seam, ask:
1. Can I extract this without changing callers? → Yes → good seam
2. Will tests still pass after extraction? → Yes → good seam
3. Is the extracted function testable in isolation? → Yes → good seam

---

## Step 4: Plan Incremental Steps

Each step must be:
- **One structural change** (extract a function, split a file, rename a module)
- **Verifiable** (tests pass after each step)
- **Reversible** (git revert is sufficient)
- **Independent** (doesn't require later steps to work)

### Example plan

```markdown
### Steps

1. Extract `validateEmail()` into `src/lib/validation.ts`
   - Pure extraction, no caller changes
   - Verify: tests pass, imports work

2. Extract `formatUserResponse()` into `src/lib/format/user.ts`
   - Extract, add tests for the new function
   - Verify: tests pass, format is identical

3. Split `middleware.ts` into `auth-check.ts` + `condition-check.ts`
   - New files, middleware.ts re-exports both
   - Verify: middleware.test.ts still passes (covers both)

4. Remove `formatUserResponse()` from the original file
   - Delete the old code, update the import in caller
   - Verify: tests pass
```

### Avoid these step patterns

| Bad step | Why it's bad | Better |
|----------|-------------|--------|
| "Refactor middleware, add tests, rename variables, extract helpers" | 4 changes, can't verify each | 4 separate steps |
| "Move all utils to src/lib/" | Too big, can't isolate failures | One function at a time |
| "Extract and improve the function" | "Improve" is a behavioral change | Extract first (refactor) → improve later (feature) |

---

## Step 5: Execute One Step at a Time

For each step in the plan:

### 5a. Implement the change

Make the smallest structural change possible. One extraction, one rename,
one module split — not more.

### 5b. Verify behavior preservation

```bash
# 1. Type check
bun run typecheck 2>/dev/null || npx tsc --noEmit

# 2. Run the tests that cover this code
bun test --filter "middleware"
bun test --filter "auth"

# 3. If the refactored code has a feedback loop, run it
curl -s http://localhost:3800/api/orders | grep -q "data" && echo "OK" || echo "FAIL"
```

**Verification must go GREEN** before proceeding.

### 5c. If verification fails

| Failure | Action |
|---------|--------|
| TypeScript error | Fix immediately — either the extraction missed a type dependency, or the new signature is wrong |
| Test failure in the changed code | Revert to the previous commit, re-examine the step, try again |
| Test failure in UNCHANGED code | NEW: a dependency leaked. Revert, check if the step broke a shared interface. |
| Wrong output | Revert. The structural change affected behavior. Split into smaller steps or redesign. |

If a step fails verification, **revert it entirely** (`git checkout -- .` or
`git stash`). Don't try to fix in place with the change half-applied.

### 5d. Commit

```bash
git add -A
git commit -m "refactor: extract validateEmail into src/lib/validation.ts

Behavior preserved (tests pass, output identical, no new features).
Extracted pure function for reuse in guest checkout (next step).

No behavioral changes: only moved code + added direct tests."
```

**After each commit:** Pause and confirm the commit is correct before moving
to the next step.

---

## Step 6: Verify the Whole

After all steps are done:

```bash
# Full type check
bun run typecheck

# Full test suite
bun run test

# Any E2E or integration tests
bun run test:e2e 2>/dev/null
```

### Final structure check

```bash
# Verify the expected structure exists
ls -la src/lib/auth/
ls -la src/lib/format/
```

### Review against the plan

- [ ] All steps from the plan are complete
- [ ] Behavior preservation checklist is all ✅ 
- [ ] No files remain from intermediate steps (extracted functions removed from original files)
- [ ] All imports updated
- [ ] All tests pass

---

## Quick Reference

| Step | Goal | Key check | If it fails |
|------|------|-----------|-------------|
| 1 | Understand current code | Behavior preservation checklist | Read more files |
| 2 | Design target | Clear responsibilities per module | Simplify target |
| 3 | Find seam | Natural boundary exists | Split target into smaller modules |
| 4 | Plan steps | Each step is one change | Split the step |
| 5 | Execute | Verify after each step | Revert step, try again |
| 6 | Final verify | Full test suite passes | Don't skip this |

---

## Integration

**Pipeline position:**

```
refactor → quick-execute / spec-creator
  (structural change) → (feature/bugfix on the new structure)
```

If the refactor was a prerequisite for a feature, run the feature next:

```
refactor: middleware → verify → commit
spec-creator: add guest checkout → spec-executor → spec-finish
```

**Related skills:**

| Skill | When to use |
|-------|-------------|
| `spec-creator` | When the refactor target is complex or the refactor IS the feature request |
| `quick-execute` | After refactor, to add the small feature on the new structure |
| `explore` | Before refactor, to understand the codebase and find the best seam |
| `fix-bug` | When a bug is discovered during refactoring — stop refactoring, fix the bug first |

---

## Safety Rules

| Rule | Why |
|------|-----|
| Never combine refactoring with feature work | One change at a time keeps verification clean |
| Never skip the behavior preservation checklist | Without it, you don't know what "still works" means |
| Never commit if tests fail | Each commit must be a valid state |
| Never "fix forward" on a failed refactor step | Revert to the last good state, try again |
| Never rename without updating all references | Name changes are structural — grep every occurrence |
| Never extract if you can't test the extracted function | If there's no seam for a test, there's no seam for extraction |
| Never leave dead code | If the old function is no longer called, delete it |
| Never skip full test suite at the end | Each step's verification was narrow — the full suite catches cross-step interactions |
