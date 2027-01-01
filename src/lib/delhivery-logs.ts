import fs from "fs";
import path from "path";

const LOGS_FILE = path.join(process.cwd(), ".shipping-logs.json");

export interface DelhiveryLogEntry {
  id: string;
  action: "SERVICEABILITY" | "BOOK_AWB" | "SYNC_TRACK" | "WEBHOOK";
  env: string;
  status: "SUCCESS" | "ERROR";
  ref: string;
  summary: string;
  timestamp: string;
}

export function getDelhiveryLogs(): DelhiveryLogEntry[] {
  try {
    if (!fs.existsSync(LOGS_FILE)) return [];
    const parsed = JSON.parse(fs.readFileSync(LOGS_FILE, "utf8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function recordDelhiveryLog(
  entry: Omit<DelhiveryLogEntry, "id" | "timestamp">
): void {
  try {
    const existing = getDelhiveryLogs();
    const next: DelhiveryLogEntry[] = [
      {
        ...entry,
        id: `dlog_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
      },
      ...existing,
    ].slice(0, 30);
    fs.writeFileSync(LOGS_FILE, JSON.stringify(next, null, 2), "utf8");
  } catch {
    // Non-fatal logging failure
  }
}
