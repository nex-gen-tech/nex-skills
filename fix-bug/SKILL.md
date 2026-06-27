---
name: fix-bug
description: "\"Systematic bug fixing workflow. Given a bug report or unexpected behavior: reproduce → build feedback loop → root cause analysis → fix → regression check → cleanup. No guess-and-check. Every fix is backed by a replicable proof.\""
---

# Fix Bug

Fix bugs systematically. The guess-and-check approach (try a fix, see if
it works, try another) wastes time and introduces new bugs. This skill
gives you a reproducible, evidence-based workflow.

**Core principle:** No fix without root cause. If you haven't traced the
exact fault path, any fix is a guess.

---

## When to Use

| Trigger | Example |
|---------|---------|
| A bug report (from Vivek, GitHub, Linear, Slack) | "Guest checkout returns 500" |
| Unexpected behavior during development | "The form submits but the data is empty" |
| Test failure you didn't expect | "Middleware test started failing after deploy" |
| Regression in staging/production | "Orders created after deploy v2.3 are missing timestamps" |
| Performance degradation | "Page load went from 200ms to 2s" |

**Don't use when:** the fix is obvious and already verified (use
`quick-execute` instead), or when the behavior is expected (config change,
not a bug).

---

## The Flow

```
Bug report
  │
  ├── Phase 1: Reproduce + Build Feedback Loop
  │     Create a fast, reliable, red-capable pass/fail signal
  │
  ├── Phase 2: Minimise
  │     Shrink the repro to the smallest scenario that still fails
  │
  ├── Phase 3: Hypothesise
  │     Generate 3-5 ranked falsifiable hypotheses
  │
  ├── Phase 4: Instrument + Isolate
  │     Test hypotheses one at a time, narrow to root cause
  │
  ├── Phase 5: Fix + Regression Test
  │     Write regression test (if seam exists), fix, verify
  │
  └── Phase 6: Cleanup + Post-mortem
        Remove instrumentation, document root cause
```

**You must complete each phase before proceeding to the next.**

---

## Phase 1: Reproduce + Build Feedback Loop

**This is the most important phase.** A fast, reliable pass/fail signal for
the bug is everything. Without it, you're guessing.

### 1a. Read the error carefully

```bash
# Full error message
# Stack trace
# Line numbers, file paths, error codes
# Don't skip past anything — errors often contain the exact solution
```

### 1b. Reproduce consistently

| Verdict | Action |
|---------|--------|
| Reproduces reliably every time | Proceed |
| Reproduces sometimes (flaky) | Loop the trigger 100×, raise reproduction rate until debuggable |
| Cannot reproduce | Gather more data: logs, input, environment. Do NOT guess. |
| Only in production | Add temporary instrumentation, capture a real input |

### 1c. Build the feedback loop

This is a script, test, or command that:
- **Drives the bug code path** — exercises the exact scenario
- **Asserts the user's symptom** — goes RED on the bug, goes GREEN when fixed
- **Is deterministic** — same verdict every run
- **Is fast** — seconds, not minutes
- **Is agent-runnable** — you can run it unattended

Try these in order:

1. **Failing test** at the closest seam (unit, integration, e2e)
2. **curl / HTTP script** against a running dev server
3. **CLI invocation** with a fixture, diffing against known-good output
4. **Headless browser** via Kimi WebBridge — navigate, interact, assert
5. **Throwaway harness** — minimal code path with mocked deps
6. **Bisection harness** — if the bug appeared between two known commits

```bash
# Example: curl-based feedback loop
curl -s -X POST http://localhost:3800/api/orders/guest \
  -H 'Content-Type: application/json' \
  -d '{"items":[{"menuItemId":"1","qty":2}]}' \
  | grep -q "orderId" && echo "GREEN: order created" || echo "RED: no orderId"
```

### Phase 1 completion criteria

- [ ] The feedback loop drives the **exact bug code path**
- [ ] It asserts the **user's specific symptom** (not a nearby failure)
- [ ] It goes RED on the bug (you've watched it fail)
- [ ] It's deterministic (or high-enough reproduction rate for flakes)
- [ ] It's fast (<30s per run)

**Do not proceed to Phase 2 without this.** If you catch yourself reading
code to build a theory before this loop exists — stop. That's the exact
failure this skill prevents.

---

## Phase 2: Minimise

Shrink the reproduction to the **smallest scenario that still goes RED**.

### Process

```
Start with the full repro
  → Remove one element (input, caller, config, step)
  → Run the loop
  → If still RED → keep the removal (not load-bearing)
  → If GREEN → put it back (it IS load-bearing)
  → Repeat until every remaining element is load-bearing
```

### Example

```bash
# Original: Full checkout flow with 5 menu items
curl ... -d '{"items":[{"menuItemId":"1","qty":2},{"menuItemId":"2","qty":1},{"menuItemId":"3","qty":1}]}'

# Step 1: Reduce to 1 item → still RED → good
curl ... -d '{"items":[{"menuItemId":"1","qty":2}]}'

# Step 2: Remove qty field → goes GREEN → qty IS load-bearing
curl ... -d '{"items":[{"menuItemId":"1"}]}'
```

### Phase 2 completion criteria

- [ ] Every remaining element is load-bearing (removing any one makes it GREEN)
- [ ] The minimal repro is small enough to reason about in one pass

The minimal repro becomes your regression test in Phase 5.

---

## Phase 3: Hypothesise

Generate **3-5 ranked hypotheses** before testing any. Single-hypothesis
thinking anchors on the first plausible idea and misses the real cause.

### Hypothesis format

```
If <X> is the root cause, then <changing Y> will make the bug disappear.
```

Each hypothesis must be **falsifiable** — you must be able to state the
prediction it makes. If you can't state the prediction, it's a vibe —
discard it or sharpen it.

### Example

```
Given: Guest checkout returns 500 on POST /api/orders/guest

H1: The order handler tries to access req.user.id, but req.user is null
    for unauthenticated requests.
    Prediction: Adding a null check on req.user will fix the 500.

H2: The guest route is not whitelisted in the auth middleware, so the
    middleware rejects the request before it reaches the handler.
    Prediction: Adding the guest route to the middleware whitelist will
    fix the 500.

H3: The database schema requires a user_id FK, but guest orders don't
    have one, causing the INSERT to fail.
    Prediction: Making user_id nullable or providing a default guest
    user_id will fix the 500.
```

### Show the list to the user

Present the ranked hypotheses. The user may have domain knowledge that
re-ranks instantly ("we just deployed a middleware change").

---

## Phase 4: Instrument + Isolate

Test hypotheses one at a time. Each probe must map to a specific prediction.

### Tool preference

1. **Debugger / REPL** — if available, one breakpoint beats ten logs
2. **Targeted log** at the boundary that distinguishes hypotheses
3. **Quick code change** — add a check, run the loop, revert

### One variable at a time

```bash
# H1 test: Add null check on req.user
# → Make the change → Run the loop → Check result

# If GREEN (fix works): H1 is confirmed
# If still RED: revert the change, test H2
```

### Tag debug logs

```bash
# Tag every temporary log with a unique prefix
console.log("[DEBUG-a4f2] req.user:", req.user);
console.log("[DEBUG-a4f2] middleware decision:", decision);
```

Cleanup at the end is a single grep: `grep -rn "\[DEBUG-" src/`

### 3-strike rule

| Attempt | Action |
|---------|--------|
| 1st fix attempt | Test H1. If wrong → revert, test H2 |
| 2nd fix attempt | Test H2. If wrong → revert, test H3 |
| 3rd fix attempt | Test H3. If wrong → STOP. Don't try a 4th fix. |

**After 3 failed hypotheses: STOP and question the architecture.**

```markdown
3 consecutive hypotheses failed. Each fix reveals:
- New shared state
- Coupling in unexpected places
- Multiple interacting causes

This suggests an architectural problem, not a simple bug.
Recommend: explore the architecture before attempting more fixes.
```

### Phase 4 completion criteria

- [ ] One hypothesis is confirmed (you made a change, the loop went GREEN)
- [ ] The root cause is identified (not just the symptom location)

---

## Phase 5: Fix + Regression Test

### 5a. Write the regression test (if a correct seam exists)

A correct seam is one where the test exercises the **real bug pattern**
as it occurs in production. If the only available seam is too shallow
(unit test that can't replicate the chain that triggered the bug), a
regression test there gives false confidence.

If a correct seam exists:

```bash
# 1. Write the failing regression test
# 2. Run it → confirm it fails (RED)
# 3. Apply the fix (from Phase 4)
# 4. Run it → confirm it passes (GREEN)
# 5. Commit the test + fix together
```

If no correct seam exists, note it. The inability to write a regression
test for a confirmed bug is architecture debt. Flag it in the report.

### 5b. Apply the fix

- **One change.** Fix the root cause, not the symptom. No "while I'm here" improvements.
- **No bundled refactoring.** Fix the bug, that's it.

### 5c. Verify against the original repro

Run the **original (un-minimised) feedback loop** from Phase 1 to confirm
the fix works in the real scenario, not just the minimised one.

```bash
# Original repro — the full, un-minimised version
curl -s -X POST http://localhost:3800/api/orders/guest ... | grep -q "orderId"
echo $?  # Must be 0
```

### 5d. Run related tests

```bash
# Run tests in the changed files and their dependents
bun test --filter "orders" --filter "guest" --filter "middleware"
```

### 5e. Commit

```bash
git add -A
git commit -m "fix: <root cause> in <component>

Root cause: <one-sentence explanation>
Fix: <what changed>
Regression test: <test name>

Fixes: <issue URL if applicable>"
```

---

## Phase 6: Cleanup + Post-mortem

Required before declaring done:

- [ ] Original repro no longer reproduces (re-run the Phase 1 loop)
- [ ] Regression test passes (or absence of seam is documented)
- [ ] All `[DEBUG-...]` instrumentation removed (`grep -rn "\[DEBUG-" src/`)
- [ ] Throwaway scripts/harnesses deleted
- [ ] Root cause is documented in the commit message (so the next debugger learns)

### Architecture debt

Ask: **What would have prevented this bug?**

If the answer involves architectural change (no good test seam, tangled
callers, hidden coupling, missing input validation), recommend the fix:

```
Follow-up: Consider adding input validation to the guest order handler
to catch null user_id before it reaches the database layer. This pattern
would have prevented this bug class.
```

---

## Quick Reference

| Phase | Goal | Key activity | Exit criterion |
|-------|------|-------------|----------------|
| 1 | Feedback loop | Build a fast, red-capable pass/fail signal | Loop goes RED on the bug |
| 2 | Minimise | Shrink repro to load-bearing elements | Minimal repro, all elements load-bearing |
| 3 | Hypothesise | 3-5 falsifiable hypotheses | Ranked list with predictions |
| 4 | Isolate | Test one hypothesis at a time | Root cause confirmed |
| 5 | Fix | Regression test + fix + verify | Original repro goes GREEN |
| 6 | Cleanup | Remove instrumentation, document | No evidence of the temp work |

---

## Integration

**Pipeline position:**

```
bug report → fix-bug → commit
                 ↓
            (if 3 hypotheses fail) → explore → spec-creator
```

**Related skills:**

| Skill | When to use |
|-------|-------------|
| `quick-execute` | When the fix is already known and verified — skips the entire debugging workflow |
| `explore` | Before fix-bug if you need to understand unfamiliar code |
| `intake` | Before fix-bug if the bug report came from an external source (Linear/GitHub/Slack) |
| `spec-creator` | After fix-bug if the investigation reveals a larger architectural change is needed |

---

## Safety Rules

| Rule | Why |
|------|-----|
| Never propose a fix before Phase 4 | Symptom fixes mask root causes |
| Never skip Phase 1 (feedback loop) | Without a loop, you can't verify ANYTHING |
| Never test multiple hypotheses at once | Can't isolate what fixed it |
| Always revert failed hypotheses | Failed attempts should not stay in the code |
| Never add untagged debug logs | `[DEBUG-XXXX]` prefix makes cleanup reliable |
| Max 3 hypothesis attempts | 3 failures = architectural problem |
| Always verify against original repro | Minimised repro may miss environment-specific issues |
| Always document root cause in commit message | Future debuggers need this context |
