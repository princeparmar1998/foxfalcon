import { promises as fs } from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { getSessionOrJwt } from "@/lib/jwt-auth";
import { db } from "@/lib/db";
import { googleAdapter } from "@/lib/ai/provider/google.adapter";
import { getRandomPrompts } from "@/lib/random";
import { buildPrompt, buildImg2ImgInstruction } from "@/lib/promptTemplates";
import { generateImage } from "@/lib/ai";

function getMimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  if (ext === ".gif") return "image/gif";
  return "image/jpeg";
}

export async function POST(req: Request) {
  try {
    // Auth Check
    const session = await getSessionOrJwt(req);
    if (!session || session.user?.role !== "ADMIN") {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { quantity, title, tags, assetId } = await req.json();
    const qty = Math.max(1, Math.min(10, quantity || 5));

    // ── Load source garment image & analyze with Gemini Vision ────────────────
    let garmentDescription = "";
    let sourceImageBuffer: Buffer | null = null;
    let sourceImageMime = "image/jpeg";

    if (assetId) {
      try {
        const existing = await db.aiImageTags.findUnique({ where: { id: assetId } });
        if (existing?.imageUrl) {
          const localPath = path.join(process.cwd(), "public", existing.imageUrl);
          const fileExists = await fs.stat(localPath).then(() => true).catch(() => false);

          if (fileExists) {
            sourceImageBuffer = await fs.readFile(localPath);
            sourceImageMime = getMimeType(localPath);

            const analysisPrompt = `You are analyzing a clothing item for AI-assisted fashion image generation. Extract EXACT details with NO interpretation:

1. ITEM TYPE: exact garment (e.g. "oversized drop-shoulder hoodie", "regular fit crew neck t-shirt", "zip-up jacket")
2. PRIMARY COLOR: exact color name (e.g. "jet black", "pure white", "navy blue", "charcoal grey", "forest green") — be very specific
3. SECONDARY COLORS: any other colors on the garment
4. FRONT PRINT/GRAPHIC: transcribe word-for-word any text visible; describe any graphic (shape, icon, character) with its exact color and chest/center/sleeve placement
5. BACK DESIGN: any back print or text
6. LOGO/BRAND MARK: exact position (left chest, center chest, sleeve etc.)
7. CONSTRUCTION DETAILS: ribbed cuffs, drawstrings, kangaroo pocket, zipper, etc.

Output: One dense paragraph starting with "A [PRIMARY_COLOR] [ITEM_TYPE] featuring..." — list every graphic/text/color exactly as seen. Under 90 words. ONLY describe, do NOT suggest or add details not visible.`;

            const visualDescription = await googleAdapter.generateTextWithImage(
              analysisPrompt,
              sourceImageBuffer,
              sourceImageMime,
              "gemini-2.5-flash"
            );

            if (visualDescription?.trim() && !visualDescription.includes("Error")) {
              garmentDescription = visualDescription.trim();
              console.log("[PROMPTS_GENERATE] Gemini analysis:", garmentDescription);
            }
          }
        }
      } catch (err) {
        console.warn("[PROMPTS_GENERATE] Failed to analyze source garment image:", err);
      }
    }

    // Fallback description if no asset or Gemini failed
    if (!garmentDescription) {
      if (title) {
        const tagStr = (tags || []).slice(0, 5).join(", ");
        garmentDescription = `a premium ${title}${tagStr ? ` with elements of ${tagStr}` : ""}`;
      } else {
        garmentDescription = "a premium streetwear hoodie";
      }
    }

    // ── Randomly select prompt templates ────────────────────────────────────
    const selectedTemplates = getRandomPrompts(qty);
    console.log(`[PROMPTS_GENERATE] Selected ${selectedTemplates.length} photoshoot templates.`);

    // Ensure public uploads directory exists
    const publicDir = path.join(process.cwd(), "public", "uploads", "ai-temp");
    await fs.mkdir(publicDir, { recursive: true });

    // ── Parallel Generation (Promise.allSettled) ────────────────────────────
    const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

    const generationTasks = selectedTemplates.map(async (template, index) => {
      const prompt = buildPrompt(template, garmentDescription);
      const img2imgInstruction = buildImg2ImgInstruction(template);

      console.log(`[PROMPTS_GENERATE] Task [${index + 1}/${qty}] started.`);

      let attempt = 0;
      const maxAttempts = 2;

      while (attempt < maxAttempts) {
        try {
          // If retrying, add a staggered delay to avoid rate limits
          if (attempt > 0) {
            console.log(`[PROMPTS_GENERATE] Retrying Task [${index + 1}/${qty}] after delay...`);
            await delay(1500 * index + 1000);
          }

          const imageBuffer = await generateImage({
            prompt,
            img2imgInstruction,
            sourceBuffer: sourceImageBuffer,
            mimeType: sourceImageMime
          });

          const fileName = `lookbook-${Date.now()}-${index}-${Math.floor(Math.random() * 1000)}.jpg`;
          const filePath = path.join(publicDir, fileName);
          await fs.writeFile(filePath, imageBuffer);
          const url = `/uploads/ai-temp/${fileName}`;

          console.log(`[PROMPTS_GENERATE] Task [${index + 1}/${qty}] finished → ${url}`);
          return { url, prompt };
        } catch (error: any) {
          attempt++;
          console.warn(
            `[PROMPTS_GENERATE] Task [${index + 1}/${qty}] attempt ${attempt} failed:`,
            error.message || error
          );
          if (attempt >= maxAttempts) {
            throw error;
          }
        }
      }
      throw new Error("Failed after maximum retries");
    });

    const results = await Promise.allSettled(generationTasks);
    
    // Filter out successfully generated images
    const generatedList: { url: string; prompt: string }[] = [];
    results.forEach((res, idx) => {
      if (res.status === "fulfilled") {
        generatedList.push(res.value);
      } else {
        console.error(`[PROMPTS_GENERATE] Task [${idx + 1}/${qty}] ultimately failed:`, res.reason);
      }
    });

    if (generatedList.length === 0) {
      throw new Error(
        "All image generation attempts failed due to service rate limits or invalid AI tokens. " +
        "Please check your internet connection or register a free HF_TOKEN."
      );
    }

    // ── Auto-save generated URLs to the asset's imageUrls[] ──────────────────
    let updatedAsset = null;
    if (assetId) {
      try {
        const existing = await db.aiImageTags.findUnique({ where: { id: assetId } });
        if (existing) {
          const currentUrls: string[] = [...(existing.imageUrls || [])];
          if (existing.imageUrl && !currentUrls.includes(existing.imageUrl)) {
            currentUrls.unshift(existing.imageUrl);
          }
          const newUrls = generatedList.map((g) => g.url);
          const mergedUrls = Array.from(new Set([...currentUrls, ...newUrls]));

          updatedAsset = await db.aiImageTags.update({
            where: { id: assetId },
            data: { imageUrls: mergedUrls }
          });
        }
      } catch (dbErr) {
        console.warn("[PROMPTS_GENERATE] DB save failed (non-fatal):", dbErr);
      }
    }

    return NextResponse.json({ images: generatedList, updatedAsset });
  } catch (error: any) {
    console.error("[PROMPTS_GENERATE_POST] Global error:", error);
    return NextResponse.json({ error: error.message || String(error) }, { status: 500 });
  }
}
