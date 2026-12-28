#!/bin/sh
# Publishes the Rainns price service to Cloudflare and sets the owner password.
# Needs: `npx wrangler login` done once on this computer.
# Use:   RAINN_ADMIN_PASSWORD='the password' sh worker/deploy.sh   (the password is hashed here; only the hash is sent)
#        sh worker/deploy.sh                                        (publish the code only, keep the current password)
set -e
cd "$(dirname "$0")"
W="npx --yes wrangler@latest"
ID=$($W kv namespace list 2>/dev/null | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{const a=JSON.parse(s.slice(s.indexOf("[")));const n=a.find(x=>/rainn-prices/i.test(x.title));console.log(n?n.id:"")}catch(e){console.log("")}})')
if [ -z "$ID" ]; then
  ID=$($W kv namespace create rainn-prices-STORE 2>&1 | grep -Eo '[0-9a-f]{32}' | head -1)
fi
[ -n "$ID" ] || { echo "Could not find or create the price store."; exit 1; }
sed "s/REPLACED_AT_DEPLOY/$ID/" wrangler.toml > .wrangler.deploy.toml
$W deploy --config .wrangler.deploy.toml 2>&1 | tail -6
if [ -n "$RAINN_ADMIN_PASSWORD" ]; then
  HASH=$(node --input-type=module -e 'import("./prices-worker.mjs").then(async m=>console.log(JSON.stringify(await m.makeHash(process.env.RAINN_ADMIN_PASSWORD))))')
  if $W kv key put admin "$HASH" --binding STORE --config .wrangler.deploy.toml --remote >/dev/null 2>&1; then echo "Owner password set."; else echo "The owner password was NOT set. Run this again."; rm -f .wrangler.deploy.toml; exit 1; fi
fi
rm -f .wrangler.deploy.toml
