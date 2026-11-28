//! Ukweli ("truth" in Swahili): on-chain proof-of-origin for photos.
//!
//! Each sealed photo gets one PDA at seeds [b"proof", sha256]. Anyone can
//! recompute the SHA-256 of an image, derive the PDA and read who sealed it
//! and when. `init` guarantees a given exact image can only be sealed once.
//!
//! Verified edits: the photographer who sealed a photo can seal an edited
//! version (crop, resize, colour fix) and link it to the original. The edit
//! gets its own normal Proof plus an EditLink at [b"edit", sha256] pointing
//! to the parent proof. Only the owner of the parent proof can do this.
//!
//! Solana Playground: paste this file as src/lib.rs, click Build, then Deploy
//! (or Upgrade for an existing deployment).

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
        let owner = ctx.accounts.owner.key();
        let bump = ctx.bumps.proof;
        let proof = &mut ctx.accounts.proof;
        write_proof(proof, owner, sha256, phash, caption, bump)?;

        emit!(ProofRegistered {
            proof: proof.key(),
            owner,
            sha256,
            phash,
            timestamp: proof.timestamp,
            slot: proof.slot,
        });
        Ok(())
    }

    /// Seal an edited version of a photo the signer already sealed.
    pub fn register_edit(
        ctx: Context<RegisterEdit>,
        sha256: [u8; 32],
        phash: u64,
        caption: String,
        parent_sha256: [u8; 32],
    ) -> Result<()> {
        require!(sha256 != parent_sha256, UkweliError::EditOfItself);

        let owner = ctx.accounts.owner.key();
        let proof_bump = ctx.bumps.proof;
        let proof = &mut ctx.accounts.proof;
        write_proof(proof, owner, sha256, phash, caption, proof_bump)?;

        let link = &mut ctx.accounts.edit_link;
        link.parent = ctx.accounts.parent.key();
        link.parent_sha256 = parent_sha256;
        link.sha256 = sha256;
        link.bump = ctx.bumps.edit_link;

        emit!(EditRegistered {
            proof: proof.key(),
            parent: link.parent,
            owner,
            sha256,
            parent_sha256,
            timestamp: proof.timestamp,
        });
        Ok(())
    }
}

fn write_proof(
    proof: &mut Account<Proof>,
    owner: Pubkey,
    sha256: [u8; 32],
    phash: u64,
    caption: String,
    bump: u8,
) -> Result<()> {
    require!(caption.len() <= MAX_CAPTION_LEN, UkweliError::CaptionTooLong);
    let clock = Clock::get()?;
    proof.owner = owner;
    proof.sha256 = sha256;
    proof.phash = phash;
    proof.timestamp = clock.unix_timestamp;
    proof.slot = clock.slot;
    proof.caption = caption;
    proof.bump = bump;
    Ok(())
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

#[derive(Accounts)]
#[instruction(sha256: [u8; 32], phash: u64, caption: String, parent_sha256: [u8; 32])]
pub struct RegisterEdit<'info> {
    #[account(
        init,
        payer = owner,
        space = 8 + Proof::INIT_SPACE,
        seeds = [b"proof", sha256.as_ref()],
        bump
    )]
    pub proof: Account<'info, Proof>,

    #[account(
        init,
        payer = owner,
        space = 8 + EditLink::INIT_SPACE,
        seeds = [b"edit", sha256.as_ref()],
        bump
    )]
    pub edit_link: Account<'info, EditLink>,

    /// The original (or earlier edit) this photo was derived from.
    /// Must have been sealed by the same wallet.
    #[account(
        seeds = [b"proof", parent_sha256.as_ref()],
        bump = parent.bump,
        has_one = owner @ UkweliError::NotParentOwner
    )]
    pub parent: Account<'info, Proof>,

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

#[account]
#[derive(InitSpace)]
pub struct EditLink {
    /// Parent Proof PDA.
    pub parent: Pubkey,
    /// Parent's SHA-256 (so clients can walk the lineage without extra lookups).
    pub parent_sha256: [u8; 32],
    /// This edit's own SHA-256 (so "edits of X" can be listed with one query).
    pub sha256: [u8; 32],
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

#[event]
pub struct EditRegistered {
    pub proof: Pubkey,
    pub parent: Pubkey,
    pub owner: Pubkey,
    pub sha256: [u8; 32],
    pub parent_sha256: [u8; 32],
    pub timestamp: i64,
}

#[error_code]
pub enum UkweliError {
    #[msg("Caption must be at most 64 bytes")]
    CaptionTooLong,
    #[msg("Only the wallet that sealed the original can seal an edit of it")]
    NotParentOwner,
    #[msg("An edit must differ from its parent")]
    EditOfItself,
}
