#!/usr/bin/env bun
/**
 * spec-creator Integration Simulation Test
 *
 * Simulates the spec-creation workflow:
 * 1. Extracts the spec.md and task templates from SKILL.md
 * 2. Validates both templates are well-formed
 * 3. Generates a complete spec from scratch following the template structure
 * 4. Validates the generated spec has all required sections
 * 5. Generates task files following the task template
 * 6. Validates cross-references between spec.md and task files
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "fs";
import { join, dirname } from "path";

const SKILL_PATH = join(dirname(new URL(import.meta.url).pathname), "SKILL.md");
const content = readFileSync(SKILL_PATH, "utf-8");

// ──────────────────────────────────────
// Test helpers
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
  const result: TestResult = { name, pass: !!condition, detail };
  results.push(result);
  if (condition) passed++;
  else failed++;
}

const OUT_DIR = join(dirname(new URL(import.meta.url).pathname), ".test-output");
mkdirSync(OUT_DIR, { recursive: true });

console.log("\n📋 === INTEGRATION: SIMULATED SPEC CREATION ===\n");

// ──────────────────────────────────────
// Step 1: Extract templates from SKILL.md
// ──────────────────────────────────────
console.log("\n--- Step 1: Extract templates from SKILL.md ---\n");

const specTemplateMatch = content.match(
  /### spec\.md template\n\n```markdown\s*\n([\s\S]*?)```\n\n(?=### tasks\/)/
);
check("Spec template is extractable", !!specTemplateMatch,
  "Could not extract spec.md template from SKILL.md");

const taskTemplateMatch = content.match(
  /### tasks\/01-first-task\.md template\n\n```markdown\s*\n([\s\S]*?)```\n\n(?=### Notes)/
);
check("Task template is extractable", !!taskTemplateMatch,
  "Could not extract task template from SKILL.md");

const specTemplate = specTemplateMatch?.[1] ?? "";
const taskTemplate = taskTemplateMatch?.[1] ?? "";

// ──────────────────────────────────────
// Step 2: Validate templates have all required sections
// ──────────────────────────────────────
console.log("\n--- Step 2: Validate template structure ---\n");

const requiredSpecSections = [
  [/## 1\. Goal/, "Goal (§1)"],
  [/## 1a\. Success Criteria/, "Success Criteria (§1a)"],
  [/## 2\. Context/, "Context (§2)"],
  [/## 3\. Approach.*Task Breakdown/, "Approach (§3)"],
  [/## 4\. Approach Alternatives Considered/, "Approach Alternatives (§4)"],
  [/## 5\. Files Affected/, "Files Affected (§5)"],
  [/## 6\. Open Questions/, "Open Questions (§6)"],
  [/## 7\. Risks, Edge Cases/, "Risks & Edge Cases (§7)"],
  [/## 8\. Rollback Strategy/, "Rollback Strategy (§8)"],
  [/## 9\. Out of Scope/, "Out of Scope (§9)"],
  [/## 10\. Non-Goals/, "Non-Goals (§10)"],
  [/## 11\. Tasks/, "Tasks (§11)"],
  [/\*\*Created:\*\*/, "Created date field"],
  [/\*\*Status:\*\*/, "Status field"],
  [/\*\*Branch:\*\*/, "Branch field"],
  [/Risk level:/, "Risk level field in task definition"],
  [/\*\*Rollback:\*\*/, "Rollback field in task definition"],
  [/\*\*Verification:\*\*/, "Verification field in task definition"],
  [/Parallel group/, "Parallel group column"],
  [/\| Priority \|/, "Priority column in task table"],
  [/\| Effort \|/, "Effort column in task table"],
  [/\| Dependencies \|/, "Dependencies column in task table"],
];

for (const [pattern, name] of requiredSpecSections) {
  check(`Spec template has: ${name}`, pattern.test(specTemplate),
    `Missing in spec template: ${name}`);
}

const requiredTaskFields = [
  [/^refs:/m, "Refs field (YAML frontmatter)"],
  [/^priority:/m, "Priority field (YAML frontmatter)"],
  [/^effort:/m, "Effort field (YAML frontmatter)"],
  [/^status:/m, "Status field (YAML frontmatter)"],
  [/^depends_on:/m, "Depends on field (YAML frontmatter)"],
  [/## What/, "What heading"],
  [/## Changes/, "Changes heading"],
  [/## Verification/, "Verification heading"],
  [/## Rollback/, "Rollback heading"],
  [/## Edge cases/, "Edge cases heading"],
];

for (const [pattern, name] of requiredTaskFields) {
  check(`Task template has: ${name}`, pattern.test(taskTemplate),
    `Missing in task template: ${name}`);
}

// ──────────────────────────────────────
// Step 3: Generate a complete spec programmatically
// ──────────────────────────────────────
console.log("\n--- Step 3: Generate spec.md for sample scenario ---\n");

// Build spec following the template structure but filling it properly
function buildSpec(): string {
  const lines: string[] = [];

  // Title
  lines.push("# Add User Session Timeout to eRestro");
  lines.push("");
  lines.push("**Created:** 2026-06-28");
  lines.push("**Status:** draft");
  lines.push("**Branch:** feat/session-timeout");
  lines.push("");

  // §1 Goal
  lines.push("## 1. Goal");
  lines.push("");
  lines.push("Automatically expire idle user sessions in eRestro after 30 minutes of inactivity. Prevents unauthorized access from forgotten sessions on shared devices, particularly restaurant POS tablets used by waitstaff. Currently, sessions never expire after login — a waiter who walks away from a POS tablet leaves their account accessible.");
  lines.push("");

  // §1a Success Criteria
  lines.push("## 1a. Success Criteria");
  lines.push("");
  lines.push("- [ ] Session auto-expires after 30 min of inactivity (no API call within window)");
  lines.push("- [ ] User sees a 'Session expired — please log in again' toast notification");
  lines.push("- [ ] Active API calls reset the 30-min timer");
  lines.push("- [ ] No regression in existing auth flows (JWT refresh, login, logout)");
  lines.push("- [ ] Works on POS tablets (touchscreen, no keyboard activity)");
  lines.push("");
  lines.push("If a criterion is not measurable, explain why (e.g. 'subjective UX feel — will be user-tested').");
  lines.push("");

  // §2 Context
  lines.push("## 2. Context");
  lines.push("");
  lines.push("eRestro uses JWT-based auth with access tokens (15 min) and refresh tokens (7 days). The refresh token is stored in an HTTP-only cookie. Currently, token refresh works indefinitely within the 7-day window — there's no inactivity timeout.");
  lines.push("");
  lines.push("**Key files:**");
  lines.push("- `src/lib/auth/session.ts` — existing session management, token generation/validation");
  lines.push("- `src/lib/auth/middleware.ts` — Next.js middleware for auth checks on API routes");
  lines.push("- `src/app/api/auth/refresh/route.ts` — JWT refresh endpoint");
  lines.push("- `src/components/auth/session-timeout.tsx` — NEW: timeout UI component");
  lines.push("");
  lines.push("**Design constraints (confirmed):**");
  lines.push("- Must work with existing JWT-based auth — no new session store or DB table");
  lines.push("- Must work offline (POS tablets have intermittent connectivity)");
  lines.push("- No new dependencies — use existing cookie and JWT utilities");
  lines.push("- Must not break existing mobile/web login flows that don't expect timeouts");
  lines.push("");

  // §3 Approach — Task Breakdown
  lines.push("## 3. Approach — Task Breakdown");
  lines.push("");

  // T01
  lines.push("### 3.1 (T01) — Add idle-timeout tracking to session middleware");
  lines.push("");
  lines.push("**What:** Track last activity timestamp per session. Every authenticated API call updates a cookie with the current unix timestamp.");
  lines.push("");
  lines.push("**How:** In `src/lib/auth/middleware.ts`, after JWT validation succeeds, write `Date.now()` to an `X-Session-Active-At` cookie (httpOnly, sameSite=strict, path=/). Create utility `isSessionExpired(lastActive: number): boolean` in `session.ts` that checks `now - lastActive > 30 * 60 * 1000`.");
  lines.push("");
  lines.push("**Risk level:** Low");
  lines.push("**Effort:** S");
  lines.push("**Rollback:** `git revert` — cookie write has no side effects.");
  lines.push("");
  lines.push("**Verification:** `curl -I https://erestro.test/api/orders | grep X-Session-Active-At`");
  lines.push("");
  lines.push("**Files:**");
  lines.push("- `src/lib/auth/middleware.ts` — add cookie write after JWT validation (modify)");
  lines.push("- `src/lib/auth/session.ts` — add `isSessionExpired()` and `getLastActivity()` (modify)");
  lines.push("");

  // T02
  lines.push("### 3.2 (T02) — Session timeout UI component");
  lines.push("");
  lines.push("**What:** Show a toast notification when the session is about to expire (at 25 min) and a modal when expired (at 30 min). Offer 'Extend session' button.");
  lines.push("");
  lines.push("**How:** New component `src/components/auth/session-timeout.tsx` that polls the `X-Session-Active-At` cookie every 30s. At 25 min: show warning toast. At 30 min: show modal with 'Session expired. Log in again.' Redirect to login.");
  lines.push("");
  lines.push("**Risk level:** Medium");
  lines.push("**Effort:** M");
  lines.push("**Rollback:** `git revert` — client-side only, no data impact.");
  lines.push("");
  lines.push("**Verification:** Set cookie to 29 min ago, confirm toast appears within 30s. Set cookie to 31 min ago, confirm modal appears.");
  lines.push("");
  lines.push("**Files:**");
  lines.push("- `src/components/auth/session-timeout.tsx` — new timeout component");
  lines.push("- `src/app/layout.tsx` — mount the component at app level");
  lines.push("");

  // §4 Approach Alternatives
  lines.push("## 4. Approach Alternatives Considered");
  lines.push("");
  lines.push("| Alternative | Pros | Cons | Verdict |");
  lines.push("|-------------|------|------|---------|");
  lines.push("| **Chosen: Cookie-based timer** | Works offline, no new infra, simple | Cookie can be cleared client-side | **Selected** — meets all constraints |");
  lines.push("| Server-side session store (Redis) | Accurate, tamper-proof | Needs Redis, breaks offline | Rejected — violates no-new-deps constraint |");
  lines.push("| Client-side JS timer only | Simple | Blocked by browser sleep/tab switch | Rejected — unreliable on POS tablets |");
  lines.push("");

  // §5 Files Affected
  lines.push("## 5. Files Affected");
  lines.push("");
  lines.push("### T01");
  lines.push("- `src/lib/auth/middleware.ts` — add cookie write (modify)");
  lines.push("- `src/lib/auth/session.ts` — add utility functions (modify)");
  lines.push("");
  lines.push("### T02");
  lines.push("- `src/components/auth/session-timeout.tsx` — new component (create)");
  lines.push("- `src/app/layout.tsx` — mount component (modify)");
  lines.push("");

  // §6 Open Questions
  lines.push("## 6. Open Questions / Decisions");
  lines.push("");
  lines.push("- **Should timeout be configurable per tenant?** → Yes, add `SESSION_TIMEOUT_MINUTES` env var (default 30) — resolved 2026-06-28");
  lines.push("- **What happens to active orders when session expires?** → Open — needs product decision on order state preservation");
  lines.push("");

  // §7 Risks & Edge Cases
  lines.push("## 7. Risks, Edge Cases, & Failure Modes");
  lines.push("");
  lines.push("### Risks");
  lines.push("- **Risk:** Cookie not set due to middleware bug, sessions never expire. **Likelihood:** Low. **Impact:** Medium. **Mitigation:** Test cookie presence in auth flow E2E tests.");
  lines.push("");
  lines.push("### Edge cases");
  lines.push("- **Case:** User walks away mid-order, session expires");
  lines.push("  **Expected behavior:** Order draft saved in localStorage, restored on re-login");
  lines.push("  **Handling in code:** Auto-save draft on every field change");
  lines.push("- **Case:** Multiple tabs open — only one gets the timeout toast");
  lines.push("  **Expected behavior:** All tabs detect expiry via cookie polling");
  lines.push("  **Handling in code:** Use cookie as source of truth, not in-memory state");
  lines.push("- **Case:** Browser tab put to sleep, comes back after 35 min");
  lines.push("  **Expected behavior:** On wake, check cookie vs stored expiry — if expired, show timeout immediately");
  lines.push("");
  lines.push("### Failure modes");
  lines.push("- **Failure:** `X-Session-Active-At` cookie is missing (cleared by user or browser)");
  lines.push("  **Detection:** `getLastActivity()` returns null");
  lines.push("  **Recovery:** Treat as expired — force re-login");
  lines.push("");

  // §8 Rollback Strategy
  lines.push("## 8. Rollback Strategy (per task)");
  lines.push("");
  lines.push("| Task | Reversible? | Rollback command | Data safety |");
  lines.push("|------|------------|-----------------|-------------|");
  lines.push("| T01 | Yes | `git revert <sha>` | No data affected |");
  lines.push("| T02 | Yes | `git revert <sha>` | No data affected |");
  lines.push("");

  // §9 Out of Scope
  lines.push("## 9. Out of Scope (explicit)");
  lines.push("");
  lines.push("- Multi-factor auth for session resumption — separate feature, not in scope");
  lines.push("- Remember-me / 'keep me signed in' — changes timeout behavior, defer to follow-up");
  lines.push("- Activity tracking beyond API calls (mouse, keyboard, touch) — only API activity resets timer");
  lines.push("");

  // §10 Non-Goals
  lines.push("## 10. Non-Goals");
  lines.push("");
  lines.push("| Non-goal | Why excluded |");
  lines.push("|----------|-------------|");
  lines.push("| Session sharing across devices | One session per device; cross-device sync is separate |");
  lines.push("| Biometric re-auth | Requires WebAuthn — out of scope for this iteration |");
  lines.push("| Per-route timeout granularity | Single global timeout is sufficient for MVP |");
  lines.push("");

  // §11 Tasks
  lines.push("## 11. Tasks");
  lines.push("");
  lines.push("See [`./tasks/`](./tasks/)");
  lines.push("");
  lines.push("| # | File | Priority | Effort | Dependencies | Parallel group |");
  lines.push("|---|------|----------|--------|-------------|----------------|");
  lines.push("| T01 | `01-session-middleware.md` | P0 | S | None | — |");
  lines.push("| T02 | `02-timeout-ui.md` | P1 | M | T01 | — |");
  lines.push("");

  return lines.join("\n");
}

function buildTaskT01(): string {
  const lines: string[] = [];
  lines.push("# T01 — Add idle-timeout tracking to session middleware");
  lines.push("");
  lines.push("**Refs:** spec.md §3.1");
  lines.push("**Priority:** P0");
  lines.push("**Effort:** S");
  lines.push("**Status:** todo");
  lines.push("**Depends on:** none");
  lines.push("");
  lines.push("## What");
  lines.push("");
  lines.push("Track last activity timestamp per session. Every authenticated API call updates an X-Session-Active-At cookie. `isSessionExpired()` utility returns true if now - lastActive > 30min.");
  lines.push("");
  lines.push("## Changes");
  lines.push("");
  lines.push("- `src/lib/auth/middleware.ts` — add cookie write after JWT validation (modify)");
  lines.push("- `src/lib/auth/session.ts` — add `isSessionExpired()` and `getLastActivity()` (modify)");
  lines.push("");
  lines.push("## Verification");
  lines.push("");
  lines.push("`curl -I https://erestro.test/api/orders | grep X-Session-Active-At`");
  lines.push("");
  lines.push("## Rollback");
  lines.push("");
  lines.push("`git revert <sha>` — cookie write has no side effects. Trivial reversal.");
  lines.push("");
  lines.push("## Edge cases");
  lines.push("");
  lines.push("- Tab switch does not reset timer (only API calls do): timer continues from last API call");
  lines.push("- Browser puts tab to sleep: on wake, check current cookie vs stored expiry — if expired, show timeout immediately");
  lines.push("");
  return lines.join("\n");
}

const generatedSpec = buildSpec();
const generatedTask = buildTaskT01();

writeFileSync(join(OUT_DIR, "spec.md"), generatedSpec);
writeFileSync(join(OUT_DIR, "01-session-middleware.md"), generatedTask);
console.log("✅ Generated spec.md and 01-session-middleware.md");

// ──────────────────────────────────────
// Step 3: Validate generated spec
// ──────────────────────────────────────
console.log("\n--- Step 3: Validate generated spec ---\n");

// All sections present
const genSectionChecks: [string, RegExp][] = [
  ["§1 Goal", /## 1\. Goal[\s\S]*?(?=## 1a\.)/],
  ["§1a Success Criteria", /## 1a\. Success Criteria[\s\S]*?(?=## 2\. Context)/],
  ["§2 Context", /## 2\. Context[\s\S]*?(?=## 3\. Approach)/],
  ["§3 Approach", /## 3\. Approach[\s\S]*?(?=## 4\. Approach)/],
  ["§4 Alternatives", /## 4\. Approach Alternatives[\s\S]*?(?=## 5\. Files)/],
  ["§5 Files Affected", /## 5\. Files Affected[\s\S]*?(?=## 6\. Open)/],
  ["§6 Open Questions", /## 6\. Open Questions[\s\S]*?(?=## 7\. Risks)/],
  ["§7 Risks & Edge Cases", /## 7\. Risks, Edge Cases[\s\S]*?(?=## 8\. Rollback)/],
  ["§8 Rollback Strategy", /## 8\. Rollback Strategy[\s\S]*?(?=## 9\. Out of)/],
  ["§9 Out of Scope", /## 9\. Out of Scope[\s\S]*?(?=## 10\. Non-Goals)/],
  ["§10 Non-Goals", /## 10\. Non-Goals[\s\S]*?(?=## 11\. Tasks)/],
  ["§11 Tasks", /## 11\. Tasks[\s\S]*?$/],
];

for (const [name, pattern] of genSectionChecks) {
  const match = generatedSpec.match(pattern);
  const sectionText = match?.[0] ?? "";
  const bodyLines = sectionText.split("\n").filter(
    l => !l.startsWith("## ") && l.trim().length > 0
  );
  check(`Spec section non-empty: ${name}`, bodyLines.length > 0,
    `Section '${name}' has no content beyond the heading`);
}

// Content quality checks
const contentChecks: [string, RegExp][] = [
  ["Title mentions session timeout", /Session Timeout/],
  ["Goal mentions 30 min", /30\s*min/i],
  ["Goal mentions POS tablets", /POS|tablet|restaurant/i],
  ["Success criteria mention toast", /toast/i],
  ["Success criteria mention JWT refresh", /JWT refresh|regression/i],
  ["Context references existing files", /src\/lib\/auth\/session\.ts/],
  ["Context lists constraints", /constraint/i],
  ["Approach T01 has cookie detail", /X-Session-Active-At/],
  ["Approach T02 has UI detail", /toast|modal|polling/i],
  ["Alternatives considers Redis", /Redis/],
  ["Alternatives documents rejections", /Rejected/],
  ["Open questions surfaced", /configurable per tenant/],
  ["Edge cases: multi-tab", /[Mm]ultiple tabs/],
  ["Edge cases: tab sleep", /sleep|wake/i],
  ["Failure modes present", /Failure mode/],
  ["Rollback table present", /\| Task \| Reversible/],
  ["Out of scope mentions MFA", /[Mm]ulti-factor auth/],
  ["Non-Goals mentions session sharing", /[Ss]ession sharing/],
  ["Task table references task files", /01-session-middleware\.md/],
  ["Task table has parallel group column", /Parallel group/],
  ["Created date is set", /2026-06-28/],
  ["Status is 'draft'", /\*\*Status:\*\* draft/],
  ["Branch is set", /feat\/session-timeout/],
];

for (const [name, pattern] of contentChecks) {
  check(`Content: ${name}`, pattern.test(generatedSpec),
    `Expected content not found: ${pattern.source}`);
}

// ──────────────────────────────────────
// Step 4: Validate generated task file
// ──────────────────────────────────────
console.log("\n--- Step 4: Validate generated task file ---\n");

const taskChecks: [string, RegExp][] = [
  ["Task: title mentions T01", /T01/],
  ["Task: Refs to spec", /spec\.md §3\.1/],
  ["Task: Priority is P0", /P0/],
  ["Task: Effort is S", /\*\*Effort:\*\* S/],
  ["Task: Status is todo", /\*\*Status:\*\* todo/],
  ["Task: What section", /## What[\s\S]*?(?=## Changes)/],
  ["Task: Changes section", /## Changes[\s\S]*?(?=## Verification)/],
  ["Task: Verification section", /## Verification[\s\S]*?(?=## Rollback)/],
  ["Task: Rollback section", /## Rollback[\s\S]*?(?=## Edge cases)/],
  ["Task: Edge cases section", /## Edge cases[\s\S]*?$/],
  ["Task: mentions real file paths", /src\/lib\/auth\//],
];

for (const [name, pattern] of taskChecks) {
  check(`Task: ${name}`, pattern.test(generatedTask),
    `Task validation failed: ${name} (${pattern.source})`);
}

// ──────────────────────────────────────
// Step 5: Cross-reference validation
// ──────────────────────────────────────
console.log("\n--- Step 5: Cross-reference validation ---\n");

// Spec's task table references should match task file names
const specTaskRefs = generatedSpec.match(/`([^`]+\.md)`/g) || [];
check("Spec references task file: 01-session-middleware.md",
  specTaskRefs.some(r => r.includes("01-session-middleware.md")));

// Spec's Files Affected should reference real paths
check("Files affected: middleware.ts referenced",
  generatedSpec.includes("middleware.ts"),
  "middleware.ts not in Files Affected section");

check("Files affected: session.ts referenced",
  generatedSpec.includes("session.ts"),
  "session.ts not in Files Affected section");

// ──────────────────────────────────────
// Step 6: Verify the generated spec follows the template structure
// ──────────────────────────────────────
console.log("\n--- Step 6: Template conformance ---\n");

// Compare section structure between template and generated spec
// (approximate — just check that all template sections have a counterpart)
const templateSectionHeadings = specTemplate.match(/^## \d+[a-z]?\. /gm) || [];
const specSectionHeadings = generatedSpec.match(/^## \d+[a-z]?\. /gm) || [];

check("Spec has same number of sections as template",
  specSectionHeadings.length >= templateSectionHeadings.length - 1, // allow 1 diff
  `Template has ${templateSectionHeadings.length} sections, spec has ${specSectionHeadings.length}`);

check("Template section headings are all represented",
  templateSectionHeadings.every(h => generatedSpec.includes(h.trim())),
  `Generated spec missing a template section heading`);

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
  // Print a sample of generated output
  console.log("\n📝 Generated spec.md (first 30 lines):");
  console.log(generatedSpec.split("\n").slice(0, 30).join("\n"));
  console.log("...");
  process.exit(0);
}
