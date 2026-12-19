import { promises as fs } from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { getSessionOrJwt } from "@/lib/jwt-auth";
import { googleAdapter } from "@/lib/ai/provider/google.adapter";
import { db } from "@/lib/db";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB limit for attachments

export async function POST(req: Request) {
  const logs: string[] = [];
  try {
    logs.push("[SYSTEM] Freelance AI Pipeline initialized.");
    
    // Auth Check
    const session = await getSessionOrJwt(req);
    if (!session || session.user?.role !== "ADMIN") {
      return new NextResponse("Unauthorized", { status: 401 });
    }
    logs.push(`[SYSTEM] Authenticated administrator: ${session.user.email}`);

    // Payload Parsing
    const formData = await req.formData();
    const jobDescription = formData.get("jobDescription") as string;
    const clientName = formData.get("clientName") as string || "Client";
    const budget = formData.get("budget") as string || "N/A";
    const platform = formData.get("platform") as string || "Upwork";
    const file = formData.get("file") as unknown as File | null;

    if (!jobDescription || jobDescription.trim().length === 0) {
      logs.push("❌ [CRITICAL] Execution blocked: Missing Job Description.");
      return NextResponse.json({ error: "Job description is required.", logs }, { status: 400 });
    }

    let attachmentUrl = "";
    let attachmentText = "";

    // Save attachment if uploaded
    if (file && file.size > 0) {
      logs.push(`[SYSTEM] Received attachment: "${file.name}" (${(file.size / 1024).toFixed(1)} KB)`);
      
      if (file.size > MAX_FILE_SIZE) {
        logs.push(`❌ [CRITICAL] File exceeds size limit: ${file.size} bytes`);
        return NextResponse.json({ error: "Attachment exceeds 10MB limit.", logs }, { status: 400 });
      }

      try {
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        const uploadDir = path.join(process.cwd(), "public", "uploads", "freelance-attachments");
        await fs.mkdir(uploadDir, { recursive: true });
        
        const timestamp = Date.now();
        const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
        const fileName = `${timestamp}-${safeName}`;
        const filePath = path.join(uploadDir, fileName);
        
        await fs.writeFile(filePath, buffer);
        attachmentUrl = `/uploads/freelance-attachments/${fileName}`;
        logs.push(`[SYSTEM] Attachment saved to disk: ${attachmentUrl}`);

        // If it's a text file, let's extract content to help the AI understand the request better
        if (file.type === "text/plain" || file.name.endsWith(".txt")) {
          attachmentText = buffer.toString("utf8");
          logs.push(`[SYSTEM] Extracted text content from attachment (${attachmentText.length} chars).`);
        }
      } catch (fsError: any) {
        logs.push(`⚠️ [SYSTEM] Attachment file write bypassed: ${fsError.message || String(fsError)}`);
      }
    }

    // ── Phase 2: Knowledge Base Query ───────────────────────────────────────
    logs.push("[KNOWLEDGE BASE] Fetching references from PostgreSQL database...");
    
    // Fetch all user-defined knowledge snippets
    const kbEntries = await db.freelanceKnowledge.findMany({
      take: 10,
      orderBy: { createdAt: "desc" }
    });
    
    // Fetch won/successful past proposals to use as few-shot exemplars
    const successfulProposals = await db.freelanceProposal.findMany({
      where: { isSuccessful: true },
      take: 5,
      orderBy: { createdAt: "desc" }
    });

    logs.push(`[KNOWLEDGE BASE] Retrieved ${kbEntries.length} portfolio items and ${successfulProposals.length} winning bids for reference context.`);

    // Format Knowledge Base Context for the AI prompt
    let kbContext = "";
    if (kbEntries.length > 0) {
      kbContext += "\n--- RELEVANT PORTFOLIO & CASE STUDIES ---\n";
      kbEntries.forEach((entry: any, i: number) => {
        kbContext += `\n[Case Study #${i + 1}] Title: ${entry.title}\nCategory: ${entry.category}\nDetails: ${entry.content}\n`;
      });
    }
    if (successfulProposals.length > 0) {
      kbContext += "\n--- PAST WINNING PROPOSAL EXAMPLES ---\n";
      successfulProposals.forEach((prop: any, i: number) => {
        kbContext += `\n[Winning Proposal #${i + 1}] Job description: ${prop.jobDescription.substring(0, 150)}...\nWinning Bid: ${prop.optimizedProposal}\n`;
      });
    }

    // ── Phase 3: Dispatch to Gemini AI Pipeline ────────────────────────────
    logs.push("[AI PIPELINE] Dispatching requirements and context to Gemini AI engine...");

    const fullJobContext = `Job Description:
${jobDescription}
${attachmentText ? `\nAdditional Attachment Details:\n${attachmentText}` : ""}
Client Name: ${clientName}
Budget: ${budget}
Platform: ${platform}`;

    const prompt = `You are an elite, senior freelance consultant with 10+ years of experience bidding on tech platforms like Upwork, Freelancer.com, and Toptal.
Your task is to analyze the client's job description, query the workspace knowledge base, and write a high-scoring, personalized proposal that avoids low-quality automation flags.

--- CLIENT & JOB DETAIL ---
${fullJobContext}
--------------------------
${kbContext ? `\n--- WORKSPACE KNOWLEDGE BASE ---\n${kbContext}\n` : ""}

Conduct the following pipeline processes:
1. **Requirement Analyzer**: Extract the key technical requirements, client worries (pain points), proposed solution, and an opening hook.
2. **Proposal Generator**: Generate a highly personalized bid draft tailored exactly to this client's requirements, highlighting matching portfolio case studies from the Knowledge Base (if any).
3. **Proposal Optimizer**: Refine the proposal. It MUST sound human, conversational, and avoid AI jargon or templates. Focus on immediately providing value. The optimized proposal MUST be very concise, targeting under 100 words (max 120 words), making it extremely punchy and perfect for quick client reading.
4. **Proposal Score**: Evaluate the optimized proposal out of 100 based on Relevance, Lack of AI Clichés (Human tone), and Hook Strength.

You must respond with a raw JSON block ONLY, conforming exactly to this schema:
{
  "analysis": {
    "keyRequirements": ["extracted list of requirements"],
    "clientWorries": ["what keeps the client up at night concerning this project"],
    "techStack": ["technologies requested or suggested"],
    "hook": "punchy opening sentence hook"
  },
  "rawDraft": "initial detailed draft",
  "optimizedProposal": "final polished humanized bid under 100 words",
  "score": 95,
  "scoringBreakdown": {
    "relevance": 98,
    "humanTone": 95,
    "hookStrength": 92
  },
  "feedback": {
    "strengths": ["why this bid is likely to win"],
    "improvements": ["what the user could highlight to improve it further"]
  }
}

Do not wrap your response in markdown code blocks like \`\`\`json. Return only the raw JSON string. Ensure the "optimizedProposal" is under 100 words and sounds like a highly experienced human wrote it.`;

    let generatedText = "";
    try {
      generatedText = await googleAdapter.generateText(prompt, "gemini-2.5-flash");
      logs.push("[AI PIPELINE] Gemini analysis and generation completed.");
    } catch (aiErr: any) {
      logs.push(`❌ [AI PIPELINE] Gemini API failed: ${aiErr.message}`);
      return NextResponse.json({ error: `AI Engine failure: ${aiErr.message}`, logs }, { status: 500 });
    }

    // Response Parsing
    let resultJson: any = null;
    try {
      const cleanedText = generatedText.replace(/```json/g, "").replace(/```/g, "").trim();
      resultJson = JSON.parse(cleanedText);
      logs.push("[SYSTEM] JSON response validated and parsed successfully.");
    } catch (parseError: any) {
      logs.push(`❌ [SYSTEM] AI generated invalid JSON: ${parseError.message}`);
      // Fallback response structure
      resultJson = {
        analysis: {
          keyRequirements: ["Verify job details"],
          clientWorries: ["Generic proposal avoidance"],
          techStack: [],
          hook: "Let's connect regarding your requirements."
        },
        rawDraft: generatedText,
        optimizedProposal: generatedText.substring(0, 400),
        score: 70,
        scoringBreakdown: { relevance: 70, humanTone: 70, hookStrength: 70 },
        feedback: { strengths: ["Generated fallback text"], improvements: ["Verify API format"] }
      };
    }

    // ── Phase 4: Persist in PostgreSQL Database ─────────────────────────────
    logs.push("[DATABASE] Saving proposal record to PostgreSQL...");
    
    const attachmentsList = attachmentUrl ? [attachmentUrl] : [];
    
    const savedProposal = await db.freelanceProposal.create({
      data: {
        jobDescription,
        clientName,
        budget,
        platform,
        attachments: attachmentsList,
        proposalText: resultJson.rawDraft || "",
        optimizedProposal: resultJson.optimizedProposal || "",
        score: resultJson.score || 0,
        analysis: resultJson.analysis || {}
      }
    });

    logs.push(`✅ PIPELINE COMPLETE. Proposal #${savedProposal.id} successfully saved to database.`);

    return NextResponse.json({
      proposal: savedProposal,
      analysis: resultJson.analysis,
      scoringBreakdown: resultJson.scoringBreakdown,
      feedback: resultJson.feedback,
      logs
    });

  } catch (error: any) {
    console.error("[FREELANCE_OS_POST]", error);
    logs.push(`❌ [FATAL ERROR] System failure: ${error.message || String(error)}`);
    return NextResponse.json({ error: error.message || String(error), logs }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const session = await getSessionOrJwt(req);
    if (!session || session.user?.role !== "ADMIN") {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { id, clientName, budget, platform, optimizedProposal, isSuccessful } = await req.json();

    if (!id) {
      return NextResponse.json({ error: "Missing required field: id" }, { status: 400 });
    }

    const updatedProposal = await db.freelanceProposal.update({
      where: { id },
      data: {
        ...(clientName !== undefined && { clientName }),
        ...(budget !== undefined && { budget }),
        ...(platform !== undefined && { platform }),
        ...(optimizedProposal !== undefined && { optimizedProposal }),
        ...(isSuccessful !== undefined && { isSuccessful })
      }
    });

    return NextResponse.json(updatedProposal);
  } catch (error: any) {
    console.error("[FREELANCE_OS_PUT]", error);
    return NextResponse.json({ error: error.message || String(error) }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getSessionOrJwt(req);
    if (!session || session.user?.role !== "ADMIN") {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Missing ID parameter" }, { status: 400 });
    }

    await db.freelanceProposal.delete({
      where: { id }
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("[FREELANCE_OS_DELETE]", error);
    return NextResponse.json({ error: error.message || String(error) }, { status: 500 });
  }
}
