# CRYPTOX backend rollout

## Current state
- Static prototype analyzed; no real auth, API calls, database, verified deposits, ledger, escrow, or admin backend existed.
- The new UI is a safe setup-mode shell. It does not display fake financial balances or accept credentials.

## Rollout order
1. Create a dedicated Supabase project for CRYPTOX (do not reuse unrelated projects).
2. Apply the foundation migration and verify RLS policies.
3. Configure Supabase Auth, email redirects, and server-controlled admin app_metadata.
4. Build authenticated user profile and deposit request/proof upload flow.
5. Build admin deposit review, approve/reject, and immutable ledger posting using server-only code.
6. Add P2P listings and order state transitions.
7. Implement escrow only after legal/compliance review and custody architecture decisions.
8. Add audit logs, rate limits, monitoring, test coverage, and deploy previews.

## Safety invariants
- Never store private keys, seed phrases, or exchange API secrets in the app.
- Never credit a wallet from a client request or proof upload alone.
- Admin approval must be server-authorized, idempotent, auditable, and create a ledger record atomically.
- Do not describe P2P funds as escrowed until an actual custody/escrow mechanism exists.
- Real crypto exchange activity requires appropriate compliance and operational controls before launch.
