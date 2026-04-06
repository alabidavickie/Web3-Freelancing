// supabase/functions/escrow-read/index.ts
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { Contract, uint256 } from "npm:starknet"
import { getBalance, provider, isDeployed } from "../_shared/starknet.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const ESCROW_CONTRACT = Deno.env.get('ESCROW_CONTRACT_ADDRESS') ?? '0x0';
const TOKEN_ADDRESSES: Record<string, string> = {
  USDC: '0x053c91253bc9682c04929ca02ed00b3e423f6710d2ee7e0d5ebb06f3ecf368a8',
  STRK: '0x04718f5a0fc34cc1af16a1cdee98ffb20c31f5cd61d6ab07201858f4287c938d',
  ETH:  '0x049d36570d4e46f48e99674bd3fcc84644ddd6b96f7c741b1562b82f9e004dc7',
}

const ESCROW_ABI = [
  {
    name: 'get_contract',
    type: 'function',
    inputs: [{ name: 'contract_id', type: 'core::integer::u256' }],
    outputs: [{ type: 'escrow_hub::EscrowContract' }],
    state_mutability: 'view',
  },
  {
    name: 'get_milestone_count',
    type: 'function',
    inputs: [{ name: 'contract_id', type: 'core::integer::u256' }],
    outputs: [{ type: 'core::integer::u32' }],
    state_mutability: 'view',
  },
] as const;

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { action, ...payload } = await req.json();

    if (action === 'balance') {
      const { address, token = 'USDC' } = payload;
      const tokenAddress = TOKEN_ADDRESSES[token.toUpperCase()] || TOKEN_ADDRESSES.USDC;
      const raw = await getBalance(address, tokenAddress);
      const decimals = token.toUpperCase() === 'USDC' ? 6 : 18;
      const formatted = (Number(raw) / 10 ** decimals).toFixed(decimals === 6 ? 2 : 6);

      return new Response(JSON.stringify({ address, token: token.toUpperCase(), raw, formatted }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'get') {
      const { contractId } = payload;
      const escrow = new Contract(ESCROW_ABI as any, ESCROW_CONTRACT, provider);
      
      const contractData = await escrow.get_contract(uint256.bnToUint256(BigInt(contractId)));
      const milestoneCount = Number(await escrow.get_milestone_count(uint256.bnToUint256(BigInt(contractId))));

      return new Response(JSON.stringify({ 
        id: contractId,
        deployed: true,
        milestoneCount,
        status: Number(contractData.status),
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'check-deployed') {
      const { address } = payload;
      const deployed = await isDeployed(address);
      return new Response(JSON.stringify({ address, deployed }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ error: 'Invalid action' }), { status: 400, headers: corsHeaders });

  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    })
  }
})
