// supabase/functions/auth-me/index.ts
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"
import { verifyPrivyToken } from "../_shared/auth.ts"
import { deriveStarknetAddress, isDeployed } from "../_shared/starknet.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const authHeader = req.headers.get('Authorization');
    const { userId, claims } = await verifyPrivyToken(authHeader);

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    )

    const { data: profile, error } = await supabaseClient
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()

    if (error && error.code !== 'PGRST116') throw error;

    if (!profile) {
      // Derive Starknet address from Privy public key or ID
      // If claims.wallet.public_key is available, use it. Otherwise, use a hash of the userId.
      const publicKey = claims.public_key as string || userId;
      const starknetAddress = deriveStarknetAddress(publicKey);
      const deployed = await isDeployed(starknetAddress);

      const { data: newProfile, error: createError } = await supabaseClient
        .from('profiles')
        .insert({
          id: userId,
          email: claims.email as string,
          starknet_address: starknetAddress,
          created_at: new Date().toISOString(),
        })
        .select()
        .single()

      if (createError) throw createError;
      return new Response(JSON.stringify({ ...newProfile, starknet: { address: starknetAddress, deployed } }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { starknet_address } = profile;
    const deployed = await isDeployed(starknet_address);

    return new Response(JSON.stringify({ ...profile, starknet: { address: starknet_address, deployed } }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 401,
    })
  }
})
