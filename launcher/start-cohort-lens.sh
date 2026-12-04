#!/bin/bash
# Cohort Lens launcher for Mac and Linux.
# 1. Checks for Ollama (local AI). If missing, asks, then installs it with Ollama's official script (or Homebrew on a Mac).
# 2. Starts Ollama and downloads the AI model once (about 2 GB).
# 3. Serves Cohort Lens at http://localhost:8765 (this computer only) and opens it.
# Ollama accepts requests from localhost pages by default, so no security settings are changed.
cd "$(dirname "$0")" || exit 1
MODEL="${COHORT_LENS_MODEL:-llama3.2:3b}"; API=http://127.0.0.1:11434; PORT=8765; APP=cohort-lens.html
say(){ printf '  %s\n' "$*"; }
up(){ curl -s -m 2 "$API/api/tags" >/dev/null 2>&1; }
clear; printf '\n  Cohort Lens\n  KS4 assessment analytics, running on this computer\n\n'
[ -f "$APP" ] || { say "cohort-lens.html is missing. Unzip the whole kit and try again."; read -r -p "  Press Enter to close."; exit 1; }
AI=1
if ! up; then
  if ! command -v ollama >/dev/null 2>&1 && [ ! -d /Applications/Ollama.app ]; then
    say "Local AI is optional. It lets Cohort Lens write summaries and answer questions, on this computer only."
    read -r -p "  Install the free Ollama app (about 1.5 GB download)? [Y/n] " a
    if [[ "$a" =~ ^[Nn] ]]; then AI=0; say "OK, starting without local AI."
    else say "Installing Ollama. You may be asked for your password..."
      if [[ "$(uname)" == Darwin ]] && command -v brew >/dev/null 2>&1; then brew install --cask ollama
      else curl -fsSL https://ollama.com/install.sh | sh; fi
    fi
  fi
  if [ $AI = 1 ]; then
    if [ -d /Applications/Ollama.app ]; then open -a Ollama; elif command -v ollama >/dev/null 2>&1; then (ollama serve >/dev/null 2>&1 &); fi
    for i in $(seq 1 40); do up && break; sleep 0.5; done
    up || { AI=0; say "Ollama didn't start. Starting without local AI."; }
  fi
fi
if [ $AI = 1 ] && up; then
  if ! curl -s "$API/api/tags" | grep -q "\"$MODEL\""; then
    say "Downloading the AI model $MODEL (about 2 GB, once only)..."
    curl -sN "$API/api/pull" -d "{\"model\":\"$MODEL\"}" | while IFS= read -r line; do
      st=$(printf '%s' "$line" | sed -n 's/.*"status":"\([^"]*\)".*/\1/p'); c=$(printf '%s' "$line" | sed -n 's/.*"completed":\([0-9]*\).*/\1/p'); t=$(printf '%s' "$line" | sed -n 's/.*"total":\([0-9]*\).*/\1/p')
      if [ -n "$c" ] && [ -n "$t" ] && [ "$t" -gt 0 ]; then printf '\r  %s %d%%      ' "$st" $((c*100/t)); else printf '\r  %-40s' "$st"; fi
    done; echo
  fi
  say "Local AI ready: $MODEL"
fi
URL="http://localhost:$PORT/$APP"
opener(){ if command -v open >/dev/null; then open "$1"; else xdg-open "$1" >/dev/null 2>&1; fi; }
if command -v python3 >/dev/null 2>&1 && { [[ "$(uname)" != Darwin ]] || xcode-select -p >/dev/null 2>&1; }; then
  (sleep 1; opener "$URL") & say "Cohort Lens is open: $URL"; say "Keep this window open while you work. Close it to stop."
  python3 -m http.server "$PORT" --bind 127.0.0.1 >/dev/null 2>&1
elif command -v ruby >/dev/null 2>&1; then
  (sleep 1; opener "$URL") & say "Cohort Lens is open: $URL"; say "Keep this window open while you work. Close it to stop."
  ruby -run -e httpd . -p "$PORT" -b 127.0.0.1 >/dev/null 2>&1
else say "Opening the file directly. If local AI doesn't connect, see Privacy & local AI in the app."; opener "$APP"; fi
