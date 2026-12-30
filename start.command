#!/bin/zsh
cd "${0:A:h}"
export PATH="/opt/homebrew/opt/node@26/bin:$PATH"

if [[ ! -d node_modules ]]; then
  pnpm install || exit 1
fi

if curl -s -o /dev/null http://localhost:5500; then
  open http://localhost:5500
  exit 0
fi

pnpm exec tsc -b || exit 1
(until curl -s -o /dev/null http://localhost:5500; do sleep 0.5; done; open http://localhost:5500) &
exec pnpm dev
