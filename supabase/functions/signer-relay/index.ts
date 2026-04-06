// supabase/functions/signer-relay/index.ts
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { Account, RpcProvider, CallData } from "npm:starknet"
import { verifyPrivyToken } from "../_shared/auth.ts"
import { provider } from "../_shared/starknet.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const ARGENT_CLASS_HASH = Deno.env.get('ARGENT_CLASS_HASH') || '0x0';

function getSignerAccount(): Account | null {
  const pk = Deno.env.get('SIGNER_PRIVATE_KEY');
  const addr = Deno.env.get('SIGNER_ACCOUNT_ADDRESS');
  if (!pk || !addr || pk.includes('your_starknet_private_key_here')) return null;
  return new Account(provider, addr, pk);
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const authHeader = req.headers.get('Authorization');
    const { userId } = await verifyPrivyToken(authHeader);

    const { action, ...payload } = await req.json();

    if (action === 'status') {
      const account = getSignerAccount();
      if (!account) return new Response(JSON.stringify({ configured: false, mode: 'demo' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      return new Response(JSON.stringify({ configured: true, mode: 'live', address: account.address }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    if (action === 'deploy') {
      const { publicKey } = payload;
      const account = getSignerAccount();
      
      if (!account) {
        return new Response(JSON.stringify({ demo: true, message: 'Deployment skipped in demo mode' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }

      const constructorCalldata = CallData.compile({ owner: publicKey, guardian: '0x0' });
      const { transaction_hash } = await account.deployContract({
        classHash: ARGENT_CLASS_HASH,
        constructorCalldata,
        salt: publicKey,
      });

      return new Response(JSON.stringify({ txHash: transaction_hash, deploying: true }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    if (action === 'relay') {
      const { calls } = payload;
      const account = getSignerAccount();

      // ── DEMO MODE ───────────────────────────────────────────────────────────────
      if (!account) {
        await new Promise((r) => setTimeout(r, 1200));
        const demoHash = '0x0' + Array.from({ length: 63 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
        return new Response(JSON.stringify({
          txHash: demoHash,
          demo: true,
          explorerUrl: `https://sepolia.starkscan.co/tx/${demoHash}`,
        }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }

      // ── LIVE MODE ───────────────────────────────────────────────────────────────
      const { transaction_hash } = await account.execute(calls);
      return new Response(JSON.stringify({
        txHash: transaction_hash,
        demo: false,
        explorerUrl: `https://sepolia.starkscan.co/tx/${transaction_hash}`,
      }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    return new Response(JSON.stringify({ error: 'Invalid action' }), { status: 400, headers: corsHeaders });

  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    })
  }
})
