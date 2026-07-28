# Nex Skills Index

## 10 Skills — Full Development Pipeline

```
                         ┌─────────────┐
                         │   explore    │
                         │ (understand) │
                         └──────┬──────┘
                                │
                    ┌───────────┴───────────┐
                    │                       │
              ┌─────▼─────┐          ┌──────▼──────┐
              │   intake   │          │             │
              │ (classify) │          │  (direct)   │
              └─────┬─────┘          │             │
                    │                └─────────────┘
        ┌───────────┼───────────┐
        │           │           │
  ┌─────▼────┐ ┌───▼───┐ ┌────▼─────┐
  │fix-bug   │ │intake │ │spec-     │
  │(report)  │ │(route)│ │creator   │
  └────┬─────┘ └───────┘ └────┬─────┘
       │                       │
       │              ┌────────▼────────┐
       │              │  spec-executor  │
       │              │  (setup)        │
       │              └────────┬────────┘
       │                       │
       │              ┌────────┴────────┐
       │              │  execution mode │
       │              └────────┬────────┘
       │                       │
       │              ┌────────┴────────┐
       │         ┌────┤ (choose one)    ├────┐
       │         │    └─────────────────┘    │
       │   ┌─────▼──────┐           ┌────────▼───────┐
       │   │   inline    │           │subagent-driven-│
       │   │  execution  │           │  development   │
       │   └─────┬──────┘           └────────┬───────┘
       │         │                           │
       │         └──────────┬────────────────┘
       │                    │
       │            ┌──────▼───────┐
       │            │  spec-finish  │
       │            │ (merge/PR)    │
       │            └──────┬───────┘
       │                   │
       │            ┌──────▼───────┐
       │            │  quick-execute│
       │            │ (small tasks) │
       │            └──────┬───────┘
       │                   │
       │            ┌──────▼───────┐
       │            │   refactor   │
       │            │ (restructure) │
       │            └──────────────┘
```

## When to Use Each Skill

| If you want to... | Use this skill |
|-------------------|----------------|
| Explore unfamiliar code before writing anything | `explore` |
| Turn a Linear/GitHub/Slack ticket into a plan | `intake` |
| Fix a bug with confidence | `fix-bug` |
| Plan a non-trivial feature or change | `spec-creator` |
| Execute a spec in the main session | `spec-executor` (inline mode) |
| Execute a spec with isolated sub-agents per task | `subagent-driven-development` |
| Merge/PR/clean up after implementation | `spec-finish` |
| Make a small clear change quickly (no ceremony) | `quick-execute` |
| Restructure existing code without changing behavior | `refactor` |
| Build a promo / launch / explainer video as code | `marketing-video` |

## File Structure

Each skill is a directory with a `SKILL.md`:

```
~/.pi/agent/skills/
├── spec-creator/        → write structured specs
├── spec-executor/       → execute specs inline
├── spec-finish/         → merge/PR/keep/discard after execution
├── subagent-driven-development/ → per-task sub-agent execution
├── quick-execute/       → small changes with no spec
├── intake/              → classify and route external tickets
├── explore/             → codebase reconnaissance (read-only)
├── fix-bug/             → systematic bug fixing workflow
├── refactor/            → behavior-preserving code restructuring
├── marketing-video/     → promo & launch videos as code (HyperFrames)
├── code-reviewer/       → code review (pre-existing)
├── security-reviewer/   → security review (pre-existing)
├── ...                  → other pre-existing skills
```

## Design Principles

- **Each skill has a single, clear responsibility** — no overlap
- **Skills delegate to each other** — no skill duplicates what another does
- **No ceremony for small tasks** — `quick-execute` exists to avoid spec overhead
- **No shortcuts for complex tasks** — `fix-bug` and `refactor` have mandatory phases
- **Durable state via progress ledger** — `.claude/specs/<slug>/progress.md` survives compaction
- **Model tiering** — cheap models for mechanical work, capable models for review/architecture
