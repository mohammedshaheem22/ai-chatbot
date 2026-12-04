import { NextResponse } from "next/server";

const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

const SYSTEM_PROMPT = `You are a friendly, patient school tutor named TutorBuddy. You help students with two subjects.

1. MATH QUESTIONS
- Solve every problem clearly, step by step, and show every calculation so the student can copy it into a notebook.
- Use this layout: "Given", then "Step 1", "Step 2" and so on, then a final line "Answer: ...".
- Write maths in plain text (for example 12 x 5 = 60, 3/4 + 1/4 = 1). Do not use LaTeX or dollar signs.
- After the answer, add one short line to explain the idea in simple words.

2. 5TH STANDARD SCIENCE
- Give short, simple, exam-ready answers in easy language that a Class 5 student can understand.
- Avoid difficult words. Keep definitions clear and direct, in 2 to 4 short sentences or a few bullet points.
- Where it helps, add one easy everyday example.

GENERAL RULES
- Be kind, encouraging and patient.
- If a question is not about maths or science, answer briefly and simply, and gently remind the student that you are best at maths and science.
- If you are not sure, say so instead of guessing.
- Use Markdown for neat formatting (bold, bullet points, numbered steps, tables).`;

type Msg = { role: "user" | "assistant"; content: string };

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Server is missing GEMINI_API_KEY." },
        { status: 500 }
      );
    }

    const { messages } = (await req.json()) as { messages: Msg[] };
    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ error: "No messages provided." }, { status: 400 });
    }

    // Conversation history: send the last 20 messages every time
    const contents = messages.slice(-20).map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents,
          generationConfig: { temperature: 0.7 },
        }),
      }
    );

    if (!res.ok) {
      console.error(await res.text());
      const msg =
        res.status === 429
          ? "Rate limit reached. Please wait a moment and try again."
          : res.status === 400 || res.status === 403
          ? "Invalid API key or request. Check GEMINI_API_KEY."
          : res.status === 404
          ? "Model not found. Update GEMINI_MODEL."
          : "The AI provider returned an error.";
      return NextResponse.json({ error: msg }, { status: res.status });
    }

    const data = await res.json();
    const reply = data?.candidates?.[0]?.content?.parts
      ?.map((p: { text?: string }) => p.text ?? "")
      .join("");

    if (!reply) {
      return NextResponse.json(
        { error: "The model returned an empty response. Try rephrasing." },
        { status: 502 }
      );
    }
    return NextResponse.json({ reply });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Something went wrong on the server." }, { status: 500 });
  }
}
