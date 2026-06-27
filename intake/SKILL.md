---
name: intake
description: "\"Ingest a task from an external source (Linear ticket, GitHub issue, Slack message, or free-form description) and produce a structured brief. Routes the result to the right pipeline stage: quick-execute for small fixes, spec-creator for complex work, or fix-bug for bug reports.\""
---

# Intake

Transform unstructured input into a structured, actionable brief. Given a
ticket URL, a Slack message, a Linear issue, or a raw description, this skill
produces a concise summary with classification, scope, effort estimate, and
a recommended next step.

**Core principle:** One pass, structured output. Read the source once,
classify it, estimate it, route it. No back-and-forth.

---

## When to Use

| Trigger | Example |
|---------|---------|
| Vivek sends a Linear ticket | "Can you look at ORD-47?" |
| GitHub issue assigned to you | `gh issue view 123` |
| Slack message about a bug | "The checkout page is showing wrong totals" |
| You find something to fix | "I noticed the session timeout is too short" |
| Feature request from chat | "We need a way to export orders as CSV" |

**Don't use when:** you already have a clear, scoped task that you understand
fully — just use `quick-execute` or `spec-creator` directly.

---

## The Flow

```
Input (URL / text / description)
  │
  ├── Step 1: Fetch source content
  │     Linear → read ticket
  │     GitHub → read issue
  │     Slack → read message context
  │     Plain text → use as-is
  │
  ├── Step 2: Classify
  │     bug | feature | chore | question | config
  │
  ├── Step 3: Assess scope + effort
  │     XS (<30 min) | S (1-2h) | M (2-4h) | L (4-8h) | XL (>8h)
  │
  ├── Step 4: Route to pipeline stage
  │     quick-execute | spec-creator | fix-bug | report back
  │
  └── Step 5: Produce brief
        Structured summary + recommended next step
```

---

## Step 1: Fetch Source Content

### From Linear

If the source is a Linear ticket URL (e.g., `https://linear.app/nexg/issue/ORD-47/...`):

```bash
# If Linear CLI is available
linear issue view ORD-47 --format json

# If using ax skills
ax_skill_run linear/issue-get params="issueId=ORD-47"
```

Extract: title, description, priority, assignee, status, labels, comments.

### From GitHub

```bash
# If gh CLI is available
gh issue view 123 --json title,body,labels,assignee,state,comments

# Or from URL: https://github.com/owner/repo/issues/123
gh issue view https://github.com/nexg/erestro/issues/123 --json title,body,labels
```

### From Slack message

If source is a Slack message (from Vivek or others):

```bash
# If ax Slack skill is available
ax_skill_run slack/message-get params="channel=C01...ts=123..."
```

Or use the message text directly as provided.

### From plain text

Use the description as-is. If it's vague (e.g., "fix the checkout bug"),
note the ambiguity in the brief — don't guess.

---

## Step 2: Classify

Classify the task into exactly one category:

| Category | Definition | Example |
|----------|-----------|---------|
| **bug** | Something that exists but doesn't work as expected | "Guest checkout crashes with 500" |
| **feature** | Something new that doesn't exist yet | "Add CSV export for orders" |
| **chore** | Maintenance, deps, config, tooling | "Bump zod to 3.24" |
| **question** | Needs research, not implementation | "Why is the order count wrong?" |
| **config** | Value change, flag toggle, env var | "Increase session timeout to 24h" |

### Bug/Feature/Question Triaging

If it's unclear whether something is a bug or a feature:

| Test | Bug | Feature |
|------|-----|---------|
| Did this ever work? | Yes → bug | No → feature |
| Was there an explicit requirement? | Behavior diverges | New requirement |
| Is there a regression? | Yes → bug | N/A |

If still unclear, mark as `question` and note the ambiguity.

---

## Step 3: Assess Scope + Effort

Use the same effort scale as `spec-creator`:

| Effort | Meaning | Examples from similar work |
|--------|---------|---------------------------|
| **XS** | <30 min, 1-2 files, low risk | Config change, typo, one-line fix |
| **S** | 1-2 hours, 2-3 files | Small feature, simple bug fix |
| **M** | 2-4 hours, 3-5 files | Multi-file feature, moderate refactor |
| **L** | 4-8 hours, 5-10 files | New subsystem, cross-cutting change |
| **XL** | >8 hours, cross-service | Migration, new service, major feature |

**How to estimate quickly:**

```bash
# Look at similar work in the codebase
git log --oneline --grep="guest" --since="2026-01-01" | wc -l
git log --oneline --diff-filter=A --name-only --since="2026-01-01" | grep -c "checkout"
```

If you can't estimate confidently (unfamiliar codebase, vague description),
mark as `?` and note the uncertainty.

---

## Step 4: Route

Based on category + effort + clarity, route to the right pipeline stage:

| Classification | Effort | Route to |
|---------------|--------|----------|
| bug | XS-S | `fix-bug` |
| bug | M+ | `fix-bug` (or `spec-creator` if scope is unclear) |
| feature | XS | `quick-execute` (if passes gating criteria) |
| feature | S-M | `spec-creator` |
| feature | L-XL | `spec-creator` (may need decomposition) |
| chore | XS | `quick-execute` |
| chore | S+ | `spec-creator` |
| question | any | `explore` (research first, then decide) |
| config | XS | `quick-execute` |
| config | S+ | `spec-creator` |

If the classification or effort is uncertain, route to `explore` first
to gather more information.

---

## Step 5: Produce Brief

Output a structured brief. If using a `ax_draft` channel, use it. Otherwise
output inline.

```markdown
## Intake Brief

**Source:** Linear ORD-47 — "Guest checkout crashes on submit"
**Classification:** bug
**Effort estimate:** S (1-2 hours)
**Route to:** fix-bug

### Summary

Guest users get a 500 error when submitting the checkout form.
The error is in `POST /api/orders/guest` — seems related to null
user_id in the order creation handler.

### Key Details

- Affects all guest orders placed since deploy v2.3.1
- Registered users are unaffected
- Stack trace points to `src/app/api/orders/guest/route.ts:42`
- No recent changes to the file — suspect upstream type change

### Recommended Next Step

```bash
ax_skill_run fix-bug params="description=Guest checkout 500 error on submit"
```

### Open Questions

- [ ] Can this be reproduced locally, or only on staging?
- [ ] Is there a known-good commit to compare against?
```

---

## Integration

**Pipeline position:**

```
input → intake → routing
               ├── quick-execute   (XS chore/config/clear fix)
               ├── spec-creator    (S+ feature, ambiguous task)
               ├── fix-bug         (bug)
               └── explore         (question, unclear scope)
```

**Related skills (defined in the same library):**

| Skill | When to use after intake |
|-------|--------------------------|
| `quick-execute` | Routed small/clear task |
| `spec-creator` | Routed complex/ambiguous task |
| `fix-bug` | Routed bug report |
| `explore` | Routed question or unclear scope |
| `spec-executor` | After spec-creator produces a spec |

---

## Safety Rules

| Rule | Why |
|------|-----|
| Always classify before estimating | Classification determines the effort scale and routing |
| Never guess if source is unclear | Mark as `?` — wrong routing wastes more time than asking |
| Never modify code | This skill is read-only — briefs don't change files |
| Never skip Step 4 (routing) | The brief must have a clear next step or it's not actionable |
