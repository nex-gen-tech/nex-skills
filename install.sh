#!/usr/bin/env bash
set -euo pipefail

# ──────────────────────────────────────────────────────────
# Nex Skills Installer
# ──────────────────────────────────────────────────────────
# Auto-detects AI coding agents and installs skills to the
# correct locations for each selected agent.
#
# Usage:
#   curl -fsSL https://raw.githubusercontent.com/nex-gen-tech/nex-skills/main/install.sh | bash
#   # or
#   ./install.sh
# ──────────────────────────────────────────────────────────

# Color helpers
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
BOLD='\033[1m'
NC='\033[0m' # No Color

info()  { echo -e "${BLUE}${BOLD}::${NC}${BOLD} $1${NC}"; }
ok()    { echo -e "${GREEN}  ✓${NC} $1"; }
warn()  { echo -e "${YELLOW}  ⚠${NC} $1"; }
fail()  { echo -e "${RED}  ✗${NC} $1"; }
header(){ echo -e "\n${BOLD}$1${NC}"; echo "──────────────────────────────"; }

# ──────────────────────────────────────────────────────────
# Determine source directory
# ──────────────────────────────────────────────────────────
# Works whether run via curl|bash or from a local clone
if [ -n "${BASH_SOURCE[0]:-}" ]; then
  SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
else
  # curl | bash mode — use the script's temp location or CWD
  SCRIPT_DIR="$(cd "$(dirname "$0")" 2>/dev/null || pwd)"
fi

# ──────────────────────────────────────────────────────────
# Agent definitions
# ──────────────────────────────────────────────────────────
# Format: "name|binary_check|install_dir|description|detection_notes"
# Ordered by category: standalone CLIs → VS-Code-derived editors → extension agents
AGENTS=(
  # Standalone AI coding CLIs with dedicated skill directories
  "Claude Code|claude|$HOME/.claude/skills|Anthropic's Claude Code CLI|"
  "pi agent|pi|$HOME/.pi/agent/skills|The pi coding agent harness|"
  "Codex CLI|codex|$HOME/.codex/skills|OpenAI Codex CLI|"
  "Gemini CLI|gemini|$HOME/.gemini/skills|Google Gemini CLI|"
  "Aider|aider|$HOME/.aider|AI pair programming in terminal|Creates ~/.aider/ on first run"
  "GitHub Copilot CLI|github-copilot-cli|$HOME/.config/github-copilot|GitHub Copilot on the command line|npm i -g @githubnext/github-copilot-cli or gh extension"
  "CodeGPT|codegpt|$HOME/.codegpt|CodeGPT CLI agent|npm i -g codegpt"
  "Amazon Q Developer|q|$HOME/.aws/q|AWS AI coding agent|npm i -g @aws/q or via AWS CLI"

  # AI code editors (VS Code forks with native AI)
  "Cursor|cursor|$HOME/.cursor/skills|Cursor editor AI|"
  "Windsurf|windsurf|$HOME/.windsurf/skills|Windsurf editor AI|"
  "PearAI|pearai|$HOME/.pearai/skills|Open-source AI code editor|VS Code fork"

  # Extension-based AI coding agents
  "Continue|continue|$HOME/.continue/skills|Continue.dev AI assistant|"
  "OpenCode|opencode|$HOME/.opencode/skills|OpenCode AI CLI|"
)

# Skills to install (directory names in the repo)
SKILLS=(
  "spec-creator"
  "spec-executor"
  "spec-finish"
  "subagent-driven-development"
  "quick-execute"
  "fix-bug"
  "explore"
  "intake"
  "refactor"
)

# ──────────────────────────────────────────────────────────
# Detect installed agents
# ──────────────────────────────────────────────────────────
header "Scanning for installed AI coding agents..."

declare -a FOUND_INDICES=()
declare -a FOUND_NAMES=()
declare -a FOUND_DIRS=()

for i in "${!AGENTS[@]}"; do
  IFS='|' read -r name binary install_dir description notes <<< "${AGENTS[$i]}"
  if command -v "$binary" &>/dev/null; then
    # Also verify the install directory is accessible
    mkdir -p "$install_dir" 2>/dev/null
    if [ -d "$install_dir" ]; then
      FOUND_INDICES+=("$i")
      FOUND_NAMES+=("$name")
      FOUND_DIRS+=("$install_dir")
      ok "$name detected → $install_dir"
    else
      warn "$name binary found but can't create $install_dir (permissions?)"
    fi
  else
    if [ -n "$notes" ]; then
      warn "$name not found ($notes)"
    else
      warn "$name not found (install $binary to enable)"
    fi
  fi
done

if [ ${#FOUND_NAMES[@]} -eq 0 ]; then
  header "No agents detected"
  echo ""
  echo -e "${YELLOW}No supported AI coding agents were found on your system.${NC}"
  echo "Install at least one of: Claude Code, pi agent, Cursor, Codex CLI, Gemini CLI"
  echo ""
  echo "Or run this script again after installing an agent."
  echo "Skills can also be installed manually — copy any SKILL.md directory to:"
  echo "  ~/.claude/skills/<skill-name>/SKILL.md"
  echo "  ~/.pi/agent/skills/<skill-name>/SKILL.md"
  echo "  ~/.cursor/skills/<skill-name>/SKILL.md"
  exit 0
fi

# ──────────────────────────────────────────────────────────
# Ask user which agents to install for
# ──────────────────────────────────────────────────────────
header "Select agents to install skills for"

echo -e "${BOLD}Detected agents:${NC}"
for i in "${!FOUND_NAMES[@]}"; do
  echo "  [$((i+1))] ${FOUND_NAMES[$i]}"
done
echo "  [a] All ${#FOUND_NAMES[@]} agents"
echo "  [q] Quit without installing"
echo ""

read -p "Your choice (1-${#FOUND_NAMES[@]}, a, q): " choice

SELECTED_NAMES=()
SELECTED_DIRS=()

case "$choice" in
  [qQ])
    echo "Installation cancelled."
    exit 0
    ;;
  [aA])
    SELECTED_NAMES=("${FOUND_NAMES[@]}")
    SELECTED_DIRS=("${FOUND_DIRS[@]}")
    ;;
  *)
    if [[ "$choice" =~ ^[0-9]+$ ]] && [ "$choice" -ge 1 ] && [ "$choice" -le "${#FOUND_NAMES[@]}" ]; then
      idx=$((choice - 1))
      SELECTED_NAMES=("${FOUND_NAMES[$idx]}")
      SELECTED_DIRS=("${FOUND_DIRS[$idx]}")
    else
      echo "Invalid choice. Installing for all detected agents."
      SELECTED_NAMES=("${FOUND_NAMES[@]}")
      SELECTED_DIRS=("${FOUND_DIRS[@]}")
    fi
    ;;
esac

# ──────────────────────────────────────────────────────────
# Verify skills exist in source
# ──────────────────────────────────────────────────────────
header "Verifying skills..."

MISSING=0
for skill in "${SKILLS[@]}"; do
  if [ -f "$SCRIPT_DIR/$skill/SKILL.md" ]; then
    ok "$skill/SKILL.md"
  else
    warn "$skill/SKILL.md not found in $SCRIPT_DIR"
    MISSING=$((MISSING + 1))
  fi
done

if [ "$MISSING" -gt 0 ] && [ "$MISSING" -eq "${#SKILLS[@]}" ]; then
  echo ""
  fail "No skills found. Are you running from the nex-skills directory?"
  echo ""
  echo "Clone the repo first:"
  echo "  git clone https://github.com/nex-gen-tech/nex-skills.git"
  echo "  cd nex-skills"
  echo "  ./install.sh"
  exit 1
fi

# ──────────────────────────────────────────────────────────
# Install
# ──────────────────────────────────────────────────────────
header "Installing..."

TOTAL_SKILLS=0
TOTAL_AGENTS=0

for agent_idx in "${!SELECTED_NAMES[@]}"; do
  agent_name="${SELECTED_NAMES[$agent_idx]}"
  install_dir="${SELECTED_DIRS[$agent_idx]}"

  echo ""
  info "Installing for ${BOLD}$agent_name${NC} → $install_dir"

  mkdir -p "$install_dir"
  INSTALLED=0
  SKIPPED=0

  for skill in "${SKILLS[@]}"; do
    src="$SCRIPT_DIR/$skill"
    dst="$install_dir/$skill"

    if [ ! -f "$src/SKILL.md" ]; then
      continue
    fi

    # Check if already installed with matching content
    if [ -f "$dst/SKILL.md" ]; then
      if diff -q "$src/SKILL.md" "$dst/SKILL.md" &>/dev/null; then
        # Already installed and identical
        SKIPPED=$((SKIPPED + 1))
        continue
      fi
    fi

    mkdir -p "$dst"
    cp "$src/SKILL.md" "$dst/SKILL.md"

    # Also copy any test files if present
    for test_file in "$src"/*.ts "$src"/*.test.* "$src"/*.spec.*; do
      [ -f "$test_file" ] && cp "$test_file" "$dst/" 2>/dev/null || true
    done

    INSTALLED=$((INSTALLED + 1))
    TOTAL_SKILLS=$((TOTAL_SKILLS + 1))
  done

  TOTAL_AGENTS=$((TOTAL_AGENTS + 1))

  if [ "$INSTALLED" -gt 0 ]; then
    ok "Installed $INSTALLED skills"
  fi
  if [ "$SKIPPED" -gt 0 ]; then
    ok "$SKIPPED skills already up to date (skipped)"
  fi
done

# ──────────────────────────────────────────────────────────
# Summary
# ──────────────────────────────────────────────────────────
echo ""
header "Install complete"

echo -e "  ${GREEN}${TOTAL_SKILLS} skill files${NC} installed across ${GREEN}${TOTAL_AGENTS} agent(s)${NC}"
echo ""

for i in "${!SELECTED_NAMES[@]}"; do
  echo "  ${SELECTED_NAMES[$i]}: ${SELECTED_DIRS[$i]}"
  for skill in "${SKILLS[@]}"; do
    if [ -f "${SELECTED_DIRS[$i]}/$skill/SKILL.md" ]; then
      echo "    ✓ $skill"
    fi
  done
done

echo ""
echo -e "${BOLD}Usage:${NC}"
echo "  Skills are now available to your AI agent."
echo "  Each agent loads skills differently:"
echo ""
echo "  Claude Code:  skills loaded automatically from ~/.claude/skills/"
echo "  pi agent:     skills loaded automatically from ~/.pi/agent/skills/"
echo "  Cursor:       skills loaded from ~/.cursor/skills/"
echo "  Codex CLI:    skills loaded from ~/.codex/skills/"
echo "  Gemini CLI:   skills loaded from ~/.gemini/skills/"
echo "  Aider:        convention files from ~/.aider/ (referenced in .aider.conf.yml)"
echo "  Copilot CLI:  no standard skill dir — install manually"
echo "  Cursor:       skills loaded from ~/.cursor/skills/"
echo "  Windsurf:     skills loaded from ~/.windsurf/skills/"
echo "  PearAI:       skills loaded from ~/.pearai/skills/"
echo "  Continue:     skills loaded from ~/.continue/skills/"
echo "  OpenCode:     skills loaded from ~/.opencode/skills/"
echo ""
echo -e "  ${BOLD}Next:${NC} Try asking your agent to use 'spec-creator' for complex tasks."
echo ""
echo -e "${GREEN}Done!${NC}"
