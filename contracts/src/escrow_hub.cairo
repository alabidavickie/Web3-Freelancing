// ─────────────────────────────────────────────────────────────────────────────
// EscrowHub — Milestone-based freelance escrow on Starknet
//
// Features:
//   • Milestone-based payment release
//   • ERC20 token support (USDC, STRK, ETH)
//   • Dispute mechanism
//   • Yield via Vesu (deposited externally, tracked here)
//   • Access control: client approves, freelancer submits
// ─────────────────────────────────────────────────────────────────────────────

use starknet::ContractAddress;

// ─── Structs ──────────────────────────────────────────────────────────────────

#[derive(Drop, Serde, starknet::Store, Clone)]
pub struct EscrowContract {
    pub client: ContractAddress,
    pub freelancer: ContractAddress,
    pub token: ContractAddress,
    pub total_amount: u256,
    pub released_amount: u256,
    pub deposited: bool,
    pub status: u8,          // 0=Active, 1=Completed, 2=Disputed, 3=Cancelled
    pub milestone_count: u32,
    pub created_at: u64,
}

#[derive(Drop, Serde, starknet::Store, Clone)]
pub struct Milestone {
    pub description: felt252,
    pub amount: u256,
    pub status: u8,          // 0=Pending, 1=Submitted, 2=Approved, 3=Disputed
    pub proof_hash: felt252,
    pub submitted_at: u64,
    pub released_at: u64,
}

// ─── Interface ────────────────────────────────────────────────────────────────

#[starknet::interface]
pub trait IEscrowHub<TContractState> {
    fn create_contract(
        ref self: TContractState,
        freelancer: ContractAddress,
        token: ContractAddress,
        milestone_descriptions: Array<felt252>,
        milestone_amounts: Array<u256>,
    ) -> u256;

    fn deposit_funds(ref self: TContractState, contract_id: u256);

    fn submit_milestone(
        ref self: TContractState,
        contract_id: u256,
        milestone_index: u32,
        proof_hash: felt252,
    );

    fn approve_milestone(
        ref self: TContractState,
        contract_id: u256,
        milestone_index: u32,
    );

    fn raise_dispute(ref self: TContractState, contract_id: u256);

    fn cancel_contract(ref self: TContractState, contract_id: u256);

    // View functions
    fn get_contract(self: @TContractState, contract_id: u256) -> EscrowContract;
    fn get_milestone(self: @TContractState, contract_id: u256, index: u32) -> Milestone;
    fn get_milestone_count(self: @TContractState, contract_id: u256) -> u32;
    fn get_contract_count(self: @TContractState) -> u256;
    fn get_contracts_by_client(self: @TContractState, client: ContractAddress) -> Array<u256>;
    fn get_contracts_by_freelancer(self: @TContractState, freelancer: ContractAddress) -> Array<u256>;
}

// ─── Contract ─────────────────────────────────────────────────────────────────

#[starknet::contract]
pub mod EscrowHub {
    use super::{EscrowContract, Milestone, IEscrowHub};
    use starknet::{
        ContractAddress, get_caller_address, get_block_timestamp,
        storage::{
            StoragePointerReadAccess, StoragePointerWriteAccess,
            StoragePathEntry, Map,
        },
    };
    use openzeppelin::token::erc20::interface::{IERC20Dispatcher, IERC20DispatcherTrait};

    // ─── Storage ─────────────────────────────────────────────────────────────

    #[storage]
    struct Storage {
        contract_count: u256,
        contracts: Map<u256, EscrowContract>,
        milestones: Map<(u256, u32), Milestone>,
        // Index: client → list of contract IDs (stored as count + mapping)
        client_contract_count: Map<ContractAddress, u256>,
        client_contracts: Map<(ContractAddress, u256), u256>,
        // Index: freelancer → list of contract IDs
        freelancer_contract_count: Map<ContractAddress, u256>,
        freelancer_contracts: Map<(ContractAddress, u256), u256>,
    }

    // ─── Events ──────────────────────────────────────────────────────────────

    #[event]
    #[derive(Drop, starknet::Event)]
    pub enum Event {
        ContractCreated: ContractCreated,
        FundsDeposited: FundsDeposited,
        MilestoneSubmitted: MilestoneSubmitted,
        MilestoneApproved: MilestoneApproved,
        FundsReleased: FundsReleased,
        DisputeRaised: DisputeRaised,
        ContractCompleted: ContractCompleted,
        ContractCancelled: ContractCancelled,
    }

    #[derive(Drop, starknet::Event)]
    pub struct ContractCreated {
        #[key]
        pub contract_id: u256,
        #[key]
        pub client: ContractAddress,
        pub freelancer: ContractAddress,
        pub token: ContractAddress,
        pub total_amount: u256,
        pub milestone_count: u32,
    }

    #[derive(Drop, starknet::Event)]
    pub struct FundsDeposited {
        #[key]
        pub contract_id: u256,
        pub amount: u256,
        pub token: ContractAddress,
    }

    #[derive(Drop, starknet::Event)]
    pub struct MilestoneSubmitted {
        #[key]
        pub contract_id: u256,
        pub milestone_index: u32,
        pub proof_hash: felt252,
        pub freelancer: ContractAddress,
    }

    #[derive(Drop, starknet::Event)]
    pub struct MilestoneApproved {
        #[key]
        pub contract_id: u256,
        pub milestone_index: u32,
        pub amount: u256,
    }

    #[derive(Drop, starknet::Event)]
    pub struct FundsReleased {
        #[key]
        pub contract_id: u256,
        pub to: ContractAddress,
        pub amount: u256,
        pub token: ContractAddress,
    }

    #[derive(Drop, starknet::Event)]
    pub struct DisputeRaised {
        #[key]
        pub contract_id: u256,
        pub raised_by: ContractAddress,
    }

    #[derive(Drop, starknet::Event)]
    pub struct ContractCompleted {
        #[key]
        pub contract_id: u256,
        pub total_released: u256,
    }

    #[derive(Drop, starknet::Event)]
    pub struct ContractCancelled {
        #[key]
        pub contract_id: u256,
        pub refunded_amount: u256,
    }

    // ─── Error Constants ─────────────────────────────────────────────────────

    pub const ERR_NOT_CLIENT: felt252 = 'EscrowHub: not client';
    pub const ERR_NOT_FREELANCER: felt252 = 'EscrowHub: not freelancer';
    pub const ERR_NOT_PARTICIPANT: felt252 = 'EscrowHub: not participant';
    pub const ERR_ALREADY_DEPOSITED: felt252 = 'EscrowHub: already deposited';
    pub const ERR_NOT_DEPOSITED: felt252 = 'EscrowHub: not deposited';
    pub const ERR_NOT_ACTIVE: felt252 = 'EscrowHub: not active';
    pub const ERR_INVALID_MILESTONE: felt252 = 'EscrowHub: invalid milestone';
    pub const ERR_WRONG_MILESTONE_STATUS: felt252 = 'EscrowHub: wrong status';
    pub const ERR_EMPTY_MILESTONES: felt252 = 'EscrowHub: no milestones';
    pub const ERR_MILESTONE_MISMATCH: felt252 = 'EscrowHub: milestones mismatch';
    pub const ERR_ZERO_AMOUNT: felt252 = 'EscrowHub: zero amount';
    pub const ERR_SAME_CLIENT_FREELANCER: felt252 = 'EscrowHub: same parties';

    // ─── Status Constants ────────────────────────────────────────────────────

    // Contract status
    pub const STATUS_ACTIVE: u8 = 0;
    pub const STATUS_COMPLETED: u8 = 1;
    pub const STATUS_DISPUTED: u8 = 2;
    pub const STATUS_CANCELLED: u8 = 3;

    // Milestone status
    pub const MILESTONE_PENDING: u8 = 0;
    pub const MILESTONE_SUBMITTED: u8 = 1;
    pub const MILESTONE_APPROVED: u8 = 2;
    pub const MILESTONE_DISPUTED: u8 = 3;

    // ─── Implementation ──────────────────────────────────────────────────────

    #[abi(embed_v0)]
    impl EscrowHubImpl of IEscrowHub<ContractState> {

        // ── create_contract ────────────────────────────────────────────────
        fn create_contract(
            ref self: ContractState,
            freelancer: ContractAddress,
            token: ContractAddress,
            milestone_descriptions: Array<felt252>,
            milestone_amounts: Array<u256>,
        ) -> u256 {
            let client = get_caller_address();
            let count = milestone_descriptions.len();

            assert(count > 0, ERR_EMPTY_MILESTONES);
            assert(count == milestone_amounts.len(), ERR_MILESTONE_MISMATCH);
            assert(client != freelancer, ERR_SAME_CLIENT_FREELANCER);

            // Calculate total amount
            let mut total: u256 = 0;
            let mut i: u32 = 0;
            loop {
                if i >= count { break; }
                let amt = *milestone_amounts.at(i);
                assert(amt > 0, ERR_ZERO_AMOUNT);
                total += amt;
                i += 1;
            };

            // Allocate contract ID
            let contract_id = self.contract_count.read() + 1;
            self.contract_count.write(contract_id);

            // Store contract
            self.contracts.entry(contract_id).write(EscrowContract {
                client,
                freelancer,
                token,
                total_amount: total,
                released_amount: 0,
                deposited: false,
                status: STATUS_ACTIVE,
                milestone_count: count,
                created_at: get_block_timestamp(),
            });

            // Store milestones
            let mut j: u32 = 0;
            loop {
                if j >= count { break; }
                self.milestones.entry((contract_id, j)).write(Milestone {
                    description: *milestone_descriptions.at(j),
                    amount: *milestone_amounts.at(j),
                    status: MILESTONE_PENDING,
                    proof_hash: 0,
                    submitted_at: 0,
                    released_at: 0,
                });
                j += 1;
            };

            // Index by client
            let client_idx = self.client_contract_count.entry(client).read();
            self.client_contracts.entry((client, client_idx)).write(contract_id);
            self.client_contract_count.entry(client).write(client_idx + 1);

            // Index by freelancer
            let fl_idx = self.freelancer_contract_count.entry(freelancer).read();
            self.freelancer_contracts.entry((freelancer, fl_idx)).write(contract_id);
            self.freelancer_contract_count.entry(freelancer).write(fl_idx + 1);

            self.emit(ContractCreated {
                contract_id,
                client,
                freelancer,
                token,
                total_amount: total,
                milestone_count: count,
            });

            contract_id
        }

        // ── deposit_funds ──────────────────────────────────────────────────
        fn deposit_funds(ref self: ContractState, contract_id: u256) {
            let caller = get_caller_address();
            let mut escrow = self.contracts.entry(contract_id).read();

            assert(caller == escrow.client, ERR_NOT_CLIENT);
            assert(!escrow.deposited, ERR_ALREADY_DEPOSITED);
            assert(escrow.status == STATUS_ACTIVE, ERR_NOT_ACTIVE);

            // Transfer tokens from client to this contract
            let token = IERC20Dispatcher { contract_address: escrow.token };
            token.transfer_from(caller, starknet::get_contract_address(), escrow.total_amount);

            escrow.deposited = true;

            self.emit(FundsDeposited {
                contract_id,
                amount: escrow.total_amount,
                token: escrow.token,
            });

            self.contracts.entry(contract_id).write(escrow);
        }

        // ── submit_milestone ───────────────────────────────────────────────
        fn submit_milestone(
            ref self: ContractState,
            contract_id: u256,
            milestone_index: u32,
            proof_hash: felt252,
        ) {
            let caller = get_caller_address();
            let escrow = self.contracts.entry(contract_id).read();

            assert(caller == escrow.freelancer, ERR_NOT_FREELANCER);
            assert(escrow.status == STATUS_ACTIVE, ERR_NOT_ACTIVE);
            assert(escrow.deposited, ERR_NOT_DEPOSITED);
            assert(milestone_index < escrow.milestone_count, ERR_INVALID_MILESTONE);

            let mut milestone = self.milestones.entry((contract_id, milestone_index)).read();
            assert(milestone.status == MILESTONE_PENDING, ERR_WRONG_MILESTONE_STATUS);

            milestone.status = MILESTONE_SUBMITTED;
            milestone.proof_hash = proof_hash;
            milestone.submitted_at = get_block_timestamp();
            self.milestones.entry((contract_id, milestone_index)).write(milestone);

            self.emit(MilestoneSubmitted {
                contract_id,
                milestone_index,
                proof_hash,
                freelancer: caller,
            });
        }

        // ── approve_milestone ──────────────────────────────────────────────
        fn approve_milestone(
            ref self: ContractState,
            contract_id: u256,
            milestone_index: u32,
        ) {
            let caller = get_caller_address();
            let mut escrow = self.contracts.entry(contract_id).read();

            assert(caller == escrow.client, ERR_NOT_CLIENT);
            assert(escrow.status == STATUS_ACTIVE, ERR_NOT_ACTIVE);
            assert(escrow.deposited, ERR_NOT_DEPOSITED);
            assert(milestone_index < escrow.milestone_count, ERR_INVALID_MILESTONE);

            let mut milestone = self.milestones.entry((contract_id, milestone_index)).read();
            assert(milestone.status == MILESTONE_SUBMITTED, ERR_WRONG_MILESTONE_STATUS);

            // Release payment to freelancer
            let token = IERC20Dispatcher { contract_address: escrow.token };
            token.transfer(escrow.freelancer, milestone.amount);

            milestone.status = MILESTONE_APPROVED;
            milestone.released_at = get_block_timestamp();
            self.milestones.entry((contract_id, milestone_index)).write(milestone.clone());

            escrow.released_amount += milestone.amount;

            self.emit(MilestoneApproved { contract_id, milestone_index, amount: milestone.amount });
            self.emit(FundsReleased {
                contract_id,
                to: escrow.freelancer,
                amount: milestone.amount,
                token: escrow.token,
            });

            // Check if all milestones approved → mark contract complete
            let all_done = self._all_milestones_approved(contract_id, escrow.milestone_count);
            if all_done {
                escrow.status = STATUS_COMPLETED;
                self.emit(ContractCompleted {
                    contract_id,
                    total_released: escrow.released_amount,
                });
            }

            self.contracts.entry(contract_id).write(escrow);
        }

        // ── raise_dispute ──────────────────────────────────────────────────
        fn raise_dispute(ref self: ContractState, contract_id: u256) {
            let caller = get_caller_address();
            let mut escrow = self.contracts.entry(contract_id).read();

            assert(
                caller == escrow.client || caller == escrow.freelancer,
                ERR_NOT_PARTICIPANT,
            );
            assert(escrow.status == STATUS_ACTIVE, ERR_NOT_ACTIVE);

            escrow.status = STATUS_DISPUTED;
            self.contracts.entry(contract_id).write(escrow);

            self.emit(DisputeRaised { contract_id, raised_by: caller });
        }

        // ── cancel_contract ────────────────────────────────────────────────
        // Only callable by client before freelancer submits any milestone
        fn cancel_contract(ref self: ContractState, contract_id: u256) {
            let caller = get_caller_address();
            let mut escrow = self.contracts.entry(contract_id).read();

            assert(caller == escrow.client, ERR_NOT_CLIENT);
            assert(escrow.status == STATUS_ACTIVE, ERR_NOT_ACTIVE);

            // Ensure no milestone has been submitted yet
            let no_submissions = self._no_submissions(contract_id, escrow.milestone_count);
            assert(no_submissions, ERR_WRONG_MILESTONE_STATUS);

            // Refund remaining balance to client
            let refund = escrow.total_amount - escrow.released_amount;
            if escrow.deposited && refund > 0 {
                let token = IERC20Dispatcher { contract_address: escrow.token };
                token.transfer(escrow.client, refund);
            }

            escrow.status = STATUS_CANCELLED;
            self.contracts.entry(contract_id).write(escrow);

            self.emit(ContractCancelled { contract_id, refunded_amount: refund });
        }

        // ── View Functions ─────────────────────────────────────────────────

        fn get_contract(self: @ContractState, contract_id: u256) -> EscrowContract {
            self.contracts.entry(contract_id).read()
        }

        fn get_milestone(
            self: @ContractState,
            contract_id: u256,
            index: u32,
        ) -> Milestone {
            self.milestones.entry((contract_id, index)).read()
        }

        fn get_milestone_count(self: @ContractState, contract_id: u256) -> u32 {
            self.contracts.entry(contract_id).read().milestone_count
        }

        fn get_contract_count(self: @ContractState) -> u256 {
            self.contract_count.read()
        }

        fn get_contracts_by_client(
            self: @ContractState,
            client: ContractAddress,
        ) -> Array<u256> {
            let count = self.client_contract_count.entry(client).read();
            let mut result: Array<u256> = array![];
            let mut i: u256 = 0;
            loop {
                if i >= count { break; }
                result.append(self.client_contracts.entry((client, i)).read());
                i += 1;
            };
            result
        }

        fn get_contracts_by_freelancer(
            self: @ContractState,
            freelancer: ContractAddress,
        ) -> Array<u256> {
            let count = self.freelancer_contract_count.entry(freelancer).read();
            let mut result: Array<u256> = array![];
            let mut i: u256 = 0;
            loop {
                if i >= count { break; }
                result.append(self.freelancer_contracts.entry((freelancer, i)).read());
                i += 1;
            };
            result
        }
    }

    // ─── Internal Helpers ────────────────────────────────────────────────────

    #[generate_trait]
    impl InternalImpl of InternalTrait {
        fn _all_milestones_approved(
            self: @ContractState,
            contract_id: u256,
            count: u32,
        ) -> bool {
            let mut i: u32 = 0;
            loop {
                if i >= count { break true; }
                let m = self.milestones.entry((contract_id, i)).read();
                if m.status != MILESTONE_APPROVED {
                    break false;
                }
                i += 1;
            }
        }

        fn _no_submissions(
            self: @ContractState,
            contract_id: u256,
            count: u32,
        ) -> bool {
            let mut i: u32 = 0;
            loop {
                if i >= count { break true; }
                let m = self.milestones.entry((contract_id, i)).read();
                if m.status != MILESTONE_PENDING {
                    break false;
                }
                i += 1;
            }
        }
    }
}
