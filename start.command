#!/bin/bash
# Double-click to open the course. Videos need it served from localhost.
cd "$(dirname "$0")" || exit 1
PORT=4321
URL="http://localhost:$PORT/"

if curl -s "$URL" | grep -q "Laravel AI SDK course"; then
  open "$URL"
  exit 0
fi

(sleep 1 && open "$URL") &
echo "Your course is at $URL"
echo "Keep this window open while you study. Press Ctrl+C to stop."
exec python3 -m http.server "$PORT" --bind 127.0.0.1
