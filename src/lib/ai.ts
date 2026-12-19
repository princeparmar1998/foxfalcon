import OpenAI from "openai";

interface GenerateImageOptions {
  prompt: string;
  img2imgInstruction: string;
  sourceBuffer?: Buffer | null;
  mimeType?: string;
}

/**
 * Generate an image via OpenAI models.
 * Tries chatgpt-image-latest, gpt-image-2, and dall-e-3.
 * Handles downloading URLs or parsing base64 buffers.
 * Requires OPENAI_API_KEY in .env
 */
async function generateWithOpenAIDallE3(prompt: string): Promise<Buffer | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    console.warn("[OpenAI] OPENAI_API_KEY is not set. Skipping OpenAI.");
    return null;
  }

  const models = ["chatgpt-image-latest", "gpt-image-2", "dall-e-3"];
  const openai = new OpenAI({ apiKey });

  for (const model of models) {
    try {
      console.log(`[OpenAI] Attempting generation with model: ${model}`);
      // DALL-E 3 and custom models are called using the standard generations endpoint.
      // We do not pass response_format: "b64_json" directly on the first try to avoid
      // "Unknown parameter" errors on newer proxy/enterprise models.
      const response = await openai.images.generate({
        model: model,
        prompt: prompt,
        n: 1,
        size: "1024x1024",
      });

      const url = response.data?.[0]?.url;
      if (url) {
        console.log(`[OpenAI] Image URL returned from ${model}, downloading...`);
        const imgRes = await fetch(url);
        if (imgRes.ok) {
          const buffer = Buffer.from(await imgRes.arrayBuffer());
          console.log(`[OpenAI] ✓ Generated image via ${model} (${buffer.length} bytes)`);
          return buffer;
        }
      }

      // If url is not present, check if b64_json is returned instead
      const b64 = (response.data?.[0] as any)?.b64_json;
      if (b64) {
        const buffer = Buffer.from(b64, "base64");
        console.log(`[OpenAI] ✓ Generated image via ${model} from base64 (${buffer.length} bytes)`);
        return buffer;
      }
    } catch (err: any) {
      console.warn(`[OpenAI] Model ${model} generation failed:`, err.message || err);
      // If billing limit reached, propagate the error immediately
      if (
        err.message?.includes("billing_hard_limit_reached") ||
        err.message?.includes("Billing hard limit") ||
        err.message?.includes("insufficient_quota")
      ) {
        throw new Error(
          "OpenAI generation failed: Billing hard limit has been reached. Please check your OpenAI account billing status and credits."
        );
      }
    }
  }
  return null;
}

/**
 * Generate an image via Google Gemini Imagen models.
 * Tries newer imagen-4.0 models before falling back to older imagen-3.0 models.
 * Requires GEMINI_API_KEY in .env
 */
async function generateWithGeminiImagen3(prompt: string): Promise<Buffer | null> {
  const geminiKey = process.env.GEMINI_API_KEY;
  if (!geminiKey) {
    console.warn("[Gemini-Imagen] GEMINI_API_KEY is not set. Skipping Imagen.");
    return null;
  }

  const models = [
    "imagen-4.0-generate-001",
    "imagen-4.0-fast-generate-001",
    "imagen-3.0-generate-002",
    "imagen-3.0-generate-001"
  ];

  for (const model of models) {
    try {
      console.log(`[Gemini-Imagen] Trying model: ${model}`);
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:predict?key=${geminiKey}`;
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          instances: [
            {
              prompt
            }
          ],
          parameters: {
            sampleCount: 1,
            outputMimeType: "image/jpeg",
            aspectRatio: "3:4"
          }
        }),
        signal: AbortSignal.timeout(60000),
      });

      const resData = await response.json();
      if (response.ok) {
        const base64Bytes =
          resData?.generatedImages?.[0]?.image?.imageBytes ||
          resData?.generatedImages?.[0]?.image?.image_bytes ||
          resData?.predictions?.[0]?.bytesBase64Encoded ||
          resData?.predictions?.[0]?.bytes_base64_encoded;

        if (base64Bytes) {
          const buffer = Buffer.from(base64Bytes, "base64");
          console.log(`[Gemini-Imagen] ✓ Imagen generated with ${model} (${buffer.length} bytes)`);
          return buffer;
        }
      } else {
        const errMsg = resData?.error?.message || "";
        console.warn(`[Gemini-Imagen] ${model} failed (${response.status}):`, errMsg);
        if (errMsg.includes("only available on paid plans") || errMsg.includes("upgrade your account")) {
          throw new Error(
            "Gemini generation failed: Imagen is only available on paid Google AI Studio plans. Please upgrade your Google AI / Vertex billing plan."
          );
        }
      }
    } catch (err: any) {
      console.warn(`[Gemini-Imagen] ${model} threw error:`, err.message || err);
      // Propagate the billing/upgrade errors
      if (
        err.message?.includes("only available on paid plans") ||
        err.message?.includes("upgrade your Google AI / Vertex")
      ) {
        throw err;
      }
    }
  }
  return null;
}

/**
 * Generate an image via fal.ai FLUX Kontext.
 * Requires FAL_KEY in .env
 */
async function generateWithFalKontext(
  instruction: string,
  sourceBuffer: Buffer,
  mimeType: string
): Promise<Buffer | null> {
  const falKey = process.env.FAL_KEY;
  if (!falKey || falKey.startsWith("hf_")) {
    return null;
  }

  try {
    console.log("[FAL-Kontext] Initializing image upload and generation...");
    const base64Image = sourceBuffer.toString("base64");
    const dataUri = `data:${mimeType};base64,${base64Image}`;

    const response = await fetch("https://queue.fal.run/fal-ai/flux-kontext/dev", {
      method: "POST",
      headers: {
        Authorization: `Key ${falKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        prompt: instruction,
        image_url: dataUri,
        image_guidance_scale: 1.8,
        guidance_scale: 7.5,
        num_inference_steps: 25,
      }),
      signal: AbortSignal.timeout(120000),
    });

    if (response.ok) {
      const result = await response.json();
      const imageUrl = result?.images?.[0]?.url;
      if (imageUrl) {
        console.log("[FAL-Kontext] Downloading generated image from fal CDN:", imageUrl);
        const imgRes = await fetch(imageUrl);
        if (imgRes.ok) {
          const buffer = Buffer.from(await imgRes.arrayBuffer());
          if (buffer.length > 1000) {
            console.log(`[FAL-Kontext] ✓ Image generated successfully (${buffer.length} bytes)`);
            return buffer;
          }
        }
      }
    } else {
      const errText = await response.text();
      console.warn(`[FAL-Kontext] API failed (${response.status}):`, errText.slice(0, 250));
    }
  } catch (err: any) {
    console.warn("[FAL-Kontext] Error:", err.message);
  }
  return null;
}

/**
 * Generate image via HuggingFace img2img.
 */
async function generateWithHuggingFaceImg2Img(
  instruction: string,
  sourceBuffer: Buffer,
  mimeType: string
): Promise<Buffer | null> {
  const hfToken = process.env.HF_TOKEN || (process.env.FAL_KEY?.startsWith("hf_") ? process.env.FAL_KEY : "");
  if (!hfToken) return null;

  try {
    console.log("[HF-img2img] Sending garment image as reference...");
    const base64Image = sourceBuffer.toString("base64");
    const dataUri = `data:${mimeType};base64,${base64Image}`;

    const res = await fetch(
      "https://api-inference.huggingface.co/models/timbrooks/instruct-pix2pix",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${hfToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          inputs: dataUri,
          parameters: {
            prompt: instruction,
            negative_prompt:
              "different color, recolored, altered design, wrong print, blurry, deformed, bad quality, watermark",
            image_guidance_scale: 1.8,
            guidance_scale: 7.5,
            num_inference_steps: 20,
          },
        }),
        signal: AbortSignal.timeout(120000),
      }
    );

    if (res.ok) {
      const contentType = res.headers.get("content-type") || "";
      if (contentType.includes("image")) {
        const buffer = Buffer.from(await res.arrayBuffer());
        if (buffer.length > 1000) {
          console.log(`[HF-img2img] ✓ Image generated (${buffer.length} bytes)`);
          return buffer;
        }
      }
    }
  } catch (err: any) {
    console.warn("[HF-img2img] Error:", err.message);
  }
  return null;
}

/**
 * Generate image via HuggingFace text-to-image.
 */
async function generateWithHuggingFace(prompt: string): Promise<Buffer | null> {
  const hfToken = process.env.HF_TOKEN || (process.env.FAL_KEY?.startsWith("hf_") ? process.env.FAL_KEY : "");
  if (!hfToken) return null;

  const models = [
    "black-forest-labs/FLUX.1-schnell",
    "stabilityai/stable-diffusion-xl-base-1.0",
  ];

  for (const model of models) {
    try {
      console.log(`[HF-text2img] Trying model: ${model}`);
      const res = await fetch(
        `https://api-inference.huggingface.co/models/${model}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${hfToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            inputs: prompt,
            parameters: {
              num_inference_steps: 4,
              guidance_scale: 0,
            },
          }),
          signal: AbortSignal.timeout(60000),
        }
      );

      if (res.ok) {
        const contentType = res.headers.get("content-type") || "";
        if (contentType.includes("image")) {
          const arrayBuffer = await res.arrayBuffer();
          const buffer = Buffer.from(arrayBuffer);
          if (buffer.length > 1000) {
            console.log(`[HF-text2img] ✓ Image generated with ${model} (${buffer.length} bytes)`);
            return buffer;
          }
        }
      }
    } catch (err: any) {
      console.warn(`[HF-text2img] ${model} failed:`, err.message);
    }
  }
  return null;
}

/**
 * Generate an image via Pollinations.ai (Free Flux).
 * This acts as a robust final fallback when all premium API keys fail.
 */
async function generateWithPollinations(prompt: string): Promise<Buffer | null> {
  try {
    console.log("[Pollinations] Attempting free fallback image generation...");
    const seed = Math.floor(Math.random() * 1000000);
    const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=768&height=1024&seed=${seed}&model=flux&enhance=true&nologo=true`;

    const res = await fetch(url, { signal: AbortSignal.timeout(30000) });
    if (res.ok) {
      const buffer = Buffer.from(await res.arrayBuffer());
      if (buffer.length > 1000) {
        console.log(`[Pollinations] ✓ Image generated successfully via free fallback (${buffer.length} bytes)`);
        return buffer;
      }
    }
  } catch (err: any) {
    console.warn("[Pollinations] Free fallback failed:", err.message || err);
  }
  return null;
}

/**
 * Main Image Generation Pipeline.
 * Prioritizes: OpenAI DALL-E / GPT Image -> Google Gemini Imagen -> Fal.ai -> HuggingFace -> Pollinations.ai.
 */
export async function generateImage(options: GenerateImageOptions): Promise<Buffer> {
  const { prompt, img2imgInstruction, sourceBuffer, mimeType = "image/jpeg" } = options;

  let resultBuffer: Buffer | null = null;
  let lastError: Error | null = null;

  // 1st Priority: OpenAI DALL-E / GPT-Image
  try {
    resultBuffer = await generateWithOpenAIDallE3(prompt);
  } catch (err: any) {
    lastError = err;
  }

  // 2nd Priority: Google Gemini Imagen
  if (!resultBuffer) {
    try {
      resultBuffer = await generateWithGeminiImagen3(prompt);
    } catch (err: any) {
      lastError = err;
    }
  }

  // 3rd Priority: Fal.ai FLUX Kontext
  if (!resultBuffer && sourceBuffer) {
    try {
      resultBuffer = await generateWithFalKontext(img2imgInstruction, sourceBuffer, mimeType);
    } catch (err: any) {
      console.warn("[Pipeline] Fal.ai generation error:", err.message || err);
    }
  }

  // 4th Priority: Hugging Face img2img
  if (!resultBuffer && sourceBuffer) {
    try {
      resultBuffer = await generateWithHuggingFaceImg2Img(img2imgInstruction, sourceBuffer, mimeType);
    } catch (err: any) {
      console.warn("[Pipeline] HF img2img error:", err.message || err);
    }
  }

  // 5th Priority: Hugging Face FLUX
  if (!resultBuffer) {
    try {
      resultBuffer = await generateWithHuggingFace(prompt);
    } catch (err: any) {
      console.warn("[Pipeline] HF text2img error:", err.message || err);
    }
  }

  // 6th Priority (Free Fallback): Pollinations.ai (FLUX)
  if (!resultBuffer) {
    try {
      resultBuffer = await generateWithPollinations(prompt);
    } catch (err: any) {
      console.warn("[Pipeline] Pollinations fallback error:", err.message || err);
    }
  }

  if (!resultBuffer) {
    if (lastError) {
      throw lastError;
    }
    throw new Error(
      "AI Generation pipeline failed to return a valid image. " +
      "Please make sure either process.env.OPENAI_API_KEY or process.env.GEMINI_API_KEY is configured with a valid, active paid plan in your .env file."
    );
  }

  return resultBuffer;
}
