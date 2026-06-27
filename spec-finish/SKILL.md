---
name: spec-finish
description: "\"After spec execution completes (all tasks done, tests passing), guide completion by presenting structured options: merge locally, push + PR, keep branch, or discard. Detects environment (worktree vs normal repo) and handles cleanup properly.\""
---

# Spec Finish

Complete development work after spec execution. Run this after all spec tasks
are done, tests pass, and verification is complete.

**Core principle:** Verify tests → Detect environment → Present options →
Execute choice → Clean up.

---

## When to Use

This skill runs after `spec-executor` (or direct implementation) when **all**
of these are true:

- Implementation tasks are complete
- Verification passed (or known failures are documented)
- Tests pass (or known regressions are documented)
- The user needs to decide what happens next: merge, PR, keep, or discard

---

## The Process

### Step 1: Verify Tests

Before offering any options, run the project's test suite:

```bash
cd <worktree-or-repo>
# Try in order of likelihood:
bun run test 2>/dev/null || bun test 2>/dev/null || \
npm test 2>/dev/null || npx vitest run 2>/dev/null || \
cargo test 2>/dev/null || go test ./... 2>/dev/null || \
pytest 2>/dev/null || echo "No test runner found — check package.json"
```

**If tests fail:** Report failures and offer choices:
```
Tests: ❌ 3 failed, 39 passed

Failures:
- test/auth/middleware.test.ts:24 — expected 200, got 401
- test/checkout/guest.test.ts:56 — timeout
- test/admin/orders.test.ts:12 — missing field

Options:
1. Fix tests and re-run verification
2. I know about these — show the finishing options anyway
```

If the user chooses option 2, proceed. Otherwise, fix tests first.

**If tests pass:** Continue to Step 2.

### Step 2: Detect Environment

Determine workspace state:

```bash
GIT_DIR=$(cd "$(git rev-parse --git-dir)" 2>/dev/null && pwd -P 2>/dev/null)
GIT_COMMON=$(cd "$(git rev-parse --git-common-dir)" 2>/dev/null && pwd -P 2>/dev/null)
WORKTREE_PATH=$(git rev-parse --show-toplevel 2>/dev/null)
BRANCH_NAME=$(git branch --show-current 2>/dev/null)
```

This determines which options menu to show and how cleanup works:

| State | Menu | Cleanup |
|-------|------|---------|
| `$GIT_DIR == $GIT_COMMON` (normal repo) | Full 4 options | No worktree to clean up |
| `$GIT_DIR != $GIT_COMMON` + named branch | Full 4 options | Provenance-based worktree cleanup |
| `$GIT_DIR != $GIT_COMMON` + detached HEAD | Reduced 3 options (no merge) | Externally managed — don't clean up |
| No git repo found | Report: "Not a git repository — nothing to finish" | — |

### Step 3: Determine Base Branch

```bash
git merge-base HEAD main 2>/dev/null || git merge-base HEAD master 2>/dev/null || echo "unknown"
```

If the base branch isn't `main` or `master`, ask the user.

### Step 4: Present Options

**Normal repo and named-branch worktree — present exactly these 4 options:**

```
Spec execution complete. What would you like to do?

1. Merge back to <base-branch> locally
2. Push and create a Pull Request
3. Keep the branch as-is (I'll handle it later)
4. Discard this work

Which option?
```

**Detached HEAD — present exactly these 3 options:**

```
Spec execution complete. You're on a detached HEAD (externally managed workspace).

1. Push as new branch and create a Pull Request
2. Keep as-is (I'll handle it later)
3. Discard this work

Which option?
```

Keep options concise. Don't add explanation unless asked.

### Step 5: Execute Choice

#### Option 1: Merge Locally

```bash
# Get main repo root (safe CWD)
MAIN_ROOT=$(git -C "$(git rev-parse --git-common-dir)/.." rev-parse --show-toplevel 2>/dev/null)
cd "$MAIN_ROOT" || cd "$(git rev-parse --show-toplevel)"

# Merge
git checkout <base-branch>
git pull
git merge <feature-branch>

# Verify tests on merged result
<test command>

# If tests pass: cleanup worktree, delete branch
# If tests fail: abort merge, report
```

After successful merge + test verification:
1. Clean up worktree (Step 6)
2. Delete the branch: `git branch -d <feature-branch>`

#### Option 2: Push and Create PR

```bash
git push -u origin <feature-branch>
```

Do NOT clean up worktree — the user needs it for PR iteration.

#### Option 3: Keep As-Is

Report: "Keeping branch `$BRANCH_NAME`. Worktree preserved at `$WORKTREE_PATH`."

Don't clean up worktree.

#### Option 4: Discard

**Confirm first:**

```
This will permanently delete:
- Branch: <name>
- Commits: <sha1>, <sha2>, ...
- Worktree at: <path>

Type 'discard' to confirm.
```

Wait for exact confirmation. If confirmed:
1. Clean up worktree (Step 6)
2. Force-delete branch: `git branch -D <feature-branch>`

### Step 6: Cleanup Workspace

Only runs for Options 1 and 4. Options 2 and 3 always preserve the worktree.

```bash
GIT_DIR=$(cd "$(git rev-parse --git-dir)" 2>/dev/null && pwd -P 2>/dev/null)
GIT_COMMON=$(cd "$(git rev-parse --git-common-dir)" 2>/dev/null && pwd -P 2>/dev/null)
WORKTREE_PATH=$(git rev-parse --show-toplevel 2>/dev/null)
```

**If `$GIT_DIR == $GIT_COMMON`:** Normal repo, no worktree to clean up. Done.

**If worktree path is under `nexg/.worktrees/` or `.worktrees/`:** We own this worktree.

```bash
MAIN_ROOT=$(git -C "$(git rev-parse --git-common-dir)/.." rev-parse --show-toplevel 2>/dev/null)
cd "$MAIN_ROOT"
git worktree remove "$WORKTREE_PATH"
git worktree prune  # Clean up stale registrations
```

**Otherwise:** The host environment owns this workspace. Leave it in place.

---

## Quick Reference

| Option | Merge | Push | Keep Worktree | Cleanup Branch |
|--------|-------|------|---------------|----------------|
| 1. Merge locally | ✅ | — | — | ✅ (soft) |
| 2. Create PR | — | ✅ | ✅ | — |
| 3. Keep as-is | — | — | ✅ | — |
| 4. Discard | — | — | — | ✅ (force) |

---

## Common Mistakes

- **Skipping test verification.** Always run tests before offering options.
- **Open-ended questions.** Never ask "What should I do next?" — present exactly 4 structured options.
- **Cleaning up worktree for Option 2.** User needs it for PR iteration.
- **Deleting branch before removing worktree.** `git branch -d` fails because the worktree still references the branch. Remove worktree first.
- **Running `git worktree remove` from inside the worktree.** Always cd to main repo root first.
- **No confirmation for discard.** Require exact "discard" text.
- **Cleaning up harness-owned worktrees.** Only clean worktrees under `.worktrees/` or `nexg/.worktrees/`.

---

## Safety Rules

| Rule | Why |
|------|-----|
| Always verify tests before offering options | Merging broken code wastes time |
| Never merge without verifying tests on result | Same |
| Never delete work without typed "discard" confirmation | Accidental data loss |
| Never force-push without explicit request | Destructive |
| Never remove worktrees you didn't create (provenance check) | Phantom harness state |
| Never run `git worktree remove` from inside the worktree | Silent failure |
| Always cd to main repo root before worktree removal | Command succeeds |
| Always run `git worktree prune` after removal | Self-healing stale registrations |

---

## Integration

This skill is the last step in the spec pipeline:

```
spec-creator → spec-executor OR subagent-driven-development → spec-finish
```

Run it after implementation and verification are complete. If the user wants
to continue iterating on the branch, they don't need this skill yet.
