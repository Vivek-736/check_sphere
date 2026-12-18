import { auth } from "@clerk/nextjs/server";
import { Chess } from "chess.js";
import { NextResponse } from "next/server";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const MODEL_ID = "nvidia/nemotron-3-ultra-550b-a55b:free";

const LEVEL_PERSONAS: Record<
  number,
  { name: string; elo: string; style: string }
> = {
  1: {
    name: "Pip (Beginner)",
    elo: "~800 ELO",
    style:
      "Friendly, encouraging beginner bot. Plays simple moves and sometimes misses deep tactics.",
  },
  2: {
    name: "Luna (Casual)",
    elo: "~1200 ELO",
    style:
      "Playful club casual player. Develops pieces sensibly, spots basic forks, and keeps banter light.",
  },
  3: {
    name: "Vex (Intermediate)",
    elo: "~1600 ELO",
    style:
      "Sharp tactical club player. Actively contests the center, punishes loose pieces, and speaks competitively.",
  },
  4: {
    name: "Kael (Advanced)",
    elo: "~2000 ELO",
    style:
      "Disciplined tournament master. Plays strong positional chess, calculates forcing lines, and speaks concisely.",
  },
  5: {
    name: "Ares (Grandmaster)",
    elo: "2600+ ELO",
    style:
      "Ruthless grandmaster engine persona. Always chooses the strongest, most punishing move available.",
  },
};

type ChatHistoryItem = {
  role: "user" | "assistant";
  content: string;
};

type AiOpponentRequest = {
  action: "make_move" | "chat";
  fen: string;
  pgn?: string;
  difficulty: number;
  aiColor?: "w" | "b";
  lastUserMoveSan?: string;
  userMessage?: string;
  chatHistory?: ChatHistoryItem[];
};

function extractJsonObject(raw: string): Record<string, unknown> | null {
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed) as Record<string, unknown>;
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(trimmed.slice(start, end + 1)) as Record<
          string,
          unknown
        >;
      } catch {
        return null;
      }
    }
    return null;
  }
}

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "OPENROUTER_API_KEY is not configured in .env.local" },
      { status: 500 }
    );
  }

  let body: AiOpponentRequest;
  try {
    body = (await req.json()) as AiOpponentRequest;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const chess = new Chess();
  try {
    chess.load(body.fen);
  } catch {
    return NextResponse.json({ error: "Invalid FEN" }, { status: 400 });
  }

  const level = Math.min(5, Math.max(1, Number(body.difficulty) || 3));
  const persona = LEVEL_PERSONAS[level];
  const legalMovesVerbose = chess.moves({ verbose: true });
  const legalSans = legalMovesVerbose.map((m) => m.san);

  if (body.action === "make_move") {
    if (chess.isGameOver() || legalSans.length === 0) {
      return NextResponse.json({
        aiMoveSan: null,
        commentary: "Game over! Well played.",
      });
    }

    const aiSideLabel = chess.turn() === "w" ? "White" : "Black";
    const systemPrompt = `You are ${persona.name} (${persona.elo}), an AI chess opponent on CheckSphere.
Persona: ${persona.style}
You are playing ${aiSideLabel}.
${body.lastUserMoveSan ? `The human player just played: "${body.lastUserMoveSan}".` : "You have the opening move."}
Current FEN: "${body.fen}"
PGN: "${body.pgn ?? ""}"
Legal SAN moves for ${aiSideLabel}: ${JSON.stringify(legalSans)}

Choose ONE move from the legal SAN moves list matching your ${persona.elo} strength.
Respond ONLY with a valid JSON object (no markdown fences):
- "aiMoveSan": exact SAN string from the legal SAN moves list
- "commentary": 1-2 short, in-character sentences reacting to the position or your move`;

    try {
      const response = await fetch(OPENROUTER_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "https://checksphere.local",
          "X-Title": "CheckSphere AI Opponent",
        },
        body: JSON.stringify({
          model: MODEL_ID,
          temperature: level === 1 ? 0.85 : level === 5 ? 0.2 : 0.45,
          max_tokens: 350,
          messages: [
            { role: "system", content: systemPrompt },
            {
              role: "user",
              content: `Pick ${aiSideLabel}'s move now and comment briefly.`,
            },
          ],
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        return NextResponse.json(
          { error: `OpenRouter error (${response.status}): ${errText}` },
          { status: 502 }
        );
      }

      const data = (await response.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const rawContent = data.choices?.[0]?.message?.content ?? "";
      const parsed = extractJsonObject(rawContent);

      const candidate =
        parsed && typeof parsed.aiMoveSan === "string"
          ? parsed.aiMoveSan.trim()
          : "";
      let chosenSan = legalSans.includes(candidate) ? candidate : null;

      if (!chosenSan) {
        if (level >= 3) {
          const tactical = legalMovesVerbose.find(
            (m) => m.isCapture() || m.san.includes("+")
          );
          chosenSan =
            tactical?.san ?? legalSans[Math.floor(legalSans.length / 2)];
        } else {
          chosenSan = legalSans[Math.floor(Math.random() * legalSans.length)];
        }
      }

      const commentary =
        parsed &&
        typeof parsed.commentary === "string" &&
        parsed.commentary.trim()
          ? parsed.commentary.trim()
          : `I'll play ${chosenSan}. Your move!`;

      return NextResponse.json({ aiMoveSan: chosenSan, commentary });
    } catch (err) {
      return NextResponse.json(
        {
          error:
            err instanceof Error
              ? err.message
              : "Failed to contact OpenRouter",
        },
        { status: 500 }
      );
    }
  }

  // In-game chat with AI opponent
  const chatSystem = `You are ${persona.name} (${persona.elo}), chatting with your human opponent mid-game on CheckSphere.
Persona: ${persona.style}
Current FEN: "${body.fen}"
PGN: "${body.pgn ?? ""}"
Reply in 1-3 short, engaging, in-character sentences.`;

  const recentHistory = (body.chatHistory ?? []).slice(-6).map((m) => ({
    role: m.role,
    content: m.content,
  }));

  try {
    const response = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://checksphere.local",
        "X-Title": "CheckSphere AI Opponent",
      },
      body: JSON.stringify({
        model: MODEL_ID,
        temperature: 0.6,
        max_tokens: 300,
        messages: [
          { role: "system", content: chatSystem },
          ...recentHistory,
          { role: "user", content: body.userMessage ?? "Good game!" },
        ],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      return NextResponse.json(
        { error: `OpenRouter error (${response.status}): ${errText}` },
        { status: 502 }
      );
    }

    const data = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const reply =
      data.choices?.[0]?.message?.content?.trim() ||
      "Interesting position—let's see what you have next!";

    return NextResponse.json({ reply });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to contact OpenRouter",
      },
      { status: 500 }
    );
  }
}