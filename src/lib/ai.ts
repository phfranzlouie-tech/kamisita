import sharp from "sharp";

const STYLE =
  "t-shirt graphic design, single isolated illustration centered, bold clean vector-style artwork, " +
  "flat solid pure white background, no shirt, no mockup, no text unless requested, high contrast";

async function viaHuggingFace(prompt: string): Promise<Buffer> {
  const res = await fetch("https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.HF_TOKEN}`, "Content-Type": "application/json", Accept: "image/png" },
    body: JSON.stringify({ inputs: prompt }),
    signal: AbortSignal.timeout(50_000),
  });
  if (!res.ok) throw new Error(`HuggingFace ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

async function viaPollinations(prompt: string): Promise<Buffer> {
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=1024&height=1024&model=flux&nologo=true&seed=${Math.floor(Math.random() * 1e6)}`;
  const headers: Record<string, string> = {};
  if (process.env.POLLINATIONS_API_KEY) headers.Authorization = `Bearer ${process.env.POLLINATIONS_API_KEY}`;
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(50_000) });
  if (!res.ok) throw new Error(`Pollinations ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

/** Make the near-white background connected to the image edge transparent so the art sits cleanly on any shirt colour. */
export async function removeWhiteBackground(input: Buffer): Promise<Buffer> {
  const { data, info } = await sharp(input).resize(1024, 1024, { fit: "inside" }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const isBg = (i: number) => data[i] > 235 && data[i + 1] > 235 && data[i + 2] > 235;
  const seen = new Uint8Array(w * h);
  const stack: number[] = [];
  const push = (x: number, y: number) => {
    const p = y * w + x;
    if (!seen[p] && isBg(p * 4)) { seen[p] = 1; stack.push(p); }
  };
  for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
  for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
  while (stack.length) {
    const p = stack.pop()!; const x = p % w, y = (p / w) | 0;
    data[p * 4 + 3] = 0;
    if (x > 0) push(x - 1, y); if (x < w - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1); if (y < h - 1) push(x, y + 1);
  }
  // Soften the cut edge slightly to avoid white halos.
  return sharp(data, { raw: { width: w, height: h, channels: 4 } }).blur(0.4).png().toBuffer();
}

export async function generateDesign(userPrompt: string): Promise<Buffer> {
  const prompt = `${userPrompt.trim()}. ${STYLE}`;
  const errors: string[] = [];
  const providers: Array<[string, () => Promise<Buffer>]> = [];
  if (process.env.HF_TOKEN) providers.push(["huggingface", () => viaHuggingFace(prompt)]);
  providers.push(["pollinations", () => viaPollinations(prompt)]);
  for (const [name, run] of providers) {
    try { return await removeWhiteBackground(await run()); }
    catch (e) { errors.push(`${name}: ${(e as Error).message}`); }
  }
  console.error("AI generation failed:", errors.join(" | "));
  throw new Error("The AI service is busy right now. Please try again in a moment.");
}
