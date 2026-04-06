// supabase/functions/escrow-manager/index.ts
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { CallData, uint256, shortString } from "npm:starknet"
import { verifyPrivyToken } from "../_shared/auth.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const TOKEN_ADDRESSES: Record<string, string> = {
  USDC: '0x053c91253bc9682c04929ca02ed00b3e423f6710d2ee7e0d5ebb06f3ecf368a8',
  STRK: '0x04718f5a0fc34cc1af16a1cdee98ffb20c31f5cd61d6ab07201858f4287c938d',
  ETH:  '0x049d36570d4e46f48e99674bd3fcc84644ddd6b96f7c741b1562b82f9e004dc7',
}

const ESCROW_CONTRACT = Deno.env.get('ESCROW_CONTRACT_ADDRESS') ?? '0x0';

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const authHeader = req.headers.get('Authorization');
    const { userId } = await verifyPrivyToken(authHeader);

    const { action, ...payload } = await req.json();

    if (action === 'create') {
      return handleCreate(payload);
    } else if (action === 'release') {
      return handleRelease(payload);
    } else if (action === 'dispute') {
      return handleDispute(payload);
    }

    return new Response(JSON.stringify({ error: 'Invalid action' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });

  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 401,
    })
  }
})

async function handleCreate(body: any) {
  const { freelancer, token = 'USDC', milestones } = body;

  const tokenAddress = TOKEN_ADDRESSES[token.toUpperCase()] ?? TOKEN_ADDRESSES.USDC
  const decimals = tokenAddress === TOKEN_ADDRESSES.USDC ? 6 : 18

  const milestoneAmounts = milestones.map((m: any) =>
    BigInt(Math.round(m.amount * (decimals === 6 ? 1_000_000 : 1e18))),
  )
  const totalRaw = milestoneAmounts.reduce((a: bigint, b: bigint) => a + b, 0n)

  const descriptions = milestones.map((m: any) => {
    const truncated = m.title.slice(0, 31)
    return shortString.encodeShortString(truncated)
  })

  // Encode milestone descriptions as felt252 short strings (max 31 chars each)
  const milestoneTuples: any[] = []
  for (let i = 0; i < milestones.length; i++) {
    milestoneTuples.push({
      '0': descriptions[i],                           // felt252 description
      '1': uint256.bnToUint256(milestoneAmounts[i]),   // u256 amount
    })
  }

  const calls = [
    {
      contractAddress: tokenAddress,
      entrypoint: 'approve',
      calldata: CallData.compile({
        spender: ESCROW_CONTRACT,
        amount: uint256.bnToUint256(totalRaw),
      }),
    },
    {
      contractAddress: ESCROW_CONTRACT,
      entrypoint: 'create_contract',
      calldata: CallData.compile({
        freelancer,
        token: tokenAddress,
        milestones: milestoneTuples,
      }),
    }
  ]

  return new Response(JSON.stringify({ calls, token: token.toUpperCase(), totalRaw: totalRaw.toString() }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

async function handleRelease(body: any) {
  const { contractId, milestoneId } = body;
  
  const calls = [
    {
      contractAddress: ESCROW_CONTRACT,
      entrypoint: 'approve_milestone',
      calldata: CallData.compile({
        contract_id: uint256.bnToUint256(BigInt(contractId)),
        milestone_index: Number(milestoneId),
      }),
    },
  ];

  return new Response(JSON.stringify({ calls }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function handleDispute(body: any) {
  // Logic from Express /dispute route
  return new Response(JSON.stringify({ note: 'Not implemented' }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    status: 501
  });
}
