<div align="center">

# ♟️ CheckSphere

### Master Chess in Three Dimensions • Real-Time PvP • Conversational AI Coaching ✨

<img src="public/logo.svg" alt="CheckSphere Logo" width="130" height="130" style="margin: 20px 0;" />

**A 3D Multiplayer Chess Platform with Real-Time Convex Matchmaking, 5-Tier AI Rivals, and an Interactive 3D AI Tutor**

**Every square in perspective. Every move validated. Built for play, competition, and mastery.**

[![Next.js](https://img.shields.io/badge/Next.js-16.5.2-000000?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3.1-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5_Strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4.3.3-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Three.js](https://img.shields.io/badge/Three.js-0.187.0-000000?style=for-the-badge&logo=three.js&logoColor=white)](https://threejs.org/)
[![Convex](https://img.shields.io/badge/Convex-1.51.2-EE342F?style=for-the-badge&logo=convex&logoColor=white)](https://www.convex.dev/)
[![Clerk](https://img.shields.io/badge/Clerk-Auth-6C47FF?style=for-the-badge&logo=clerk&logoColor=white)](https://clerk.com/)
[![OpenRouter](https://img.shields.io/badge/OpenRouter-Nemotron_Ultra-F59E0B?style=for-the-badge)](https://openrouter.ai/)

[📸 Screenshots](#-screenshots) • [🏗️ Architecture](#-system-architecture--data-flow) • [🎨 Features](#-features-that-power-the-arena) • [🌍 3D Environments](#-7-immersive-3d-environments) • [🚀 Quick Start](#-installation--quick-start) • [⭐ Star Repo](https://github.com/Vivek-736/check_sphere)

</div>

<br/>

<div align="center">

## 🎯 The 3D Chess Arena

```ascii
╔══════════════════════════════════════════════════════════════════════╗
║                                                                      ║
║   ♟️ Three.js 3D Board & Pieces  •   ⚔️ Online PvP & Friend Invites ║
║   🤖 5-Level AI + In-Game Chat   •   🎓 AI Tutor + 3D Move Arrows   ║
║   🌍 7 Real-Time 3D Environments •   🏆 Live ELO & DiceBear Avatars ║
║                                                                      ║
╚══════════════════════════════════════════════════════════════════════╝
```

</div>

<br/>

## 🌟 Why CheckSphere?

> **"See the board in depth. Understand every move in real time."**
>
> Traditional chess apps flatten strategy into static 2D grids and silent engine evaluations. **CheckSphere** brings chess into a responsive **Three.js 3D arena** with real-time **Convex** multiplayer, **Clerk** authentication, **DiceBear** player identity, and conversational **AI rivals & tutors** powered by OpenRouter (`nvidia/nemotron-3-ultra-550b-a55b:free`).

### 💎 What Sets CheckSphere Apart

<table>
<tr>
<td width="33%" align="center">

### 🧊 Spatial 3D Board
Procedural Staunton-inspired 3D pieces, `PCFSoftShadowMap` lighting, `OrbitControls`, raycasted selection, parabolic move animations, and **7 switchable 3D environments**.

</td>
<td width="33%" align="center">

### ⚡ Authoritative PvP
Real-time random matchmaking and 6-character friend invites backed by **Convex** mutations, `chess.js` server-side move validation, live clocks, chat, and disconnect detection.

</td>
<td width="33%" align="center">

### 🧠 Conversational AI
Play against **5 calibrated AI personas** with unique DiceBear avatars or train with an **AI Chess Tutor** that grades every move and draws **3D hint arrows** directly on the board.

</td>
</tr>
</table>

<br/>

---

<div align="center">

## 📸 Screenshots

A glimpse inside the 3D Arena and real-time PvP matchmaking queue

</div>

<br/>

<table>
<tr>
<td width="50%" align="center">
<img src="public/demo/Screenshot%202026-12-18%20181920.png" alt="CheckSphere Play vs AI in Alpine Snow 3D Environment" width="100%" />

**Play vs AI (`/dashboard/ai`)** — *Alpine Snow* 3D environment with **Vex (Level 3)**, live AI Chat, and collapsed sidebar

</td>
<td width="50%" align="center">
<img src="public/demo/Screenshot%202026-12-18%20181938.png" alt="CheckSphere Online PvP Matchmaking Queue" width="100%" />

**Online PvP Matchmaking (`/dashboard/pvp`)** — Live `5+0` queue with DiceBear player card & encircling `VS` loader

</td>
</tr>
</table>

<br/>

---

<div align="center">

## 🏗️ System Architecture & Data Flow

A reactive full-stack architecture uniting Three.js 3D rendering, Clerk authentication, Convex real-time state, and OpenRouter AI coaching.

</div>

<br/>

```mermaid
flowchart TD
    subgraph Client["🖥️ Next.js 16 App Router (Client)"]
        LAND["Landing Page & Auth Shell"]
        THREE["Three.js 3D Viewport\n(OrbitControls + Raycaster + 7 Sceneries)"]
        CHESS["chess.js Client Controller\n(FEN/PGN + Promotions + Legal Moves)"]
        HUD["Dashboard Sidebar & Game HUD\n(Moves, Chat, Clocks, DiceBear Avatars)"]
        THREE <--> CHESS
        CHESS <--> HUD
    end

    subgraph Auth["🔐 Identity"]
        CLERK["Clerk Auth\n(auth.protect, UserButton, JWT)"]
    end

    subgraph Backend["⚡ Convex Realtime Backend"]
        USERS[("users\n(rating, W/D/L, avatarUrl)")]
        QUEUE[("matchmakingQueue\n(3+0, 5+0, 10+0, 15+10)")]
        GAMES[("games & moves\n(Server-Validated FEN/PGN)")]
        CHAT[("pvpMessages\n(Realtime Match Chat)")]
    end

    subgraph AI["🤖 Next.js API Routes (OpenRouter)"]
        AI_OPP["/api/ai-opponent\n(Levels 1–5 + Banter)"]
        AI_TUTOR["/api/tutor\n(Move Grading + 3D Arrows + Q&A)"]
    end

    CLERK -->|"JWT Token"| Backend
    HUD <-->|"useQuery / useMutation"| Backend
    HUD -->|"POST FEN + SAN"| AI_OPP
    HUD -->|"POST FEN + Question"| AI_TUTOR
    AI_TUTOR -->|"3D Arrow Overlay"| THREE
```

<br/>

---

<div align="center">

## 🔄 Match Lifecycle State Machine

Deterministic state transitions across Online PvP matchmaking, Friend Invites, and AI matches.

</div>

<br/>

```mermaid
stateDiagram-v2
    [*] --> Lobby: Player enters /dashboard/pvp or /dashboard/ai
    Lobby --> WaitingQueue: Join random matchmaking queue
    Lobby --> WaitingFriend: Create 6-char friend invite room
    WaitingQueue --> Active: Opponent matched (White/Black assigned)
    WaitingFriend --> Active: Friend joins via code or invite link
    Lobby --> Active: Start AI match (Levels 1–5)

    Active --> Active: Legal move validated & broadcast
    Active --> Completed: Checkmate / Stalemate / Draw
    Active --> Completed: Forfeit or Opponent Exit / Disconnect
    Completed --> StatsUpdated: Rating, W/D/L & Leaderboard updated
    StatsUpdated --> [*]

    WaitingQueue --> Cancelled: Player exits queue
    WaitingFriend --> Abandoned: Host exits before friend joins
    Cancelled --> [*]
    Abandoned --> [*]
```

<br/>

---

<div align="center">

## 🎨 Features That Power The Arena

Every route in the collapsible dashboard sidebar maps to a dedicated, full-height workspace

</div>

<br/>

<table>
<tr>
<td width="50%">

#### 🧊 3D Chess Sandbox (`/dashboard/sandbox`)
```
✓ Procedural 3D Staunton chess pieces & shadows
✓ Orbit, pan, zoom & smooth camera presets (White/Black/Iso/Top)
✓ Raycasted piece selection & valid/capture square highlights
✓ Pawn promotion picker, Undo, Reset & Fullscreen mode
✓ Thin custom scrollbar for SAN move history
```

Practice openings and explore all 7 Three.js environments locally without clocks or rating risk.

</td>
<td width="50%">

#### ⚔️ Online PvP & Friend Invites (`/dashboard/pvp`)
```
✓ Play Online random queue (3+0, 5+0, 10+0, 15+10)
✓ Invite Friend via 6-char code or direct ?invite= link
✓ "VS" matchmaking screen with encircling loader & DiceBear cards
✓ Authoritative Convex move validation, clocks & real-time chat
✓ Forfeit, Exit & 18s disconnect auto-win (+2000 ELO + confetti)
```

Compete against real authenticated players with zero-refresh Convex synchronization.

</td>
</tr>
<tr>
<td width="50%">

#### 🤖 Play vs AI (`/dashboard/ai`)
```
✓ Paginated Level 1–5 selector (Pip ~800 → Ares 2600+ ELO)
✓ Unique fixed DiceBear avatar per AI difficulty level
✓ Choose White, Black, or Random side before starting
✓ 2-tab right panel: Moves list & live AI Opponent Chat
✓ Level- & move-efficiency ELO updates saved to Convex
```

Battle conversational AI personas powered by `nvidia/nemotron-3-ultra-550b-a55b:free`.

</td>
<td width="50%">

#### 🎓 AI Chess Tutor (`/dashboard/tutor`)
```
✓ Play White while CheckSphere AI replies as Black
✓ Grades every move (Brilliant → Blunder) in real time
✓ Draws 3D directional hint arrows directly on the board
✓ Interactive Q&A chat with quick-prompt chips
✓ Captured Pieces dialog & checkmate confetti banner
```

Learn *why* moves work with visual 3D annotations and interactive coaching.

</td>
</tr>
</table>

<br/>

### 📊 Overview, Standings & Player Profile

| Route | Capability | Data Source |
|---|---|---|
| **`/dashboard`** | Arena HUD with live ELO, W/D/L record, mode cards, recent matches & top players | Convex `getDashboardSummary` |
| **`/dashboard/leaderboard`** | Live Top 25 global ELO standings with win/draw/loss records | Convex `getLeaderboard` |
| **`/dashboard/profile`** | Custom DiceBear avatar studio (6 styles + Randomize + Save), Theme Toggle & categorized stats (Combined, Online PvP, vs AI) | Convex `getProfileStats` & `updateUserAvatar` |

<br/>

---

<div align="center">

## 🌍 7 Immersive 3D Environments

Switch skyboxes, lighting, board materials, and surrounding 3D scenery in real time without losing game state

</div>

<br/>

<div align="center">

| Environment | Atmosphere & 3D Scenery |
|---|---|
| **Classic Room** | Warm mahogany study table, brass rim, and soft warm studio lighting |
| **Space** | Deep cosmic backdrop, 1,200-star rotating starfield, ringed planet, and glowing orbital ring |
| **Park** | Sunlit sky, grass clearing, stone pedestal, and stylized low-poly 3D trees |
| **Cyber Neon** | Synthwave night grid, glowing cyan pillars, and magenta/cyan rim lighting |
| **Ocean Sunset** | Golden horizon sun sphere, animated ocean surface, and wooden pier deck |
| **Alpine Snow** | Crisp winter clearing, frosted slate base, and snow-capped pine trees |
| **Desert Dunes** | Warm sandstone plateau with distant desert pyramids under golden dusk |

</div>

<br/>

---

<div align="center">

## 🛠️ Tech Stack That Powers Innovation

Architected for strict type safety, real-time reactivity, and smooth 60fps 3D rendering

</div>

<br/>

<table align="center">
<tr>
<td width="50%" valign="top">

### ⚡ Frontend & 3D Surface

```typescript
┌─────────────────────────────────┐
│  Framework & Core               │
├─────────────────────────────────┤
│  Next.js 16.5.2   │ App Router  │
│  React 19.3.1     │ Compiler    │
│  TypeScript 5     │ Strict Mode │
└─────────────────────────────────┘

┌─────────────────────────────────┐
│  3D, Rules & UI                 │
├─────────────────────────────────┤
│  Three.js 0.187   │ WebGL + PCF │
│  chess.js 1.4.0   │ FEN / PGN   │
│  Tailwind CSS 4   │ Theme Tokens│
│  shadcn/ui        │ Base UI     │
│  DiceBear 9.4.3   │ SVG Avatars │
└─────────────────────────────────┘
```

</td>
<td width="50%" valign="top">

### 💪 Backend, Auth & AI

```typescript
┌─────────────────────────────────┐
│  Realtime Database & Auth       │
├─────────────────────────────────┤
│  Convex 1.51.2    │ Realtime DB │
│  Clerk Auth       │ JWT + Guard │
└─────────────────────────────────┘

┌─────────────────────────────────┐
│  AI & Coaching Engine           │
├─────────────────────────────────┤
│  OpenRouter API   │ Nemotron 3  │
│                   │ Ultra Free  │
│  Server Validation│ chess.js    │
└─────────────────────────────────┘
```

</td>
</tr>
</table>

<br/>

---

## 🚀 Installation & Quick Start

### Prerequisites
- **Node.js 20+** and **pnpm** (`pnpm@10+`)
- A **Convex** deployment (`npx convex dev`)
- **Clerk** authentication keys
- An **OpenRouter** API key (`OPENROUTER_API_KEY`)

### Step-by-Step Setup

1. **Clone the repository**
```bash
git clone https://github.com/Vivek-736/check_sphere.git
cd check_sphere
```

2. **Install dependencies**
```bash
pnpm install
```

3. **Configure Environment Variables**
Create `.env.local` in the project root:
```env
# Clerk Authentication
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL=/dashboard
NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL=/dashboard

# Convex Backend
CONVEX_DEPLOYMENT=dev:...
NEXT_PUBLIC_CONVEX_URL=https://...convex.cloud
NEXT_PUBLIC_CONVEX_SITE_URL=https://...convex.site

# OpenRouter AI (Nemotron Ultra Free)
OPENROUTER_API_KEY=sk-or-v1-...
```

4. **Push Convex Schema & Functions**
```bash
npx convex dev --once
```

5. **Run TypeScript & Lint Checks**
```bash
pnpm exec tsc --noEmit
pnpm lint
```

6. **Start the Development Server**
```bash
pnpm dev
```

Navigate to `http://localhost:3000` to enter **CheckSphere**! ♟️

---

## 🌐 Deployment (Convex & Vercel)

### 1. Deploy Convex Production Backend
1. Push your schema and backend functions to your Convex production deployment:
   ```bash
   npx convex deploy
   ```
2. Set your production Clerk JWT issuer domain in Convex (required by `convex/auth.config.ts`):
   ```bash
   npx convex env set CLERK_JWT_ISSUER_DOMAIN https://your-clerk-domain.clerk.accounts.dev --prod
   ```
3. Copy your production **Convex URL** (`https://<your-deployment>.convex.cloud`) and **Deploy Key** from the Convex Dashboard.

### 2. Deploy Next.js Frontend to Vercel
1. Connect **`https://github.com/Vivek-736/check_sphere`** in the [Vercel Dashboard](https://vercel.com/new) (or run `npx vercel --prod` from the CLI).
2. Add the following **Environment Variables** in Vercel Project Settings:
   ```env
   # Clerk Authentication (Production Keys)
   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_...
   CLERK_SECRET_KEY=sk_live_...
   NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
   NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
   NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL=/dashboard
   NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL=/dashboard

   # Convex Production Deployment
   NEXT_PUBLIC_CONVEX_URL=https://<your-deployment>.convex.cloud
   NEXT_PUBLIC_CONVEX_SITE_URL=https://<your-deployment>.convex.site
   CONVEX_DEPLOY_KEY=prod:...

   # OpenRouter AI
   OPENROUTER_API_KEY=sk-or-v1-...
   ```
3. *(Optional)* Set the Vercel **Build Command** to automatically deploy Convex functions alongside each production build:
   ```bash
   npx convex deploy --cmd "pnpm build"
   ```
4. Verify locally before pushing:
   ```bash
   pnpm build
   ```

---

## 🧑‍💻 Meet The Developer

<div align="center">

### Built with 💖 by Vivek

<br/>

<table>
<tr>
<td align="center" valign="middle" width="160">

<img src="https://github.com/Vivek-736.png" width="130" height="130" alt="Ch V Ramcharan (Vivek-736)" />

</td>
<td align="left" valign="middle">

### **Ch V Ramcharan**

[![GitHub](https://img.shields.io/badge/GitHub-Vivek--736-100000?style=for-the-badge&logo=github&logoColor=white)](https://github.com/Vivek-736)

</td>
</tr>
</table>

<br/>

```ascii
"Master Chess in Three Dimensions."
```

</div>