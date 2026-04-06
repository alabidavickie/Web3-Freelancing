import { RpcProvider, hash, CallData, stark, Account, Contract } from 'starknet'

const RPC_URL = process.env.STARKNET_RPC_URL!
const ARGENT_CLASS_HASH = process.env.ARGENT_CLASS_HASH!
const PAYMASTER_URL = process.env.PAYMASTER_URL!

export const provider = new RpcProvider({ nodeUrl: RPC_URL })

/**
 * Derive a deterministic Starknet address from a public key.
 * Uses ArgentX V0.5.0 "Ready account" pattern — same as starknet-privy-demo.
 *
 * The address is: hash(classHash, salt=pubKey, constructorCalldata)
 */
export function deriveStarknetAddress(publicKey: string): string {
  const constructorCalldata = CallData.compile({
    owner: publicKey,
    guardian: '0x0',
  })

  const address = hash.calculateContractAddressFromHash(
    publicKey,        // salt
    ARGENT_CLASS_HASH,
    constructorCalldata,
    '0x0',            // deployer address (0x0 for UDC)
  )

  return address
}

/**
 * Check whether a Starknet address is already deployed on-chain.
 */
export async function isDeployed(address: string): Promise<boolean> {
  try {
    const classHash = await provider.getClassHashAt(address)
    return !!classHash
  } catch {
    return false
  }
}

/**
 * Get the ETH / STRK balance of an address.
 */
export async function getBalance(
  address: string,
  tokenAddress: string,
): Promise<string> {
  try {
    const erc20Abi = [
      {
        name: 'balanceOf',
        type: 'function',
        inputs: [{ name: 'account', type: 'felt' }],
        outputs: [{ name: 'balance', type: 'Uint256' }],
        stateMutability: 'view',
      },
    ]
    const contract = new Contract(erc20Abi, tokenAddress, provider)
    const result = await contract.balanceOf(address)
    // result.balance is a Uint256 {low, high}
    const raw = BigInt(result.balance.low) + BigInt(result.balance.high) * BigInt(2 ** 128)
    return raw.toString()
  } catch {
    return '0'
  }
}

export { ARGENT_CLASS_HASH, PAYMASTER_URL }
