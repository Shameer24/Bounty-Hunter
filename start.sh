#!/bin/bash
# Bounty Hunter startup script
# Starts the Next.js dev server + Cloudflare Tunnel and prints the public URL.
# Run this directly or have MyClaw execute it.

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LOG_DIR="/tmp/bounty-hunter"
DEV_LOG="$LOG_DIR/dev.log"
CF_LOG="$LOG_DIR/cloudflare.log"
URL_FILE="$LOG_DIR/tunnel-url.txt"

mkdir -p "$LOG_DIR"
rm -f "$URL_FILE"

echo "→ Starting Bounty Hunter..."

# Kill any existing instances
pkill -f "next dev" 2>/dev/null || true
pkill -f "cloudflared tunnel" 2>/dev/null || true
sleep 1

# Start Next.js dev server in background
cd "$SCRIPT_DIR"
nohup npm run dev > "$DEV_LOG" 2>&1 &
DEV_PID=$!
echo "  Next.js PID: $DEV_PID"

# Wait for Next.js to be ready
echo "  Waiting for Next.js to start..."
for i in $(seq 1 30); do
  if grep -q "Ready in" "$DEV_LOG" 2>/dev/null || grep -q "started server" "$DEV_LOG" 2>/dev/null; then
    break
  fi
  sleep 1
done

# Start Cloudflare Tunnel in background
nohup npx cloudflared tunnel --url http://localhost:3000 > "$CF_LOG" 2>&1 &
CF_PID=$!
echo "  Cloudflare Tunnel PID: $CF_PID"

# Wait for the public URL to appear in the log
echo "  Waiting for tunnel URL..."
for i in $(seq 1 30); do
  URL=$(grep -oP 'https://[a-z0-9\-]+\.trycloudflare\.com' "$CF_LOG" 2>/dev/null | head -1)
  if [ -n "$URL" ]; then
    echo "$URL" > "$URL_FILE"
    break
  fi
  sleep 1
done

if [ -z "$URL" ]; then
  echo "✗ Could not get tunnel URL. Check $CF_LOG for errors."
  exit 1
fi

echo ""
echo "✓ Bounty Hunter is running"
echo "  Local:  http://localhost:3000"
echo "  Public: $URL"
echo ""
echo "  Cron endpoint: $URL/api/cron?secret=\$CRON_SECRET"
echo "  Demo endpoint: $URL/api/cron?demo=true"
echo ""
echo "  PIDs saved — to stop: kill $DEV_PID $CF_PID"
