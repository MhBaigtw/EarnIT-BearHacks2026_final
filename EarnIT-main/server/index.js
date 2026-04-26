import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import Anthropic from '@anthropic-ai/sdk'
import axios from 'axios'

dotenv.config({ path: join(dirname(fileURLToPath(import.meta.url)), '../.env') })

const app = express()
app.use(cors({ origin: ['http://localhost:5173','http://localhost:4173','http://127.0.0.1:5173'] }))
app.use(express.json({ limit: '15mb' }))

const anthropic = process.env.ANTHROPIC_API_KEY
  ? new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  : null

// ─── 3-exchange mock conversation per product ─────────────────────────────────
const MOCK = {
  hoodie: {
    r1: "Accha accha! But bhai, I need specifics only — what is your height and weight, and how many times this ACTUAL week did you leave the house? Not last week. This week. And also, do you already own a hoodie or not?",
    r2: "Arey yaar! You see, mathematically speaking bhai — if you weigh 80kg and only go outside twice a week, that is approximately $44.50 per outing for this hoodie. Is that value na?! I am just doing the calculations only!",
    pass: "Theek hai, THEEK HAI yaar! You made your case and frankly I am impressed — not many people argue back at a hoodie na? Fine bhai, you can have me. But if I end up on the sofa — I will haunt you! VERDICT:PASS",
    fail: "Arey bhai what to do yaar — the numbers simply do not add up na! You go outside twice a week, you already own THREE hoodies, this is madness only! Save the $89, wear what you have. Try the Streetwear Tee — it is cheaper and has lower standards! VERDICT:FAIL"
  },
  suit: {
    r1: "I say — before I accept or reject you, one must conduct proper due diligence. Your height, your build, your chest measurement if you know it, AND — critically — what precisely is the occasion? I've been to parliamentary hearings. I refuse to attend a cousin's barbecue.",
    r2: "Frightfully interesting. But I've done the maths — at $599 divided by the number of times you'll actually wear me, we're looking at a rather alarming cost-per-wear. I say, have you considered that a quality rental at $80 might serve you equally well? Counter my argument. I dare you.",
    pass: "Jolly good — I'll admit, you've rather surprised me. Your measurements check out, the occasion is legitimate, and you've justified the expenditure with frightful efficiency. I accept you. Do NOT put me in a suitcase without a garment bag. VERDICT:PASS",
    fail: "Good heavens, no. I simply cannot. The cost-per-wear analysis alone is catastrophic — $599 divided by once a year is five hundred and ninety nine dollars per occasion. That is insanity. Rent one. I shan't be part of this financial crime. Streetwear Tee — far more honest. VERDICT:FAIL"
  },
  tee: {
    r1: "Okay okay hold on fr fr — before I decide, I need the full picture. What size are you, what's your actual build, and give me THREE artists or designers you genuinely rate. Not who's on the charts. Who you actually know. And deadass — how many tees do you already own? Count them.",
    r2: "Bruh okay I'm gonna be real with you no cap — you listed [their artists] and that's... actually not bad? But here's the thing fam, you said you have like twelve tees already. Deadass that means each one gets worn maybe once a month. Is $65 for twelve wears a year the move? Defend yourself.",
    pass: "WAIT. Nah nah nah — lowkey you actually surprised me fr fr. The knowledge is real, the fit math works, and you made a solid argument. Okay fam. You passed. Don't embarrass me out there no cap — I have a reputation. VERDICT:PASS",
    fail: "Deadass bro I can't do it. You have too many tees, your cost-per-wear math is cooked, AND you named someone I refuse to acknowledge. Save the $65. The Oversized Hoodie is lowkey more your vibe rn — build the taste first, come back later fr fr. VERDICT:FAIL"
  },
  shorts: {
    r1: "Omo! My guy abeg — I need NUMBERS. Your height, your weight, your waist size, and your last run: distance, time, pace if you know it. Sharp sharp! And tell me — how many times per week you actually run? No rounding up my guy!",
    r2: "Na wa o! Okay my guy, I'm doing the calculations now — if you're [height/weight], you need a size [calculated], and at [X] runs per week that's about [X*4] runs per month. At $55 divided by that, each run costs [calculated]. Is that reasonable? Defend the investment my guy! Sharp sharp!",
    pass: "EEHHH! Omo my guy, you actually came prepared na wa o! The numbers check out, the commitment is real, and you argued your case well! You deserve me abeg — go pepper dem out there! VERDICT:PASS",
    fail: "Omo my guy abeg — once a week?! That's $55 divided by FOUR runs a month — almost $14 per run! You can buy regular cotton shorts for $15 total and run in those! Save your $55, e go better! Try the Oversized Hoodie — zero cardio required! VERDICT:FAIL"
  },
  dress: {
    r1: "Dios mio okay — before ANYTHING mija, I need to know: your size, your height, your body type, AND the exact occasion with a DATE. Not 'sometime soon'. A DATE. Because $399 without a date is just a fantasy corazón, and I am silk, not a fantasy!",
    r2: "Pero como mija — let me do the math here. At $399 for one occasion, that is $399 per wear unless you wear me again. Do you PLAN to wear me again? Be honest corazón! Because if not, rent me for $80 and save $319. Argue with me! I dare you mija!",
    pass: "Ay DIOS MIO — you actually made a compelling case corazón! The occasion is real, the date is real, the plan to wear me again is real — imaginate, someone who actually thinks this through! VERDICT:PASS",
    fail: "Ay no mija, I cannot. No date, no plan, no occasion — just vibes?! Save the $399 por favor corazón! Rent something for $80! Or get the Streetwear Tee — it doesn't ask questions and it's $334 cheaper imaginate! VERDICT:FAIL"
  },
  sneaker: {
    r1: "Yeah nah mate — I need the full picture fair dinkum. Your shoe size obviously, your foot width if you know it, your actual grail sneaker AND why you don't have it yet. Because the reason you don't have your grail tells me everything about whether you're ready for me. Take your time mate.",
    r2: "Crikey, okay — so you said [their answer]. Let me challenge that fair dinkum. At $450 for me versus [their grail], are you actually buying me because I'm the right shoe, or because I'm *available* and your grail isn't? Because mate, buying the consolation prize at $450 is genuinely cooked thinking. Defend yourself!",
    pass: "YEAH NAH — actually ripper mate, fair dinkum you know your stuff! The size works, the knowledge is real, and you made a deadset solid argument. Welcome aboard. Don't scuff me on day one or I'll never forgive you. VERDICT:PASS",
    fail: "Yeah nah mate — I like you but I can't do it fair dinkum. You're buying me as a consolation prize, your grail knowledge is a bit cooked, and $450 for 'I just liked the look' is not the vibe. Foot Locker has quality for $120. Save the $330. Running Shorts don't judge mate. VERDICT:FAIL"
  }
}

app.post('/api/interview', async (req, res) => {
  const { system, messages, productSvg, exchangeNum = 0 } = req.body

  if (!anthropic) {
    await new Promise(r => setTimeout(r, 700 + Math.random() * 400))
    const m = MOCK[productSvg] || MOCK.hoodie
    const last = (messages[messages.length - 1]?.content || '').toLowerCase()

    if (exchangeNum === 0) return res.json({ content: [{ type:'text', text: m.r1 }] })
    if (exchangeNum === 1) return res.json({ content: [{ type:'text', text: m.r2 }] })

    // Exchange 2+ — give verdict based on answer quality
    const weak = last.length < 8 ||
      ['no','never','idk','nah','not really','barely','rarely','once','cant','don\'t','nope','nothing'].some(w => last.includes(w))
    return res.json({ content: [{ type:'text', text: weak ? m.fail : m.pass }] })
  }

  try {
    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 180,
      system: system + `

CONVERSATION STAGE: Exchange #${exchangeNum}
${exchangeNum === 0 ? `STAGE 0 — MEASUREMENT & LIFESTYLE PROBE:
Ask for their HEIGHT, WEIGHT, SIZE (or SHOE SIZE). Also probe their lifestyle/habits. Be funny and in-character. Challenge any vague answers. No verdict yet.` : ''}
${exchangeNum === 1 ? `STAGE 1 — ANALYSIS & ARGUMENT:
You now have some info. DO THE MATH. Calculate cost-per-wear, check if their measurements make sense for your product, challenge their previous answer specifically. Make a funny calculation or observation. Suggest a cheaper alternative if the numbers don't work. Argue with them. No verdict yet — one more exchange.` : ''}
${exchangeNum >= 2 ? `STAGE 2 — FINAL VERDICT:
You've heard enough. Analyze everything: measurements, lifestyle, cost-per-wear, their arguments. Be decisive. Give a funny one-liner then VERDICT:PASS or VERDICT:FAIL on its own line. On FAIL, name a specific cheaper alternative.` : ''}

RULES — ALWAYS:
- Write EVERY word in your character's accent/dialect. Every word.
- Be genuinely funny. Argue. Challenge. Don't just accept what they say.
- Do actual calculations when possible (cost per wear, size recommendations from measurements).
- Max 3 sentences. Sharp and punchy.
- VERDICT only at stage 2+.`,
      messages
    })
    res.json(response)
  } catch (e) {
    console.error('Claude error:', e.message)
    const m = MOCK[productSvg] || MOCK.hoodie
    const fallback = exchangeNum === 0 ? m.r1 : exchangeNum === 1 ? m.r2 : m.pass
    res.json({ content: [{ type:'text', text: fallback }], fallback: true })
  }
})

app.post('/api/voice', async (req, res) => {
  const { text, voice_id, stability=0.45, similarity_boost=0.78, style=0.35 } = req.body
  if (!process.env.ELEVENLABS_API_KEY) return res.status(204).send()
  const clean = text.replace(/VERDICT:(PASS|FAIL)/g,'').trim().slice(0,400)
  if (!clean) return res.status(204).send()
  try {
    const r = await axios.post(
      `https://api.elevenlabs.io/v1/text-to-speech/${voice_id}`,
      { text:clean, model_id:'eleven_multilingual_v2', voice_settings:{stability,similarity_boost,style,use_speaker_boost:true} },
      { headers:{'xi-api-key':process.env.ELEVENLABS_API_KEY,'Content-Type':'application/json','Accept':'audio/mpeg'}, responseType:'arraybuffer', timeout:20000 }
    )
    res.set('Content-Type','audio/mpeg'); res.send(Buffer.from(r.data))
  } catch (e) {
    console.error('ElevenLabs error:', e.response?.status, e.message)
    res.status(500).json({ error:'Voice failed' })
  }
})

app.post('/api/vision', async (req, res) => {
  const { imageBase64 } = req.body
  if (!process.env.GOOGLE_CLOUD_VISION_KEY) {
    const sets=[['Casual wear','Jeans','Sneakers'],['Hoodie','Track pants'],['Blazer','Chinos'],['Dress','Heels'],['Running shorts','Trainers']]
    return res.json({ labels:sets[Math.floor(Math.random()*sets.length)], mock:true })
  }
  try {
    const r = await axios.post(
      `https://vision.googleapis.com/v1/images:annotate?key=${process.env.GOOGLE_CLOUD_VISION_KEY}`,
      { requests:[{ image:{content:imageBase64}, features:[{type:'LABEL_DETECTION',maxResults:8}] }] },
      { timeout:12000 }
    )
    res.json({ labels:(r.data.responses[0].labelAnnotations||[]).map(l=>l.description).slice(0,6) })
  } catch { res.status(500).json({ error:'Vision failed', labels:[] }) }
})

app.get('/api/health', (_,res) => res.json({
  status:'ok', anthropic:!!process.env.ANTHROPIC_API_KEY,
  elevenlabs:!!process.env.ELEVENLABS_API_KEY, vision:!!process.env.GOOGLE_CLOUD_VISION_KEY
}))

app.listen(process.env.PORT||3001, () => {
  console.log(`\n ██  EarnIT Server :${process.env.PORT||3001}  ██`)
  console.log(` Claude    : ${process.env.ANTHROPIC_API_KEY    ?'✅ Live':'⚠️  Mock'}`)
  console.log(` ElevenLabs: ${process.env.ELEVENLABS_API_KEY   ?'✅ Live':'⚠️  Browser TTS'}`)
  console.log(` Vision    : ${process.env.GOOGLE_CLOUD_VISION_KEY?'✅ Live':'⚠️  Mock'}\n`)
})
