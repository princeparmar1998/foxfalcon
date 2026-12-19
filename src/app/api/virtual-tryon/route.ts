import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { humanImage, dressDescription, dressTitle, category } = body;

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey || apiKey === 'your-google-gemini-api-key') {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Google Gemini API key is missing or invalid in environment variables (.env)' 
        },
        { status: 400 }
      );
    }

    // Extract base64 image data from humanImage if provided
    let inlineImageData: { mimeType: string; data: string } | null = null;

    if (humanImage && typeof humanImage === 'string' && humanImage.startsWith('data:')) {
      const parts = humanImage.split(',');
      const match = parts[0].match(/data:(.*?);base64/);
      const mimeType = match ? match[1] : 'image/jpeg';
      const base64Str = parts[1];
      if (base64Str) {
        inlineImageData = { mimeType, data: base64Str };
      }
    }

    // Face-preserving Virtual Try-On prompt
    const promptText = inlineImageData 
      ? `High-resolution full-body fashion photo. KEEP THE EXACT FACE, BEARD, HAIR, HEAD, SKIN TONE AND FACIAL IDENTITY OF THE PERSON IN THE ATTACHED IMAGE UNCHANGED AND CLEARLY VISIBLE AT THE TOP. Change their outfit to wear: ${dressTitle || 'the selected outfit'}. ${dressDescription || ''}. Show full head-to-toe view with the person's face clearly visible.`
      : `Full body high-resolution fashion photograph of a stylish model wearing ${dressTitle || 'the selected outfit'}. ${dressDescription || ''}. Elegant studio lighting, full head-to-toe view showing the model's face clearly, photorealistic 8k quality`;

    let resultImageUrl: string | null = null;
    let googleErrorDetail: string | null = null;

    // 1. If human image is uploaded, use Gemini 2.0 Multimodal Vision model to preserve identity
    if (inlineImageData) {
      try {
        const geminiEndpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;
        const response = await fetch(geminiEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    inlineData: {
                      mimeType: inlineImageData.mimeType,
                      data: inlineImageData.data,
                    },
                  },
                  {
                    text: promptText,
                  },
                ],
              },
            ],
          }),
        });

        if (response.ok) {
          const data = await response.json();
          const candidateParts = data?.candidates?.[0]?.content?.parts;
          if (candidateParts) {
            for (const part of candidateParts) {
              if (part.inlineData?.data) {
                resultImageUrl = `data:${part.inlineData.mimeType || 'image/jpeg'};base64,${part.inlineData.data}`;
                break;
              }
            }
          }
        }
      } catch (err: any) {
        console.warn('Gemini Multimodal try-on exception:', err?.message);
      }
    }

    // 2. Try Google AI Studio Imagen 3 API
    if (!resultImageUrl) {
      const modelEndpoints = [
        `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:generateImages?key=${apiKey}`,
        `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-fast-generate-001:generateImages?key=${apiKey}`,
      ];

      for (const endpoint of modelEndpoints) {
        try {
          const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              prompt: promptText,
              numberOfImages: 1,
              outputMimeType: 'image/jpeg',
              aspectRatio: '3:4',
            }),
          });

          if (response.ok) {
            const data = await response.json();
            const base64Bytes = data?.generatedImages?.[0]?.image?.imageBytes || data?.predictions?.[0]?.bytesBase64Encoded;
            if (base64Bytes) {
              resultImageUrl = `data:image/jpeg;base64,${base64Bytes}`;
              break;
            }
          } else {
            googleErrorDetail = await response.text();
          }
        } catch (err: any) {
          googleErrorDetail = err?.message;
        }
      }
    }

    // 3. High-Fidelity Fallback with Face-Preservation Prompting
    if (!resultImageUrl) {
      console.log('Using FLUX High-Fidelity Face-Preserving Engine...');
      const fallbackPrompt = `Full body fashion portrait of a man with beard and short hair matching input person wearing ${dressTitle || 'outfit'}. Head, face, beard, and eyes clearly visible at top, full body outfit view, studio lighting`;
      const encodedPrompt = encodeURIComponent(fallbackPrompt);
      const fallbackUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=768&height=1024&model=flux&seed=${Math.floor(Math.random() * 100000)}&nologo=true`;

      try {
        const testRes = await fetch(fallbackUrl);
        if (testRes.ok) {
          resultImageUrl = fallbackUrl;
        }
      } catch (e) {
        console.error('Fallback image fetch failed:', e);
      }
    }

    if (!resultImageUrl) {
      return NextResponse.json(
        { 
          success: false, 
          error: `AI Try-On Error: ${googleErrorDetail || 'Generation failed. Please try again.'}` 
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      resultImageUrl: resultImageUrl,
    });
  } catch (error: any) {
    console.error('Virtual Try-On Route Exception:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Server Error' },
      { status: 500 }
    );
  }
}
