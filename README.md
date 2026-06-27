# Nex Skills - Agent Skill Files

A comprehensive collection of agent skills for the spec-driven development pipeline.
Works with Claude Code, pi agent, Cursor, Codex, Gemini CLI, and other AI coding agents.

## Skills Included

| Skill | What it does |
|-------|-------------|
| **spec-creator** | Write structured specs with content quality gates ("No Placeholders"), YAML frontmatter, interface contracts |
| **spec-executor** | Pre-flight questions + worktree setup + execution routing (inline or sub-agent) + progress ledger + model tiering |
| **spec-finish** | Post-execution: verify tests → present merge/PR/keep/discard options |
| **subagent-driven-development** | Fresh sub-agent per task + per-task reviewer + fix loops |
| **quick-execute** | Small changes (≤3 files, <30 min) with no ceremony. Self-gating. |
| **fix-bug** | Systematic debugging: feedback loop → 3-5 hypotheses → isolate → fix + regression test |
| **explore** | Codebase reconnaissance for unfamiliar code. Read-only. |
| **intake** | Route Linear/GitHub/Slack tickets: classify → estimate → route to correct pipeline stage |
| **refactor** | Behavior-preserving code restructuring. Never combine with feature work. |

## Quick Install

```bash
curl -fsSL https://raw.githubusercontent.com/ramanandakairi/nex-skills/main/install.sh | bash
```

This will:
1. Auto-detect which AI coding agents you have installed
2. Ask which agents to install the skills for (select "all" or pick individual ones)
3. Install all 9 skills to the correct locations for each selected agent

Or install manually by cloning the repo and running:

```bash
git clone https://github.com/ramanandakairi/nex-skills.git
cd nex-skills
./install.sh
```

## How It Works

The installer auto-detects these agents:

| Agent | Detection method | Install location |
|-------|-----------------|-----------------|
| **Claude Code** | `which claude` | `~/.claude/skills/` |
| **pi agent** | `which pi` | `~/.pi/agent/skills/` |
| **Cursor** | `which cursor` | `~/.cursor/skills/` |
| **Codex** | `which codex` | `~/.codex/skills/` |
| **Gemini CLI** | `which gemini` | `~/.gemini/skills/` |
| **Windsurf** | `which windsurf` | `~/.windsurf/skills/` |
| **Continue** | `which continue` | `~/.continue/skills/` |
| **OpenCode** | `which opencode` | `~/.opencode/skills/` |

After selection, skills are copied to the chosen agents' skill directories.
No npm, pip, or other package manager needed — just file copies.

## Pipeline

```
Input → intake (classify) → explore (if unfamiliar)
                                   ↓
                         ┌─────────┼─────────┐
                         │         │         │
                    quick-execute  │   spec-creator
                    (small+clear)  │   (complex)
                         │    fix-bug     │
                         │    (bug)  spec-executor
                         │              │
                         │        spec-finish
                         │        (merge/PR)
                         │
                    refactor
                    (restructure)
```

## For Contributors

```bash
# Clone and verify
git clone https://github.com/ramanandakairi/nex-skills.git
cd nex-skills

# All skills are self-contained SKILL.md files
ls -d */
```

## Structure

```
nex-skills/
├── spec-creator/                # Write structured specs
├── spec-executor/               # Execute specs inline
├── spec-finish/                 # Merge/PR/cleanup after execution
├── subagent-driven-development/ # Per-task sub-agent execution
├── quick-execute/               # Small changes (no ceremony)
├── fix-bug/                     # Systematic bug fixing
├── explore/                     # Codebase reconnaissance
├── intake/                      # Classify and route tickets
├── refactor/                    # Behavior-preserving restructuring
├── famous-skills/               # Reference: famous skill collections (gitignored)
├── install.sh                   # Multi-agent installer
├── INDEX.md                     # Full pipeline reference
└── README.md                    # This file
```
