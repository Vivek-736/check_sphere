# CheckSphere — 3D Chess Platform Plan & Architecture

## 1. Project Overview & Core Capabilities

**CheckSphere** is a 3D online chess platform built with Next.js 16, React 19, Three.js, Convex, Clerk (Auth + Billing), Stockfish, and the Vercel `eve` agent framework.

### Core Features
1. **3D Chess Experience (Three.js)**: Interactive 3D chessboard and pieces with orbit camera controls, raycasted square/piece selection, legal move indicators, smooth piece animations, and 3D visual tutor overlays (move arrows & tactical square highlights).
2. **Online PvP Matchmaking (Clerk + Convex)**: Real-time matchmaking queue, ELO/rating tracking, authoritative server-validated moves, live game state sync, clocks, draw/resign flows, and move history.
3. **AI Opponent (Stockfish + Vercel `eve`)**: Play against Stockfish across **5 difficulty levels** (Level 1: Beginner → Level 5: Grandmaster) paired with a conversational **Vercel `eve` AI Opponent Agent** that talks with the player during gameplay based on board state and evaluation swings.
4. **Clerk Billing & Pro AI Tutor (\$9.99/mo + Annual)**:
   - **Free Tier**: 3D Chess, Online PvP Matchmaking, AI Play (Levels 1–5) with `eve` opponent commentary.
   - **Pro Tier (`pro` plan — \$9.99/month or annual option)**: Unlocks the `ai_tutor` feature — an on-screen **AI Chess Tutor** powered by `eve` with specialized chess teaching tools that visually highlights the best next move on the 3D board, explains *why*, and answers interactive questions in chat.

---

## 2. Engineering Rules & Tooling Discipline

- **Never assume APIs from memory.** Always consult the installed documentation and skills before writing code:
  - **Next.js 16**: Read `node_modules/next/dist/docs/` (note: `cacheComponents: true` is enabled in `next.config.ts`, so dynamic `auth()` calls must be inside `<Suspense>` or paired with `loading.tsx`).
  - **Convex**: Read `node_modules/convex/docs/what-to-use-when.md` and `.agents/skills/convex-expert/SKILL.md` before editing `convex/`.
  - **Clerk Auth & Billing**: Follow `.agents/skills/clerk-billing/SKILL.md`, `.agents/skills/clerk-nextjs-patterns/SKILL.md`, `.agents/skills/clerk-cli/SKILL.md`, and `.agents/skills/clerk-webhooks/SKILL.md`. Use `clerk` CLI (`clerk enable billing`, `clerk config pull`, `clerk config patch`, `clerk webhooks listen`) and Clerk MCP tools.
  - **Vercel `eve`**: Read `node_modules/eve/docs/README.md` and `.agents/skills/eve/SKILL.md` after installing `eve` before writing agent code (remember to wrap `defineDynamic` side effects in `ctx.memo(key, fn)`).

---

## 3. System Architecture

```text
┌───────────────────────────────────────────────────────────────────────────┐
│                        Next.js 16 App Router (Client)                     │
│  ┌──────────────────────────┐  ┌───────────────────────────────────────┐  │
│  │   Three.js 3D Viewport   │  │       Game HUD & Interactive Panels   │  │
│  │  - Board & 3D Pieces     │  │  - Clocks, SAN History, Captured      │  │
│  │  - Raycasting & Anims    │  │  - AI Opponent Chat (eve)             │  │
│  │  - 3D Tutor Overlays     │  │  - Pro AI Tutor Chat & Tools (eve)    │  │
│  │    (Arrows & Highlights) │  │  - Clerk <PricingTable /> / <Show>    │  │
│  └────────────┬─────────────┘  └───────────────────┬───────────────────┘  │
│               │          chess.js + Stockfish WASM │                      │
│               └──────────────────┬─────────────────┘                      │
└──────────────────────────────────┼────────────────────────────────────────┘
                                   │
         ┌─────────────────────────┼─────────────────────────┐
         ▼                         ▼                         ▼
┌─────────────────┐      ┌──────────────────┐      ┌───────────────────────┐
│   Clerk Auth    │      │  Convex Backend  │      │  Next.js API Routes   │
│  & Billing      │      │  (Realtime DB)   │      │  (Vercel eve Runtime) │
│                 │      │                  │      │                       │
│ - User Sessions │◄────►│ - users          │      │ - Opponent Agent      │
│ - has({plan})   │      │ - matchmaking    │      │ - Pro Tutor Agent     │
│ - has({feature})│      │ - games & moves  │      │   (gated by           │
│ - PricingTable  │      │ - Server-side    │      │    ai_tutor feature)  │
│ - Webhooks      │      │   move validation│      │ - Stockfish / Tools   │
└─────────────────┘      └──────────────────┘      └───────────────────────┘
```

### Key Architectural Decisions

#### A. 3D Rendering (`Three.js`)
- **Viewport Component**: Dedicated client component managing `WebGLRenderer`, `PerspectiveCamera`, `OrbitControls`, directional + ambient lighting, and responsive resize handling.
- **Board & Pieces**: 8×8 procedural/textured board with rank/file coordinates, distinct White/Black piece geometries (procedural lathed/extruded or glTF), and smooth interpolation (`lerp`) for piece movement and captures.
- **Interaction & Overlays**:
  - Raycaster maps pointer clicks to board squares (`a1`–`h8`).
  - Highlights selected piece, legal destination squares, and last move.
  - **Pro Tutor 3D Overlay Layer**: Renders 3D directional arrows (source → target square) and pulsing square rings (threatened pieces, tactical motifs, recommended move) driven by the Tutor Agent's tool outputs.

#### B. Realtime PvP & Persistence (`Convex`)
- **Auth**: `convex/auth.config.ts` validates Clerk JWTs via `CLERK_JWT_ISSUER_DOMAIN`. Every mutation/query derives caller identity from `ctx.auth.getUserIdentity()` (never from client-supplied user IDs).
- **Schema (`convex/schema.ts`)**:
  - `users`: `clerkId`, `username`, `avatarUrl`, `rating` (default 1200), `wins`, `losses`, `draws`, `createdAt`.
  - `matchmakingQueue`: `userId`, `rating`, `timeControl` (e.g., `"5+0"`, `"10+0"`), `status`, `createdAt`.
  - `games`: `mode` (`"pvp" | "ai"`), `whiteUserId`, `blackUserId`, `aiDifficulty` (`1..5`), `fen`, `pgn`, `turn` (`"w" | "b"`), `status` (`"active" | "completed" | "abandoned"`), `result` (`"white" | "black" | "draw"`), `terminationReason`, `whiteTimeMs`, `blackTimeMs`, `lastMoveAt`.
  - `moves`: `gameId`, `ply`, `uci`, `san`, `fenAfter`, `playedBy`, `createdAt`.
- **Authoritative Validation**: `makeMove` mutation validates legality using `chess.js` on the Convex backend, updates clocks, records the move, and detects checkmate/stalemate/draw.

#### C. Stockfish AI Engine (5 Difficulty Levels)
- Runs in a dedicated **Web Worker** (WASM) for responsive browser gameplay, with optional server-side Stockfish/UCI helper for tutor verification.
- **Difficulty Calibration**:
  1. **Level 1 — Beginner (~800 ELO)**: `Skill Level = 1`, `UCI_LimitStrength = true`, `UCI_Elo = 800`, `depth = 2`, short think time.
  2. **Level 2 — Casual (~1200 ELO)**: `Skill Level = 5`, `UCI_LimitStrength = true`, `UCI_Elo = 1200`, `depth = 5`.
  3. **Level 3 — Intermediate (~1600 ELO)**: `Skill Level = 10`, `UCI_LimitStrength = true`, `UCI_Elo = 1600`, `depth = 8`.
  4. **Level 4 — Advanced (~2000 ELO)**: `Skill Level = 16`, `UCI_LimitStrength = true`, `UCI_Elo = 2000`, `depth = 12`.
  5. **Level 5 — Grandmaster (2600+ ELO)**: `Skill Level = 20`, `UCI_LimitStrength = false`, `depth = 18+`.

#### D. Vercel `eve` Agents
1. **AI Opponent Agent (`agents/chess-opponent/`)**:
   - Active during AI matches (Levels 1–5).
   - Adapts persona to the selected difficulty level (encouraging beginner coach vs. sharp grandmaster rival).
   - Reacts to gameplay events (opening choice, captures, blunders/eval swings, check, checkmate) and responds to player chat messages mid-game.
2. **Pro AI Tutor Agent (`agents/chess-tutor/`)** *(Pro-gated)*:
   - Active on-screen for users with `has({ feature: 'ai_tutor' })`.
   - Equipped with structured teaching tools:
     - `analyze_position`: Evaluates current FEN with Stockfish MultiPV (top 3 lines, centipawn/mate score).
     - `explain_best_move`: Identifies the best move and explains the strategic/tactical reasoning in plain language.
     - `highlight_squares_3d`: Emits structured 3D board annotations (`arrow: { from, to }`, `highlights: [{ square, color, label }]`) rendered directly on the Three.js board.
     - `evaluate_user_move`: Compares a user's played or candidate move against the engine best move (Brilliant / Best / Good / Inaccuracy / Mistake / Blunder).
     - `get_opening_info`: Identifies opening name, ECO code, and key middlegame plans.
     - `show_variation_line`: Walks through a 3–5 ply continuation to demonstrate *why* a move works or fails.

#### E. Clerk Billing & Entitlement Gating
- **Configuration**:
  - Enable user billing via `clerk enable billing --for user` (ensure `Membership optional` in Organizations settings if orgs are enabled).
  - Manage plans/features via `clerk config pull --keys billing` and `clerk config patch --file billing.json` (or Clerk Dashboard → Billing → Plans → **User Plans** tab).
  - **Plans**:
    - `free_user` (default): Standard 3D chess, PvP matchmaking, Stockfish AI + `eve` opponent chat.
    - `pro`: **\$9.99/month** (`amount: 999`, `currency: "usd"`, `payer_type: "user"`, `is_recurring: true`) + **Annual payment option** (`planPeriod: "annual"`).
  - **Feature**: `ai_tutor` attached to the `pro` plan.
- **Enforcement**:
  - **Server Components / API Routes**: `const { userId, has } = await auth()` → check `has({ feature: 'ai_tutor' })` before calling the Tutor `eve` agent or returning tutor analysis. Wrap dynamic `auth()` reads in `<Suspense>` to satisfy `cacheComponents: true`.
  - **Client UI**: `useAuth().has?.({ feature: 'ai_tutor' })` to render the interactive Pro Tutor panel or show an upgrade prompt linking to `/pricing`.
  - **Webhooks**: `/api/webhooks/clerk` using `verifyWebhook` to handle subscription lifecycle events if syncing entitlement metadata to Convex.

---

## 4. Phased Implementation Plan

### Phase 1: Foundation, 3D Board & Core Chess Engine
- [ ] Install `three`, `@types/three`, `chess.js`, and `stockfish` (verify React 19 & Next.js 16 compatibility).
- [ ] Build the Three.js 3D chessboard component (`components/chess/ChessBoard3D.tsx`) with camera controls, lighting, piece meshes, raycasting, legal-move highlights, and move animations.
- [ ] Build the shared chess state controller using `chess.js` (FEN/PGN tracking, move validation, captured pieces, check/checkmate/draw detection).
- [ ] Create a playable local sandbox route (`/play/local` or `/play`) to verify 3D interaction and animations end-to-end.

### Phase 2: Clerk Auth & Convex PvP Matchmaking
- [ ] Configure Convex schema (`users`, `matchmakingQueue`, `games`, `moves`) in `convex/schema.ts` following `convex-expert` guidelines.
- [ ] Implement user sync (`ensureUser` mutation/query) using `ctx.auth.getUserIdentity()`.
- [ ] Implement matchmaking queue (`joinQueue`, `leaveQueue`, automatic pairing mutation/scheduler) and authoritative `makeMove`, `resign`, and `offerDraw` mutations.
- [ ] Build `/dashboard` and `/play/pvp/[gameId]` with real-time Convex subscriptions (`useQuery` / `useMutation`), chess clocks, and player cards.

### Phase 3: Stockfish AI (Levels 1–5) & Vercel `eve` Opponent Agent
- [ ] Implement the Stockfish Web Worker service (`lib/chess/stockfish-worker.ts`) with the 5 calibrated difficulty presets (Beginner → Grandmaster).
- [ ] Install `eve`, read `node_modules/eve/docs/README.md`, and scaffold the AI Opponent agent (`agents/chess-opponent/`).
- [ ] Create the Next.js API route for `eve` opponent streaming/turns, passing game context (FEN, SAN, eval delta, difficulty persona).
- [ ] Build `/play/ai` with difficulty selector (1–5), side selector (White/Black/Random), and live `eve` opponent chat sidebar.

### Phase 4: Clerk Billing (\$9.99/mo + Annual) & Feature Gating
- [ ] Link Clerk project (`clerk link`) and enable User Billing (`clerk enable billing --for user`).
- [ ] Configure the `pro` User Plan (\$9.99/month + annual billing option) and `ai_tutor` feature via `clerk config patch` / Clerk Dashboard.
- [ ] Create `/pricing` page using `<PricingTable />` (and/or `<CheckoutButton planPeriod="month" | "annual" />`) and `/account/[[...account]]` with `<UserProfile />`.
- [ ] Implement server-side `has({ feature: 'ai_tutor' })` guards (with `<Suspense>` / `loading.tsx` for `cacheComponents: true`) and client-side `useAuth().has` checks.
- [ ] Set up Clerk billing webhook handler (`/api/webhooks/clerk`) with `verifyWebhook` and test locally with `clerk webhooks listen`.

### Phase 5: Pro AI Tutor (`eve` + Teaching Tools + 3D Visual Overlays)
- [ ] Scaffold the `eve` Chess Tutor agent (`agents/chess-tutor/`) with teaching tools (`analyze_position`, `explain_best_move`, `highlight_squares_3d`, `evaluate_user_move`, `get_opening_info`, `show_variation_line`).
- [ ] Add 3D visual annotation rendering to `ChessBoard3D.tsx` (best-move 3D arrows, threat/tactical square highlights, variation preview).
- [ ] Build the Pro AI Tutor interactive chat drawer/sidebar gated by `ai_tutor`, allowing Pro users to ask questions, request hints ("Show best move & why"), and review move quality in real time.

### Phase 6: Verification, Hardening & Polish
- [ ] Run Convex authorization audit (`convex-authz`) and code review (`convex-reviewer`) to ensure zero IDOR or client-trusted identity bugs.
- [ ] Run `tsc --noEmit`, `pnpm lint`, and `pnpm build` (verifying `cacheComponents: true` passes cleanly).
- [ ] Verify all flows end-to-end: Clerk sign-in, PvP matchmaking between two sessions, Stockfish AI Levels 1–5 + `eve` opponent chat, Clerk Billing checkout (dev gateway), and Pro AI Tutor 3D visual explanations.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
