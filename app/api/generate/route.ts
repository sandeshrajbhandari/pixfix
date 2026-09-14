import { NextRequest, NextResponse } from "next/server";

// Proxies image generation requests to a local backend (e.g., DrawThings wrapper)
// Configure backend via BACKEND_SERVER_URL env var; defaults to http://localhost:3001
const BACKEND_BASE = process.env.BACKEND_SERVER_URL || "http://localhost:3001";
const GENERATE_URL = `${BACKEND_BASE}/api/generate`;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Accepts either a data URL or raw base64 in imageData
    // Minimal required fields from client: imageData, prompt
    const {
      imageData,
      prompt = "",
      // Optional overrides mirroring the backend API
      model = "qwen_image_edit_1.0_q6p.ckpt",
      loras = [
        {
          file: "qwen_image_edit_1.0_lightning_4_step_v1.0_lora_f16.ckpt",
          weight: 1,
        },
      ],
      sampler = "UniPC Trailing",
      steps = 4,
      strength = 1,
      width = 1024,
      height = 1024,
    } = body || {};

    if (!imageData) {
      return NextResponse.json({ error: "imageData is required" }, { status: 400 });
    }

    // Strip any data URL prefix if present
    const base64 = typeof imageData === "string" && imageData.includes(",")
      ? imageData.split(",")[1]
      : imageData;

    const payload = {
      model,
      loras,
      sampler,
      steps,
      strength,
      width,
      height,
      prompt,
      init_images: [base64],
    };

    const res = await fetch(GENERATE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      // Route handler runs on server; allow longer time for generation
      // Next.js will use Node fetch which supports unlimited timeout by default,
      // but proxies/load balancers may not. Keep payload minimal to reduce latency.
    });

    if (!res.ok) {
      const text = await res.text();
      return NextResponse.json(
        { error: `Backend responded ${res.status}: ${text}` },
        { status: 502 }
      );
    }

    const data = await res.json();
    const images: string[] = data?.images || [];
    if (!images.length) {
      return NextResponse.json({ error: "No images returned by backend" }, { status: 500 });
    }

    // Backend returns data URLs; normalize to base64 + mime for our UI
    const dataUrl = images[0];
    const hasPrefix = typeof dataUrl === "string" && dataUrl.includes(",");
    const base64Out = hasPrefix ? dataUrl.split(",")[1] : dataUrl;
    const mimeType = hasPrefix
      ? (dataUrl.split(",")[0].split(":")[1].split(";")[0] || "image/png")
      : "image/png";

    return NextResponse.json({ success: true, imageData: base64Out, mimeType, cacheKey: data?.cacheKey, cached: data?.cached });
  } catch (err: any) {
    console.error("/api/generate error", err);
    return NextResponse.json({ error: "Failed to generate image" }, { status: 500 });
  }
}

