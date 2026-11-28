//! Ukweli ("truth" in Swahili): on-chain proof-of-origin for photos.
//!
//! Each sealed photo gets one PDA at seeds [b"proof", sha256]. Anyone can
//! recompute the SHA-256 of an image, derive the PDA and read who sealed it
//! and when. `init` guarantees a given exact image can only be sealed once.
//!
//! Solana Playground: paste this file as src/lib.rs, click Build, then Deploy.
//! Playground rewrites `declare_id!` with your program's address on build.

use anchor_lang::prelude::*;

declare_id!("38ktdWmzQPrFeDjQAb4DoT5AHbRHoZsvEuN6deGX4bEL");

/// Maximum caption length in bytes (UTF-8).
pub const MAX_CAPTION_LEN: usize = 64;

#[program]
pub mod ukweli {
    use super::*;

    pub fn register_proof(
        ctx: Context<RegisterProof>,
        sha256: [u8; 32],
        phash: u64,
        caption: String,
    ) -> Result<()> {
        require!(caption.len() <= MAX_CAPTION_LEN, UkweliError::CaptionTooLong);

        let clock = Clock::get()?;
        let proof = &mut ctx.accounts.proof;
        proof.owner = ctx.accounts.owner.key();
        proof.sha256 = sha256;
        proof.phash = phash;
        proof.timestamp = clock.unix_timestamp;
        proof.slot = clock.slot;
        proof.caption = caption;
        proof.bump = ctx.bumps.proof;

        emit!(ProofRegistered {
            proof: proof.key(),
            owner: proof.owner,
            sha256,
            phash,
            timestamp: proof.timestamp,
            slot: proof.slot,
        });
        Ok(())
    }
}

#[derive(Accounts)]
#[instruction(sha256: [u8; 32])]
pub struct RegisterProof<'info> {
    #[account(
        init,
        payer = owner,
        space = 8 + Proof::INIT_SPACE,
        seeds = [b"proof", sha256.as_ref()],
        bump
    )]
    pub proof: Account<'info, Proof>,

    #[account(mut)]
    pub owner: Signer<'info>,

    pub system_program: Program<'info, System>,
}

#[account]
#[derive(InitSpace)]
pub struct Proof {
    pub owner: Pubkey,
    pub sha256: [u8; 32],
    pub phash: u64,
    pub timestamp: i64,
    pub slot: u64,
    #[max_len(64)]
    pub caption: String,
    pub bump: u8,
}

#[event]
pub struct ProofRegistered {
    pub proof: Pubkey,
    pub owner: Pubkey,
    pub sha256: [u8; 32],
    pub phash: u64,
    pub timestamp: i64,
    pub slot: u64,
}

#[error_code]
pub enum UkweliError {
    #[msg("Caption must be at most 64 bytes")]
    CaptionTooLong,
}
