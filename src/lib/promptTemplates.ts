export interface PhotoshootTemplate {
  id: number;
  angle: string;
  pose: string;
  location: string;
  camera: string;
  lighting: string;
  style: string;
}

export const BASE_PROMPT_INSTRUCTION = `
Replace ONLY the clothing on the model with the uploaded shirt/garment.
Do not modify its design, logo, text, graphics, stitching, buttons, zippers, pocket placement, fabric weave texture, fit, proportions, or colors.
The garment must remain exactly identical to the uploaded reference.
Generate photorealistic high-end fashion catalog output.
`;

export const promptTemplates: PhotoshootTemplate[] = [
  {
    id: 1,
    angle: "Front view, full body shot",
    pose: "Standing naturally, hands in pockets",
    location: "Minimalist concrete studio background",
    camera: "50mm lens, DSLR quality",
    lighting: "Soft studio portrait lighting",
    style: "Luxury streetwear lookbook"
  },
  {
    id: 2,
    angle: "45-degree angle, medium shot",
    pose: "Walking confidently towards the camera",
    location: "Sunny modern urban alleyway",
    camera: "85mm lens, shallow depth of field",
    lighting: "Warm golden hour sunlight with lens flare",
    style: "Street style editorial"
  },
  {
    id: 3,
    angle: "Side profile view, close-up shot",
    pose: "Standing casually leaning against a concrete pillar",
    location: "Industrial loft gallery background",
    camera: "85mm lens",
    lighting: "Moody side-lit dramatic shadows",
    style: "Premium ecommerce catalog photography"
  },
  {
    id: 4,
    angle: "Front view, mid-shot",
    pose: "Sitting on a minimalist wooden design chair",
    location: "Scandi-style modern indoor apartment",
    camera: "35mm wide-angle lens",
    lighting: "Bright natural window light",
    style: "High-end aesthetic lifestyle shoot"
  },
  {
    id: 5,
    angle: "Low-angle heroic shot, full body",
    pose: "Standing looking slightly away, confident posture",
    location: "Futuristic architectural skyscraper plaza",
    camera: "24mm lens",
    lighting: "Overcast moody sky diffused lighting",
    style: "Avant-garde editorial magazine style"
  },
  {
    id: 6,
    angle: "Back view, medium shot",
    pose: "Walking away, looking back over shoulder",
    location: "Quiet Tokyo street at night, neon reflections",
    camera: "50mm lens, clean details",
    lighting: "Vibrant cinematic neon side-lighting",
    style: "Cyberpunk urban fashion catalog"
  },
  {
    id: 7,
    angle: "Three-quarters view, medium shot",
    pose: "Arms crossed, direct gaze into camera",
    location: "Clean white seamless background studio",
    camera: "50mm portrait lens",
    lighting: "Bright high-key professional studio lighting",
    style: "Standard luxury ecommerce store shot"
  },
  {
    id: 8,
    angle: "Close-up chest view, high-detail",
    pose: "Standing still, adjusting cuff of the sleeve",
    location: "Textured dark stone wall background",
    camera: "105mm macro lens",
    lighting: "Sharp focused accent lighting highlighting fabric texture",
    style: "High-fashion apparel detail showcase"
  },
  {
    id: 9,
    angle: "Candid lifestyle shot, mid-shot",
    pose: "Holding a paper coffee cup, laughing naturally",
    location: "Cozy minimalist cafe exterior with glass storefront",
    camera: "50mm lens, natural look",
    lighting: "Soft afternoon shaded daylight",
    style: "Casual premium streetwear lookbook"
  },
  {
    id: 10,
    angle: "Dynamic action shot, full body",
    pose: "Mid-stride walking down concrete steps",
    location: "Brutalist museum steps",
    camera: "35mm lens, sharp focus",
    lighting: "Direct afternoon high-contrast sunlight",
    style: "Modern youth style editorial"
  },
  {
    id: 11,
    angle: "Front view, half-body portrait",
    pose: "Relaxed posture, one hand touching chin",
    location: "Lush tropical green house greenhouse background",
    camera: "85mm prime lens",
    lighting: "Dappled sunlight through leaves, soft look",
    style: "High-fashion summer collection catalog"
  },
  {
    id: 12,
    angle: "Eye-level medium shot",
    pose: "Leaning against a vintage classic sports car",
    location: "Palm tree lined coastal road",
    camera: "50mm classic lens",
    lighting: "Warm sunset glow, retro vibes",
    style: "Luxury resort-wear aesthetic"
  },
  {
    id: 13,
    angle: "Wide-angle fashion shot",
    pose: "Posing dynamically, legs apart",
    location: "Minimalist art gallery with abstract paintings",
    camera: "28mm wide lens",
    lighting: "Even gallery track lighting",
    style: "Contemporary designer lookbook"
  },
  {
    id: 14,
    angle: "Front close-up view",
    pose: "Fixing collar, direct confident gaze",
    location: "Dark luxury hotel lobby",
    camera: "85mm lens",
    lighting: "Warm soft spotlight lighting",
    style: "Elite evening luxury campaign"
  },
  {
    id: 15,
    angle: "High-angle creative view",
    pose: "Looking up towards the camera",
    location: "Polished concrete floor studio",
    camera: "35mm prime lens",
    lighting: "Strong ring-light catchlights in eyes",
    style: "Vogue style apparel editorial"
  },
  {
    id: 16,
    angle: "Medium shot, full body",
    pose: "Sitting casually on concrete steps",
    location: "Modern college campus building",
    camera: "50mm lens",
    lighting: "Diffused cloudy midday light",
    style: "Premium collegiate streetwear"
  },
  {
    id: 17,
    angle: "Side profile, medium shot",
    pose: "Walking with a leather travel bag over shoulder",
    location: "Luxury airport terminal window",
    camera: "85mm lens, soft blur background",
    lighting: "Clean back-lit window sun rays",
    style: "Elite jetsetter travel fashion catalog"
  },
  {
    id: 18,
    angle: "Front view, half body",
    pose: "Standing with hands behind back, smiling gently",
    location: "Modern library with dark wood bookshelves",
    camera: "50mm lens",
    lighting: "Warm cozy reading lamp ambient light",
    style: "Sophisticated autumn/winter streetwear"
  },
  {
    id: 19,
    angle: "Dynamic low-angle full body shot",
    pose: "Jumping/stepping off a street curb",
    location: "Busy Manhattan intersection background",
    camera: "24mm wide angle, fast shutter speed",
    lighting: "Bright overhead sun with crisp shadows",
    style: "Energetic urban motion campaign"
  },
  {
    id: 20,
    angle: "Medium close-up portrait",
    pose: "Adjusting dark sunglasses, confident smile",
    location: "Rooftop lounge overlooking city skyline",
    camera: "85mm lens",
    lighting: "Sparkling twilight city lights background, soft keylight",
    style: "Premium luxury lifestyle showcase"
  }
];

export function buildPrompt(template: PhotoshootTemplate, garmentDescription: string): string {
  return `
${BASE_PROMPT_INSTRUCTION}

An Indian male model wearing the uploaded garment.
Garment Description: ${garmentDescription}
Photoshoot Settings:
- Angle: ${template.angle}
- Pose: ${template.pose}
- Location: ${template.location}
- Camera/Lens: ${template.camera}
- Lighting: ${template.lighting}
- Campaign Style: ${template.style}

Ensure the model looks high-fashion, natural, and premium. The final output must be hyper-realistic, photorealistic, 8k resolution, clear face details.
`.trim();
}

export function buildImg2ImgInstruction(template: PhotoshootTemplate): string {
  return `
Put a handsome Indian male model wearing this exact garment. 
Preserve the exact garment color, print, text, graphics, and design details perfectly.
Photoshoot setup:
- Angle: ${template.angle}
- Pose: ${template.pose}
- Location: ${template.location}
- Camera: ${template.camera}
- Lighting: ${template.lighting}
- Style: ${template.style}
Photorealistic luxury fashion magazine quality.
`.trim();
}
