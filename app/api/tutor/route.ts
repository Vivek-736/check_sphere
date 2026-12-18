import { auth } from "@clerk/nextjs/server";
import { Chess, type Square } from "chess.js";
import { NextResponse } from "next/server";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const MODEL_ID = "nvidia/nemotron-3-ultra-550b-a55b:free";

type ChatHistoryItem = {
  role: "user" | "assistant";
  content: string;
};

type TutorRequestBody = {
  action: "move_and_analyze" | "chat";
  fen: string;
  pgn?: string;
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

function isValidSquare(val: unknown): val is Square {
  return typeof val === "string" && /^[a-h][1-8]$/.test(val);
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
      { status: 500 },
    );
  }

  let body: TutorRequestBody;
  try {
    body = (await req.json()) as TutorRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const chess = new Chess();
  try {
    chess.load(body.fen);
  } catch {
    return NextResponse.json({ error: "Invalid FEN" }, { status: 400 });
  }

  const legalMovesVerbose = chess.moves({ verbose: true });
  const legalSans = legalMovesVerbose.map((m) => m.san);

  if (body.action === "move_and_analyze") {
    const isGameOver = chess.isGameOver();
    const systemPrompt = `You are CheckSphere's expert AI Chess Tutor and opponent.
The player (White) just played: "${body.lastUserMoveSan ?? "a move"}".
Current FEN: "${body.fen}"
PGN so far: "${body.pgn ?? ""}"
${
  isGameOver
    ? "The game is now over."
    : `Legal SAN moves for Black (you) to reply with: ${JSON.stringify(legalSans)}`
}

Respond ONLY with a valid JSON object (no markdown fences) with these keys:
- "quality": one of "Brilliant", "Best", "Good", "Inaccuracy", "Mistake", "Blunder"
- "analysis": concise 2-3 sentence coaching analysis of White's move (strengths, tactical ideas, or missed threats)
- "aiMoveSan": ${isGameOver ? "null" : "exact SAN string chosen from the legal SAN moves list above"}
- "aiMoveReason": ${isGameOver ? "null" : "1 concise sentence explaining why you played aiMoveSan"}
- "suggestedArrow": optional { "from": "e2", "to": "e4" } representing a key threat or recommended next square for White, or null`;

    try {
      const response = await fetch(OPENROUTER_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "https://checksphere.local",
          "X-Title": "CheckSphere AI Chess Tutor",
        },
        body: JSON.stringify({
          model: MODEL_ID,
          temperature: 0.4,
          max_tokens: 550,
          messages: [
            { role: "system", content: systemPrompt },
            {
              role: "user",
              content: `Analyze White's move ${body.lastUserMoveSan ?? ""} and make Black's reply.`,
            },
          ],
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        return NextResponse.json(
          { error: `OpenRouter error (${response.status}): ${errText}` },
          { status: 502 },
        );
      }

      const data = (await response.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const rawContent = data.choices?.[0]?.message?.content ?? "";
      const parsed = extractJsonObject(rawContent);

      const allowedQualities = new Set([
        "Brilliant",
        "Best",
        "Good",
        "Inaccuracy",
        "Mistake",
        "Blunder",
      ]);
      const quality =
        parsed && allowedQualities.has(String(parsed.quality))
          ? String(parsed.quality)
          : "Good";

      const analysis =
        parsed && typeof parsed.analysis === "string" && parsed.analysis.trim()
          ? parsed.analysis.trim()
          : rawContent.trim() ||
            `Solid move with ${body.lastUserMoveSan ?? "your piece"}. Keep developing toward the center and watching king safety.`;

      let chosenSan: string | null = null;
      if (!isGameOver && legalSans.length > 0) {
        const candidate =
          parsed && typeof parsed.aiMoveSan === "string"
            ? parsed.aiMoveSan.trim()
            : "";
        if (legalSans.includes(candidate)) {
          chosenSan = candidate;
        } else {
          // Deterministic fallback: prefer captures or checks, else middle legal move
          const tactical = legalMovesVerbose.find(
            (m) => m.isCapture() || m.san.includes("+"),
          );
          chosenSan =
            tactical?.san ?? legalSans[Math.floor(legalSans.length / 2)];
        }
      }

      const aiMoveReason =
        !isGameOver &&
        parsed &&
        typeof parsed.aiMoveReason === "string" &&
        parsed.aiMoveReason.trim()
          ? parsed.aiMoveReason.trim()
          : chosenSan
            ? `Developing and contesting key squares with ${chosenSan}.`
            : null;

      let suggestedArrow: { from: Square; to: Square } | null = null;
      if (
        parsed?.suggestedArrow &&
        typeof parsed.suggestedArrow === "object" &&
        parsed.suggestedArrow !== null
      ) {
        const arrowObj = parsed.suggestedArrow as Record<string, unknown>;
        if (isValidSquare(arrowObj.from) && isValidSquare(arrowObj.to)) {
          suggestedArrow = { from: arrowObj.from, to: arrowObj.to };
        }
      }

      return NextResponse.json({
        quality,
        analysis,
        aiMoveSan: chosenSan,
        aiMoveReason,
        suggestedArrow,
      });
    } catch (err) {
      return NextResponse.json(
        {
          error:
            err instanceof Error ? err.message : "Failed to contact OpenRouter",
        },
        { status: 500 },
      );
    }
  }

  // Interactive chat mode
  const chatSystem = `You are CheckSphere's interactive AI Chess Tutor.
Current board FEN: "${body.fen}"
PGN: "${body.pgn ?? ""}"
Legal moves for side to move (${chess.turn() === "w" ? "White" : "Black"}): ${JSON.stringify(legalSans.slice(0, 30))}

Answer the player's question clearly and concisely (2-4 sentences).
Respond ONLY with a valid JSON object:
- "reply": your helpful chess coaching answer
- "suggestedArrow": optional { "from": "e2", "to": "e4" } if recommending a specific move on the board, or null`;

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
        "X-Title": "CheckSphere AI Chess Tutor",
      },
      body: JSON.stringify({
        model: MODEL_ID,
        temperature: 0.45,
        max_tokens: 450,
        messages: [
          { role: "system", content: chatSystem },
          ...recentHistory,
          { role: "user", content: body.userMessage ?? "What should I do?" },
        ],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      return NextResponse.json(
        { error: `OpenRouter error (${response.status}): ${errText}` },
        { status: 502 },
      );
    }

    const data = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const rawContent = data.choices?.[0]?.message?.content ?? "";
    const parsed = extractJsonObject(rawContent);

    const reply =
      parsed && typeof parsed.reply === "string" && parsed.reply.trim()
        ? parsed.reply.trim()
        : rawContent.trim() || "Focus on piece activity and king safety here.";

    let suggestedArrow: { from: Square; to: Square } | null = null;
    if (
      parsed?.suggestedArrow &&
      typeof parsed.suggestedArrow === "object" &&
      parsed.suggestedArrow !== null
    ) {
      const arrowObj = parsed.suggestedArrow as Record<string, unknown>;
      if (isValidSquare(arrowObj.from) && isValidSquare(arrowObj.to)) {
        suggestedArrow = { from: arrowObj.from, to: arrowObj.to };
      }
    }

    return NextResponse.json({ reply, suggestedArrow });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to contact OpenRouter",
      },
      { status: 500 },
    );
  }
}