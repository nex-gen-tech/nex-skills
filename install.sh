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
#
# When run via curl|bash, the repo is auto-downloaded to a
# temp directory. When run locally, skills are read from the
# local clone path.
# ──────────────────────────────────────────────────────────

# Color helpers
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

info()  { echo -e "${BLUE}${BOLD}::${NC}${BOLD} $1${NC}"; }
ok()    { echo -e "${GREEN}  ✓${NC} $1"; }
warn()  { echo -e "${YELLOW}  ⚠${NC} $1"; }
fail()  { echo -e "${RED}  ✗${NC} $1"; }
header(){ echo -e "\n${BOLD}$1${NC}"; echo "──────────────────────────────"; }

REPO_OWNER="nex-gen-tech"
REPO_NAME="nex-skills"

# ──────────────────────────────────────────────────────────
# Determine source directory
# ──────────────────────────────────────────────────────────
# Works whether run via curl|bash or from a local clone.
# If the skills aren't found locally, they're downloaded from GitHub.

ensure_skills_dir() {
  local dir="$1"
  for skill in spec-creator spec-executor spec-finish subagent-driven-development quick-execute fix-bug explore intake refactor; do
    [ -f "$dir/$skill/SKILL.md" ] && return 0
  done
  return 1
}

if [ -n "${BASH_SOURCE[0]:-}" ]; then
  CANDIDATE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
  if ensure_skills_dir "$CANDIDATE" >/dev/null; then
    SCRIPT_DIR="$CANDIDATE"
  else
    # Try parent dir (in case script is in a subdirectory of the repo)
    PARENT="$(cd "$CANDIDATE/.." && pwd)"
    if ensure_skills_dir "$PARENT" >/dev/null; then
      SCRIPT_DIR="$PARENT"
    else
      SCRIPT_DIR=""
    fi
  fi
else
  # curl | bash mode
  CANDIDATE="$(cd "$(dirname "$0")" 2>/dev/null && pwd || echo "")"
  if [ -n "$CANDIDATE" ] && ensure_skills_dir "$CANDIDATE" >/dev/null; then
    SCRIPT_DIR="$CANDIDATE"
  else
    SCRIPT_DIR=""
  fi
fi

if [ -z "${SCRIPT_DIR:-}" ] || ! ensure_skills_dir "$SCRIPT_DIR" >/dev/null; then
  info "Downloading nex-skills from GitHub ($REPO_OWNER/$REPO_NAME)..."
  TMP_DIR="$(mktemp -d)"
  TARBALL_URL="https://api.github.com/repos/$REPO_OWNER/$REPO_NAME/tarball/main"
  if command -v curl &>/dev/null; then
    HTTP_CODE="$(curl -fsSL -w '%{http_code}' "$TARBALL_URL" -o "$TMP_DIR/repo.tar.gz" 2>/dev/null || true)"
  elif command -v wget &>/dev/null; then
    HTTP_CODE="200"
    wget -q "$TARBALL_URL" -O "$TMP_DIR/repo.tar.gz" 2>/dev/null
  else
    fail "Neither curl nor wget found."
    exit 1
  fi
  if [ "${HTTP_CODE:-0}" != "200" ] && [ "${HTTP_CODE:-0}" != "302" ] && [ "${HTTP_CODE:-0}" != "0" ]; then
    fail "Failed to download (HTTP $HTTP_CODE)."
    rm -rf "$TMP_DIR"
    exit 1
  fi
  tar -xzf "$TMP_DIR/repo.tar.gz" -C "$TMP_DIR" 2>/dev/null || {
    fail "Failed to extract archive."
    rm -rf "$TMP_DIR"
    exit 1
  }
  EXTRACTED_DIR="$(find "$TMP_DIR" -maxdepth 1 -type d ! -path "$TMP_DIR" | head -1)"
  rm -f "$TMP_DIR/repo.tar.gz"
  if [ -n "$EXTRACTED_DIR" ] && ensure_skills_dir "$EXTRACTED_DIR" >/dev/null; then
    SCRIPT_DIR="$EXTRACTED_DIR"
    ok "Downloaded to $SCRIPT_DIR"
  else
    fail "Downloaded archive doesn't contain expected skills."
    rm -rf "$TMP_DIR"
    exit 1
  fi
fi

# ──────────────────────────────────────────────────────────
# Agent definitions
# ──────────────────────────────────────────────────────────
# Format: "name|binary_check|install_dir|description|detection_notes"
AGENTS=(
  "Claude Code|claude|$HOME/.claude/skills|Anthropic's Claude Code CLI|"
  "pi agent|pi|$HOME/.pi/agent/skills|The pi coding agent harness|"
  "Codex CLI|codex|$HOME/.codex/skills|OpenAI Codex CLI|"
  "Gemini CLI|gemini|$HOME/.gemini/skills|Google Gemini CLI|"
  "Aider|aider|$HOME/.aider|AI pair programming in terminal|Creates ~/.aider/ on first run"
  "GitHub Copilot CLI|github-copilot-cli|$HOME/.config/github-copilot|GitHub Copilot on the command line|npm i -g @githubnext/github-copilot-cli"
  "CodeGPT|codegpt|$HOME/.codegpt|CodeGPT CLI agent|npm i -g codegpt"
  "Amazon Q Developer|q|$HOME/.aws/q|AWS AI coding agent|npm i -g @aws/q"
  "Cursor|cursor|$HOME/.cursor/skills|Cursor editor AI|"
  "Windsurf|windsurf|$HOME/.windsurf/skills|Windsurf editor AI|"
  "PearAI|pearai|$HOME/.pearai/skills|Open-source AI code editor|VS Code fork"
  "Continue|continue|$HOME/.continue/skills|Continue.dev AI assistant|"
  "OpenCode|opencode|$HOME/.opencode/skills|OpenCode AI CLI|"
)

SKILLS=(
  "spec-creator" "spec-executor" "spec-finish"
  "subagent-driven-development" "quick-execute" "fix-bug"
  "explore" "intake" "refactor"
  "marketing-video"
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
    warn "$name not found${notes:+ ($notes)}"
  fi
done

if [ ${#FOUND_NAMES[@]} -eq 0 ]; then
  header "No agents detected"
  echo -e "\n${YELLOW}No supported AI coding agents found.${NC}"
  echo "Install at least one: Claude Code, pi agent, Cursor, Codex CLI, Gemini CLI"
  exit 0
fi

# ──────────────────────────────────────────────────────────
# Select agents — TUI or fallback
# ──────────────────────────────────────────────────────────
header "Select agents to install skills for"

SELECTED_NAMES=()
SELECTED_DIRS=()

# ──────────────────────────────────────────
# Fix: detect pipe mode (curl | bash)
# When piped, stdin is the script content, not the user's terminal.
# read -p would read lines of the script as user input, causing an
# infinite validation loop. We auto-select all agents in this case.
# For custom selection, users can run ./install.sh from a local clone.
# ──────────────────────────────────────────
if [ ! -t 0 ]; then
  warn "Non-interactive mode detected (piped via curl|bash)"
  echo -e "  Auto-selecting all ${#FOUND_NAMES[@]} agents."
  echo -e "  ${CYAN}Tip: for custom selection, clone the repo and run ./install.sh interactively${NC}"
  SELECTED_NAMES=("${FOUND_NAMES[@]}")
  SELECTED_DIRS=("${FOUND_DIRS[@]}")
fi

# ──────────────────────────────────────────
# Handle command-line flags (--yes, --all, -y)
# ──────────────────────────────────────────
for arg in "$@"; do
  case "$arg" in
    -y|--yes|--all|--auto)
      if [ ${#SELECTED_NAMES[@]} -eq 0 ]; then
        SELECTED_NAMES=("${FOUND_NAMES[@]}")
        SELECTED_DIRS=("${FOUND_DIRS[@]}")
      fi
      ;;
    -h|--help)
      echo "Usage: $0 [-y|--yes|--all|--auto] [-h|--help]"
      echo ""
      echo "  -y, --yes, --all, --auto  Auto-select all agents (non-interactive)"
      echo "  -h, --help                Show this help"
      echo ""
      echo "Run without arguments for interactive selection."
      exit 0
      ;;
  esac
  break
done

# If already selected (pipe mode or flag), skip interactive prompt
if [ ${#SELECTED_NAMES[@]} -gt 0 ]; then
  echo ""
  for name in "${SELECTED_NAMES[@]}"; do echo "    • $name"; done
else
  # TUI path 1: gum (charmbracelet/gum) — checkbox-style multi-select
if command -v gum &>/dev/null; then
  echo -e "  ${CYAN}(Space: toggle · Tab: move · Enter: confirm)${NC}"
  GUM_SELECTED="$(gum choose "${FOUND_NAMES[@]}" --no-limit 2>/dev/null || true)"
  if [ -z "$GUM_SELECTED" ]; then
    SELECTED_NAMES=("${FOUND_NAMES[@]}")
    SELECTED_DIRS=("${FOUND_DIRS[@]}")
  else
    while IFS= read -r line; do
      for i in "${!FOUND_NAMES[@]}"; do
        [ "${FOUND_NAMES[$i]}" = "$line" ] && {
          SELECTED_NAMES+=("${FOUND_NAMES[$i]}")
          SELECTED_DIRS+=("${FOUND_DIRS[$i]}")
        }
      done
    done <<< "$GUM_SELECTED"
  fi

# TUI path 2: fzf (junegunn/fzf) — fuzzy multi-select
elif command -v fzf &>/dev/null; then
  echo -e "  ${CYAN}(Tab: multi-select · Enter: confirm)${NC}"
  FZF_SELECTED="$(printf '%s\n' "${FOUND_NAMES[@]}" | fzf --multi --height=10 --layout=reverse --border 2>/dev/null || true)"
  if [ -z "$FZF_SELECTED" ]; then
    SELECTED_NAMES=("${FOUND_NAMES[@]}")
    SELECTED_DIRS=("${FOUND_DIRS[@]}")
  else
    while IFS= read -r line; do
      for i in "${!FOUND_NAMES[@]}"; do
        [ "${FOUND_NAMES[$i]}" = "$line" ] && {
          SELECTED_NAMES+=("${FOUND_NAMES[$i]}")
          SELECTED_DIRS+=("${FOUND_DIRS[$i]}")
        }
      done
    done <<< "$FZF_SELECTED"
  fi

# Fallback: numbered list with proper input validation
else
  # Hint about installing gum
  echo -e "  ${CYAN}Hint: install 'gum' (brew install gum) for checkbox-style selection${NC}"
  echo ""

  while true; do
    echo "  Available agents:"
    for i in "${!FOUND_NAMES[@]}"; do
      echo "    [$((i+1))] ${FOUND_NAMES[$i]}"
    done
    echo "    [a] All ${#FOUND_NAMES[@]} agents"
    echo "    [q] Quit"
    echo ""
    read -p "  Choice (1-${#FOUND_NAMES[@]}, a, q): " choice

    case "$choice" in
      [qQ]) echo "Installation cancelled."; exit 0 ;;
      [aA]) SELECTED_NAMES=("${FOUND_NAMES[@]}"); SELECTED_DIRS=("${FOUND_DIRS[@]}"); break ;;
      *)
        if [[ "$choice" =~ ^[0-9]+$ ]] && [ "$choice" -ge 1 ] && [ "$choice" -le "${#FOUND_NAMES[@]}" ]; then
          idx=$((choice - 1))
          SELECTED_NAMES=("${FOUND_NAMES[$idx]}")
          SELECTED_DIRS=("${FOUND_DIRS[$idx]}")
          break
        fi
        echo -e "${YELLOW}  ⚠ Invalid. Enter 1-${#FOUND_NAMES[@]}, a, or q.${NC}"
        ;;
    esac
  done
fi
fi

# Show what was selected
if [ ${#SELECTED_NAMES[@]} -eq ${#FOUND_NAMES[@]} ]; then
  echo -e "  ${GREEN}Selected all ${#SELECTED_NAMES[@]} agents${NC}"
else
  echo -e "  ${GREEN}Selected ${#SELECTED_NAMES[@]} agent(s):${NC}"
  for name in "${SELECTED_NAMES[@]}"; do echo "    • $name"; done
fi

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
  fail "No skills found."
  echo "Try cloning manually:"
  echo "  git clone https://github.com/$REPO_OWNER/$REPO_NAME.git"
  echo "  cd $REPO_NAME && ./install.sh"
  exit 1
fi

# ──────────────────────────────────────────────────────────
# Install
# ──────────────────────────────────────────────────────────
header "Installing..."

TOTAL_SKILLS=0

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
    [ ! -f "$src/SKILL.md" ] && continue

    if [ -f "$dst/SKILL.md" ] && diff -q "$src/SKILL.md" "$dst/SKILL.md" &>/dev/null; then
      SKIPPED=$((SKIPPED + 1))
      continue
    fi

    mkdir -p "$dst"
    cp "$src/SKILL.md" "$dst/SKILL.md"
    for test_file in "$src"/*.ts "$src"/*.test.* "$src"/*.spec.*; do
      [ -f "$test_file" ] && cp "$test_file" "$dst/" 2>/dev/null || true
    done

    INSTALLED=$((INSTALLED + 1))
    TOTAL_SKILLS=$((TOTAL_SKILLS + 1))
  done

  [ "$INSTALLED" -gt 0 ] && ok "Installed $INSTALLED skills"
  [ "$SKIPPED" -gt 0 ] && ok "$SKIPPED skills already up to date (skipped)"
done

# ──────────────────────────────────────────────────────────
# Summary
# ──────────────────────────────────────────────────────────
echo ""
header "Install complete"

echo -e "  ${GREEN}${TOTAL_SKILLS} skill files${NC} installed across ${GREEN}${#SELECTED_NAMES[@]} agent(s)${NC}"
echo ""

for i in "${!SELECTED_NAMES[@]}"; do
  echo "  ${SELECTED_NAMES[$i]}: ${SELECTED_DIRS[$i]}"
  for skill in "${SKILLS[@]}"; do
    [ -f "${SELECTED_DIRS[$i]}/$skill/SKILL.md" ] && echo "    ✓ $skill"
  done
done

echo ""
echo -e "${BOLD}Usage:${NC}"
echo "  Skills are now available to your AI agent."
echo ""
echo -e "  ${BOLD}Next:${NC} Try asking your agent to use 'spec-creator' for complex tasks."
echo ""
echo -e "${GREEN}Done!${NC}"
