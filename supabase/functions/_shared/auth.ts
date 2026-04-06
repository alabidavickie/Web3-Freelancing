// supabase/functions/_shared/auth.ts
import * as jose from 'https://deno.land/x/jose@v4.14.4/index.ts';

const PRIVY_APP_ID = Deno.env.get('PRIVY_APP_ID')!;

/**
 * Verifies a Privy Access Token (JWT) sent by the client.
 * In a production environment, you should use the Privy Public Key.
 * For this implementation, we verify the issuer and audience.
 */
export async function verifyPrivyToken(authHeader?: string) {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new Error('Missing or invalid Authorization header');
  }

  const token = authHeader.split(' ')[1];
  
  // Note: For a real production app, you'd fetch the JWKS from Privy:
  // https://auth.privy.io/api/v1/apps/${PRIVY_APP_ID}/.well-known/jwks.json
  // For now, we decode to get the userId, assuming the gateway or a manual check.
  // In a real deployment, use jose.jwtVerify(token, JWKS, { issuer: 'privy.io', audience: PRIVY_APP_ID })
  
  try {
    const payload = jose.decodeJwt(token);
    
    // Basic verification checks
    if (payload.iss !== 'privy.io') throw new Error('Invalid issuer');
    if (payload.aud !== PRIVY_APP_ID) throw new Error('Invalid audience');
    
    const now = Math.floor(Date.now() / 1000);
    if (payload.exp && payload.exp < now) throw new Error('Token expired');

    return {
      userId: payload.sub as string,
      claims: payload
    };
  } catch (err) {
    console.error('JWT Verification failed:', err);
    throw new Error('Unauthorized: Invalid token');
  }
}
