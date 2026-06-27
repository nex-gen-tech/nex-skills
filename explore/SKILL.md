---
name: explore
description: "\"Codebase reconnaissance. Given a question, area of interest, or unfamiliar code, systematically read and synthesize structure, patterns, constraints, and findings. No code changes. Use before writing a spec, fixing a bug in unfamiliar code, or understanding a new area of the codebase.\""
---

# Explore

Systematically understand unfamiliar code. Given a question or area of
interest, this skill produces a structured summary of the relevant
codebase: what exists, how it works, what patterns and constraints apply,
and what you need to know before writing code.

**Core principle:** Understand before acting. Every line of exploration
saves 10 lines of rework.

---

## When to Use

| Trigger | Why explore first |
|---------|-------------------|
| "I need to fix something in a file I haven't read" | You'd fix wrong file/function without context |
| "How does X work?" | Need a structured answer, not scattered file reads |
| "Where should I add this feature?" | Need to find the right seam for the new code |
| "What's the architecture of module Y?" | Need to understand before modifying |
| Before writing a spec for an unfamiliar area | The spec's Context section depends on exploration |
| "What's causing this behavior?" | Need to trace data flow before diagnosing |
| "Is there an existing pattern for Z?" | Need to find prior art before implementing |

**Don't use when:** you're touching familiar code you've read recently, or
when `intake` already provides enough context.

---

## The Flow

```
Question / area of interest
  │
  ├── Step 1: Map the terrain
  │     Find entry points, key files, structure
  │
  ├── Step 2: Read key files
  │     Focus on interfaces, exports, data flow
  │
  ├── Step 3: Identify patterns
  │     Naming, error handling, testing style, config
  │
  ├── Step 4: Identify constraints
  │     Dependencies, assumptions, limitations
  │
  ├── Step 5: Synthesize findings
  │     Structured summary with file map
  │
  └── Step 6: Recommend next steps
        spec-creator | quick-execute | fix-bug | nothing
```

---

## Step 1: Map the Terrain

Start broad. Don't read individual files yet — understand the structure.

### For a directory area

```bash
# Top-level structure
ls -la src/lib/auth/

# Tree (2 levels deep, exclude node_modules)
find src/lib/auth -maxdepth 2 -type f -not -path "*/node_modules/*" | sort

# File sizes — what's the biggest file? (often the most complex)
find src/lib/auth -type f -not -path "*/node_modules/*" -exec wc -l {} + | sort -n
```

### For an existing feature

```bash
# Find all files that reference a concept
grep -rl "guest" src/ --include="*.ts" --include="*.tsx" | head -20

# Find routes/endpoints
grep -rn "app/api/" src/app/api/ --include="route.ts"

# Find component files
find src/components -name "*guest*" -type f
```

### For a repo root

```bash
# What's the project structure?
ls package.json tsconfig.json next.config.* src/
```

### Delegate large exploration

If the area spans >5 files or >500 lines, delegate to a sub-agent:

```
orchestrator agent="explorer" task="
  Objective: Map the file structure of src/lib/auth/ and list
  every exported function/type with its file path.
  
  Expected output: A markdown table | File | Exports | Lines |
  
  Tools: ctx_find, ctx_grep, ctx_read
  Boundaries: Read-only. No edits.
"
```

---

## Step 2: Read Key Files

Read the most important files first. These are usually:
- The **entry point** (index.ts, main file, route handler)
- The **types/types file** (types.ts, interfaces)
- The **main implementation**
- The **test file** (shows how the module is used)

### What to look for in each file

```markdown
## File: src/lib/auth/middleware.ts (142 lines)

### Purpose
Express middleware that validates JWT tokens and attaches user to request.

### Exports
- `requireAuth()` — middleware, returns 401 if no valid token
- `requireRole(role: string)` — middleware factory, checks user role
- `optionalAuth()` — middleware, attaches user if token present, continues anyway

### Key data flow
Request → requireAuth → verify JWT → find user in DB → attach to req.user → next()

### Dependencies
- `jsonwebtoken` — JWT verification
- `src/lib/db/users.ts` — user lookup
- `src/config/auth.ts` — JWT secret, expiration

### Test coverage
- `src/lib/auth/__tests__/middleware.test.ts` — covers all 3 exports
- Tests use mocked JWT and DB
```

### For complex files, trace the data flow

```bash
# Find where a function is called from
grep -rn "requireAuth" src/ --include="*.ts" --include="*.tsx" | grep -v "test\|__tests__\|node_modules"

# Find the type of a key interface
grep -n "interface.*User\|type.*User" src/lib/auth/types.ts
```

---

## Step 3: Identify Patterns

Document the conventions used in this area of the codebase:

| Pattern | What to look for | Example finding |
|---------|------------------|-----------------|
| **Error handling** | try/catch vs Result type vs throw | "Uses Result<T, E> pattern from src/lib/result.ts" |
| **Testing** | Testing framework + assertion style | "Vitest with custom matchers in __tests__/" |
| **Naming** | CamelCase vs snake_case, prefix conventions | "All middleware files prefixed with require* or optional*" |
| **Config** | How config is loaded (env, file, hardcoded) | "Config from src/config/*.ts, checked at startup" |
| **Exports** | Named vs default, barrel files | "Barrel index.ts re-exports all public functions" |
| **Side effects** | Which functions have side effects (IO, DB, network) | "requireAuth() reads DB on every call — cached per request" |
| **Auth pattern** | How auth is handled (JWT, session, API key) | "JWT in Authorization header, verified by middleware" |

---

## Step 4: Identify Constraints

Document things that will affect how you can change this code:

```markdown
### Constraints

- **Performance:** requireAuth() blocks the request until DB lookup completes
- **Security:** JWT tokens expire after 15 min; refresh handled by client
- **Backward compatibility:** All existing routes that import requireAuth()
  expect the current signature
- **Dependency constraint:** Must stay compatible with jsonwebtoken v9
- **Config constraint:** JWT_SECRET must be set in env, no default
- **Testing constraint:** Tests mock DB; live test needs staging env
- **Team constraint:** Vivek maintains the frontend; any API shape changes
  need coordination
```

---

## Step 5: Synthesize Findings

Produce a structured exploration report:

```markdown
┌─────────────────────────────────────────────────────────┐
│  🔍 EXPLORATION REPORT                                  │
│  Area: src/lib/auth/                                    │
│  Question: "How does auth work for the guest checkout?" │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  FILE MAP                                               │
│  ┌─ middleware.ts          (142 lines) — JWT validation  │
│  ├─ types.ts              (45 lines)  — User, JwtPayload │
│  ├─ index.ts              (12 lines)  — barrel exports   │
│  ├─ __tests__/middleware.test.ts (210 lines)             │
│  └─ ../config/auth.ts     (30 lines)  — JWT config       │
│                                                         │
│  KEY FINDINGS                                           │
│  • requireAuth() does JWT verify + DB user lookup       │
│  • optionalAuth() exists but has no guest route support │
│  • Guest checkout currently can't bypass auth           │
│  • Tests are thorough (mocked JWT + DB)                 │
│                                                         │
│  PATTERNS                                               │
│  • Error handling: throws AuthError, caught at router   │
│  • Testing: vitest + mockJwt helper in __tests__/        │
│  • Naming: require* for mandatory, optional* for soft    │
│                                                         │
│  CONSTRAINTS                                            │
│  • JWT secret must be in env — no default               │
│  • All existing routes depend on current middleware     │
│                                                         │
├─────────────────────────────────────────────────────────┤
│  RECOMMENDED NEXT STEP                                  │
│                                                         │
│  spec-creator: Adding guest checkout bypass needs a     │
│  clear approach (whitelist pattern vs new middleware).  │
│  Recommend writing a spec before implementing.          │
└─────────────────────────────────────────────────────────┘
```

---

## Step 6: Recommend Next Step

Based on what you found, suggest the next action:

| If exploration reveals... | Recommend |
|---------------------------|-----------|
| A clear, small change (<30 min, clear scope) | `quick-execute` to implement now |
| A complex change needing planning | `spec-creator` to write a spec |
| A bug (behavior doesn't match expectations) | `fix-bug` to investigate and fix |
| The question is answered, no action needed | Nothing — present findings only |
| Insufficient information to decide | List open questions and gaps |

---

## Tips for Efficient Exploration

- **Read interfaces before implementations.** A function's type signature
  tells you what it does; the body tells you how. Read signatures first.
- **Read test files early.** Tests show how the module is *supposed* to
  be used, not just how it's implemented. Test coverage also reveals
  which edge cases are (and aren't) handled.
- **Use sub-agents for large exploration.** Delegate file reading to
  keep the main session clean. The sub-agent returns a structured
  summary you can reference in the exploration report.
- **One question per exploration pass.** If you have multiple questions,
  run separate passes. Combining them leads to scattered findings.
- **Stop when you have enough to act.** Exploration has diminishing returns.
  Once you can answer the original question and identify the right next
  step, stop and produce the report.

---

## Safety Rules

| Rule | Why |
|------|-----|
| Never edit any files | This skill is read-only by design |
| Never write code | Understanding, not building |
| Never propose implementations | The exploration report recommends a next step, not a solution |
| Always read before searching | Reading gives context; searching reveals scope. Do both. |
| Always note constraints | Forgetting a constraint leads to a wrong approach downstream |
| Always note what you didn't explore | Makes gaps visible so they're not assumed covered |
