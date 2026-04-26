# EarnIT — Don't Shop. Qualify.

**BearHacks 2026 · Theme: "Break the Norm"**

> Clothes don't sell themselves to you. They interview you.

---

## What Is EarnIT?

EarnIT is a fashion e-commerce app where **you don't buy clothes — you earn them**. Every clothing item is a living AI character with a distinct personality. It interviews you, challenges your answers, argues back, and decides whether you deserve it.

- **Running Shorts** — Aggressive gym coach. Demands your last run stats.
- **Tailored Suit** — Classy, judgmental. Asks for your last professional win.
- **Streetwear Tee** — Authenticity police. Calls out TikTok bandwagon jumpers.
- **Oversized Hoodie** — Chill but brutally honest. Tests your actual lifestyle.
- **Silk Dress** — Elegant gatekeeper. Measures your sense of occasion.
- **Luxury Sneakers** — Maximum ego. Quizzes your sneaker culture knowledge.

### Prize Tracks Targeted
- 🏆 **Best UI/UX Design** — Cinematic dark fashion UI with animated interviews
- 😂 **Most Fun Project** — Clothes that argue back and reject you
- 🎙️ **Best Use of ElevenLabs** — Unique AI voice per product personality
- 👁️ **Best Use of Google Cloud Vision** — "Judge My Outfit" outfit analysis
- 🤖 **MLH: Best Use of Gemma 4** *(stretch)* — Swap Claude for Gemma in server/index.js

---

## Quick Start

### 1. Clone / extract the project
```bash
cd EarnIT-main
```

### 2. Set up environment variables
```bash
cp .env.example .env
# Fill in your API keys (all optional — app runs in demo mode without them)
```

### 3. Install & run the backend
```bash
cd server
npm install
node index.js
```

### 4. In a new terminal — run the frontend
```bash
cd ..        # back to EarnIT-main root
npm install
npm run dev
```

### 5. Open http://localhost:5173

---

## Environment Variables

| Variable | Required | Purpose |
|---|---|---|
| `ANTHROPIC_API_KEY` | Optional | Real Claude AI interviews. Without it → smart mock responses |
| `ELEVENLABS_API_KEY` | Optional | Real AI voice per product. Without it → browser TTS |
| `GOOGLE_CLOUD_VISION_KEY` | Optional | Real outfit analysis. Without it → mock fashion labels |

**The app runs fully in demo mode with zero API keys.** The judges can see the complete experience without any paid services.

---

## Tech Stack

| Layer | Tech |
|---|---|
| Frontend | React 19 + Vite + CSS Animations |
| Backend | Node.js + Express |
| AI Brain | Anthropic Claude (`claude-sonnet-4-20250514`) |
| AI Voice | ElevenLabs Turbo v2.5 (+ Web Speech API fallback) |
| Speech-to-Text | Web Speech API (built into Chrome) |
| Outfit Analysis | Google Cloud Vision API |
| Styling | Custom CSS (dark editorial fashion aesthetic) |
| Animation | Pure CSS keyframes (product-specific speaking animations) |

---

## Features

### Core
- ✅ **6 AI-interviewed products** — each with unique personality, voice, and animation
- ✅ **Product comes alive** — unique CSS animation per product while speaking
- ✅ **ElevenLabs voice output** — different voice settings per personality
- ✅ **Web Speech API input** — speak your answers via microphone
- ✅ **Verdict system** — APPROVED (added to cart) or DENIED (locked out)
- ✅ **Demo/fallback mode** — works without any API keys

### UI/UX
- ✅ **Custom cursor** — smooth laggy ring cursor
- ✅ **3D card hover** — mouse-tracked product tilt
- ✅ **Waveform visualizer** — animated bars while AI speaks
- ✅ **Status badges** — LOCKED / INTERVIEWING / APPROVED / DENIED
- ✅ **Cinematic interview modal** — fullscreen 2-column layout
- ✅ **Personality labels** — each card shows product's character type
- ✅ **API status indicator** — topbar shows LIVE AI vs DEMO MODE

### Bonus
- ✅ **📷 Judge My Outfit** — Upload your photo, Google Vision scans your clothes, product reacts to what you're wearing in character
- ✅ **Voice toggle** — 🔊 / 🔇 switch during interview
- ✅ **Earned cart** — only approved items appear in cart

---

## Demo Script (3 Minutes)

**:00 — Hook**
> "Clothes judge you back. Welcome to EarnIT."
> *(Show homepage — the editorial layout, DON'T SHOP. QUALIFY.)*

**:20 — First interview**
> Click Running Shorts. The modal opens.
> *(Notice the product image bouncing aggressively)*
> The shorts demand your last run stats. Answer anything — then the AI pushes back.
> *(Point out the waveform, the speaking animation, the ElevenLabs voice)*

**1:00 — Get rejected (optional drama)**
> Give a weak answer ("I walk sometimes") → get DENIED.
> Show the red DENIED state on the card — it's locked forever.

**1:20 — Get approved**
> Try the Hoodie. Give a real answer → APPROVED.
> Show the golden flash, APPROVED overlay, cart update.

**1:45 — Outfit scan**
> "But wait — it also judges your current outfit."
> Upload a photo → Vision API scans it → product reacts in character.

**2:05 — Voice + mic demo**
> Click mic button → speak your answer aloud.
> Show voice toggle → turn off → browser TTS kicks in.

**2:25 — Tech stack callout**
> "Claude for the brain, ElevenLabs for the voice, Google Vision for the eyes."
> Show topbar LIVE AI indicator.

**2:45 — Closing line**
> "This is the first store where the products have opinions about you."
> "Don't shop. Qualify."

---

## Judging Callouts

**Execution (40%)** — Fully functional: real AI, real voice, real vision, demo fallback, zero crashes.

**Creativity (20%)** — Inverted e-commerce. The product rejects YOU. Nobody has done this.

**Impact (20%)** — Solves impulse buying. Products that interview you = products that fit.

**Presentation (20%)** — 3-minute arc: hook → demo → tech → punchline.

---

## Architecture

```
Browser
  └─ React (Vite)
       ├─ CenterCol — scroll-based product cards
       ├─ Interview — fullscreen AI interview modal
       │    ├─ ElevenLabs voice (via /api/voice)
       │    ├─ Web Speech API mic input
       │    ├─ Claude AI brain (via /api/interview)
       │    └─ Google Vision outfit scan (via /api/vision)
       ├─ Cart — earned items only
       └─ Topbar — live/demo status

Express Server (port 3001)
  ├─ POST /api/interview → Anthropic Claude API
  ├─ POST /api/voice     → ElevenLabs TTS
  ├─ POST /api/vision    → Google Cloud Vision
  └─ GET  /api/health    → API status check
```

---

*Built at BearHacks 2026, Sheridan HMC Campus.*
*"Break the Norm" — and let the clothes break you.*
