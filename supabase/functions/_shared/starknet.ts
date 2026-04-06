// supabase/functions/_shared/starknet.ts
import { RpcProvider, hash, CallData, Account, Contract } from 'npm:starknet';

const RPC_URL = Deno.env.get('STARKNET_RPC_URL')!;
const ARGENT_CLASS_HASH = Deno.env.get('ARGENT_CLASS_HASH') || '0x0';

export const provider = new RpcProvider({ nodeUrl: RPC_URL });

/**
 * Derive a deterministic Starknet address from a public key.
 */
export function deriveStarknetAddress(publicKey: string): string {
  if (!publicKey) return '0x0';
  
  const constructorCalldata = CallData.compile({
    owner: publicKey,
    guardian: '0x0',
  });

  return hash.calculateContractAddressFromHash(
    publicKey,        // salt
    ARGENT_CLASS_HASH,
    constructorCalldata,
    '0x0',            // deployer address
  );
}

/**
 * Check if a contract is deployed.
 */
export async function isDeployed(address: string): Promise<boolean> {
  try {
    const classHash = await provider.getClassHashAt(address);
    return !!classHash;
  } catch {
    return false;
  }
}

/**
 * Get ERC20 balance for an address.
 */
export async function getBalance(address: string, tokenAddress: string): Promise<string> {
  try {
    const erc20Abi = [
      {
        name: 'balanceOf',
        type: 'function',
        inputs: [{ name: 'account', type: 'felt' }],
        outputs: [{ name: 'balance', type: 'Uint256' }],
        stateMutability: 'view',
      },
    ];
    const contract = new Contract(erc20Abi, tokenAddress, provider);
    const result = await contract.balanceOf(address);
    const raw = BigInt(result.balance.low) + (BigInt(result.balance.high) << 128n);
    return raw.toString();
  } catch (err) {
    console.error('Balance check failed:', err);
    return '0';
  }
}
