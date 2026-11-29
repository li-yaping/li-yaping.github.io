#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

if ! command -v npx >/dev/null 2>&1; then
  echo "npx 未安装。可直接按 README.md 中的「方式一：Cloudflare 网页端 1 分钟零安装部署」操作。"
  exit 1
fi

echo "1) 检查 Cloudflare 登录状态..."
npx wrangler whoami >/dev/null 2>&1 || npx wrangler login

if grep -q "REPLACE_WITH_YOUR_KV_NAMESPACE_ID" wrangler.toml; then
  echo "2) 自动创建 KV Namespace (FOOTPRINTS_KV)..."
  OUT="$(npx wrangler kv namespace create FOOTPRINTS_KV)"
  echo "$OUT"
  KV_ID="$(printf '%s' "$OUT" | python3 -c "import sys,re; m=re.search(r'id\s*=\s*"([a-f0-9]+)"', sys.stdin.read()); print(m.group(1) if m else '')")"
  if [ -n "$KV_ID" ]; then
    python3 -c "import pathlib; p=pathlib.Path('wrangler.toml'); p.write_text(p.read_text().replace('REPLACE_WITH_YOUR_KV_NAMESPACE_ID', '$KV_ID'))"
    echo "已自动写入 KV ID: $KV_ID"
  fi
fi

echo "3) 部署 Worker..."
DEPLOY_OUT="$(npx wrangler deploy)"
echo "$DEPLOY_OUT"

WORKER_URL="$(printf '%s' "$DEPLOY_OUT" | python3 -c "import sys,re; m=re.search(r'https://[a-zA-Z0-9._-]+\.workers\.dev', sys.stdin.read()); print(m.group(0) if m else '')")"
if [ -n "$WORKER_URL" ]; then
  python3 -c "import pathlib,re; p=pathlib.Path('../../_data/moments.yml'); p.write_text(re.sub(r'endpoint:\s*"[^"]*"', 'endpoint: "$WORKER_URL"', p.read_text()))"
  echo "已自动将 Worker 地址写入 _data/moments.yml: $WORKER_URL"
fi
