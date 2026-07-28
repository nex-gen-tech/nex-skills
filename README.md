# Nex Skills — Agent Skill Files

A comprehensive collection of agent skills for the spec-driven development pipeline.
Works with **13+ AI coding agents** including Claude Code, pi agent, Cursor, Codex,
Gemini CLI, Aider, Windsurf, GitHub Copilot CLI, and more.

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
| **marketing-video** | Promo/launch/explainer videos as code. Agrees voice-vs-music and OSS-vs-paid up front; OSS audio by default |

## Quick Install

```bash
curl -fsSL https://raw.githubusercontent.com/nex-gen-tech/nex-skills/main/install.sh | bash
```

This will:
1. Auto-detect which AI coding agents you have installed (13+ supported)
2. Ask which agents to install the skills for (select "all" or pick individual ones)
3. Install all 10 skills to the correct locations for each selected agent

Or install manually by cloning the repo and running:

```bash
git clone https://github.com/nex-gen-tech/nex-skills.git
cd nex-skills
./install.sh
```

## Supported Agents

### Standalone AI Coding CLIs

| Agent | Detection | Skill Directory | Install |
|-------|-----------|----------------|---------|
| **Claude Code** | `which claude` | `~/.claude/skills/` | `npm i -g @anthropic-ai/claude-code` |
| **pi agent** | `which pi` | `~/.pi/agent/skills/` | `npm i -g @earendil-works/pi-coding-agent` |
| **Codex CLI** | `which codex` | `~/.codex/skills/` | `npm i -g @openai/codex` |
| **Gemini CLI** | `which gemini` | `~/.gemini/skills/` | `npm i -g @google/gemini-cli` |
| **Aider** | `which aider` | `~/.aider/` | `pip install aider-chat` |
| **GitHub Copilot CLI** | `which github-copilot-cli` | `~/.config/github-copilot/` | `npm i -g @githubnext/github-copilot-cli` |
| **CodeGPT** | `which codegpt` | `~/.codegpt/` | `npm i -g codegpt` |
| **Amazon Q Developer** | `which q` | `~/.aws/q/` | `npm i -g @aws/q` |

### AI Code Editors (natively built-in AI)

| Agent | Detection | Skill Directory |
|-------|-----------|----------------|
| **Cursor** | `which cursor` | `~/.cursor/skills/` |
| **Windsurf** | `which windsurf` | `~/.windsurf/skills/` |
| **PearAI** | `which pearai` | `~/.pearai/skills/` |

### Extension-Based AI Agents

| Agent | Detection | Skill Directory |
|-------|-----------|----------------|
| **Continue** | `which continue` | `~/.continue/skills/` |
| **OpenCode** | `which opencode` | `~/.opencode/skills/` |

After selection, skills are copied to the chosen agents' skill directories.
No npm, pip, or other package manager needed — just file copies.

### Project-Level Rule Files (manual setup)

These agents don't have global skill directories but support project-level rules:

| Agent | File | Description |
|-------|------|-------------|
| **Cline** | `.clinerules` | VS Code extension — place file in project root |
| **Roo Code** | `.clinerules` / `.roorules` | VS Code extension — project-level rules |
| **GitHub Copilot** | `.github/copilot-instructions.md` | Org-level instructions for Copilot |
| **Cursor (project)** | `.cursor/rules/` | Project-level rule files |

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

## Distribution Platforms (future)

These platforms are candidates for distributing nex-skills but are **not yet deployed**:

| Platform | Type | Suitable for |
|----------|------|-------------|
| **Open VSX Registry** | VS Code extension marketplace | Cursor, Windsurf, PearAI, VS Code extensions |
| **npm** | Package registry | CLI-based tools (Claude, pi, Codex, Gemini) |
| **PyPI** | Python package registry | Aider, Python-based tools |
| **Homebrew** | macOS/Linux package manager | System-wide CLI installation |
| **GitHub Marketplace** | GitHub Apps & Actions | CI/CD integration |
| **MCP Registry** | Model Context Protocol servers | MCP-compatible agents |
| **Awesome Lists** | GitHub curated lists | Discoverability |

*Want to help distribute on any of these? Open an issue or PR.*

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
├── marketing-video/             # Promo/launch videos as code (HyperFrames)
├── famous-skills/               # Reference: famous skill collections (gitignored)
├── install.sh                   # Multi-agent installer
├── INDEX.md                     # Full pipeline reference
└── README.md                    # This file
```

## For Contributors

```bash
# Clone and verify
git clone https://github.com/nex-gen-tech/nex-skills.git
cd nex-skills

# All skills are self-contained SKILL.md files
ls -d */

# Run the test suite
bun spec-creator/test-simulate.ts
bun spec-creator/test-validate.ts
bun spec-executor/test-simulate.ts
bun spec-executor/test-validate.ts
```

## License

MIT — see [LICENSE](LICENSE)
