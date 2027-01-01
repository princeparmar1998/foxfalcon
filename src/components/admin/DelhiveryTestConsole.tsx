"use client";

import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Loader2, RefreshCw, Send, Activity, Search } from "lucide-react";
import { showToast } from "@/lib/toast";
import type { DelhiveryLogEntry } from "@/lib/delhivery-logs";

export function DelhiveryTestConsole() {
  const [pin, setPin] = useState("110001");
  const [pinResult, setPinResult] = useState<any>(null);
  const [pinBusy, setPinBusy] = useState(false);

  const [awb, setAwb] = useState("");
  const [whStatus, setWhStatus] = useState("In Transit");
  const [whLocation, setWhLocation] = useState("Ahmedabad Sortation Hub");
  const [whBusy, setWhBusy] = useState(false);
  const [whResult, setWhResult] = useState<any>(null);

  const [logs, setLogs] = useState<DelhiveryLogEntry[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  const fetchLogs = async () => {
    setLoadingLogs(true);
    try {
      const res = await fetch("/api/admin/delhivery-logs");
      if (res.ok) {
        const data = await res.json();
        setLogs(Array.isArray(data.logs) ? data.logs : []);
      }
    } catch {
      // ignore
    } finally {
      setLoadingLogs(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const handleTestPin = async () => {
    setPinBusy(true);
    setPinResult(null);
    try {
      const res = await fetch(`/api/shipping/delhivery/serviceability?pin=${encodeURIComponent(pin)}`);
      const json = await res.json();
      setPinResult({ status: res.status, body: json });
      if (res.ok) showToast.success(`Pincode ${pin} checked!`);
      else showToast.error(json?.error || "Pincode check failed");
      fetchLogs();
    } catch (e: any) {
      showToast.error(e?.message || "Failed to check pincode");
    } finally {
      setPinBusy(false);
    }
  };

  const handleSimulateWebhook = async () => {
    if (!awb.trim()) {
      showToast.error("Enter an AWB / Tracking ID (e.g. DLVDEMO...)");
      return;
    }
    setWhBusy(true);
    setWhResult(null);
    try {
      const res = await fetch("/api/shipping/delhivery/webhook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          Shipment: {
            AWB: awb.trim(),
            Status: {
              Status: whStatus,
              StatusLocation: whLocation || "Delhivery Hub",
              StatusDateTime: new Date().toISOString(),
              Instructions: `Simulated push webhook (${whStatus})`,
            },
          },
        }),
      });
      const json = await res.json();
      setWhResult({ status: res.status, body: json });
      if (res.ok && json.matched) {
        showToast.success(`Webhook updated order to ${json.status}!`);
      } else if (res.ok && !json.matched) {
        showToast.error("No order found with that AWB tracking ID.");
      } else {
        showToast.error(json?.error || "Webhook failed");
      }
      fetchLogs();
    } catch (e: any) {
      showToast.error(e?.message || "Webhook simulation failed");
    } finally {
      setWhBusy(false);
    }
  };

  return (
    <Card className="p-6 border-border bg-card space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-black flex items-center gap-2 text-sm uppercase tracking-wider text-foreground">
            <Activity className="w-4 h-4 text-primary" /> Delhivery API Test Console & Logs
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Inspect live API requests, simulate push webhooks, and test pincode checks right here.
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={fetchLogs} disabled={loadingLogs} className="h-8 text-xs font-bold">
          <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loadingLogs ? "animate-spin" : ""}`} />
          Refresh Logs
        </Button>
      </div>

      {/* 1. Pincode Tester */}
      <div className="space-y-2 p-4 rounded-xl bg-muted/20 border border-border">
        <div className="text-xs font-black uppercase tracking-wider text-foreground">
          1. Test Pincode Serviceability API
        </div>
        <div className="flex gap-2 max-w-sm">
          <Input
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="6-digit pincode (e.g. 110001)"
            className="h-9 font-mono text-xs bg-background"
          />
          <Button size="sm" onClick={handleTestPin} disabled={pinBusy} className="h-9 font-bold shrink-0">
            {pinBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" /> : <Search className="w-3.5 h-3.5 mr-1" />}
            Test Pin
          </Button>
        </div>
        {pinResult && (
          <pre className="mt-2 p-3 rounded-lg bg-zinc-950 text-emerald-400 text-[11px] font-mono overflow-x-auto">
            {`HTTP ${pinResult.status}\n${JSON.stringify(pinResult.body, null, 2)}`}
          </pre>
        )}
      </div>

      {/* 2. Webhook Simulator */}
      <div className="space-y-3 p-4 rounded-xl bg-muted/20 border border-border">
        <div className="text-xs font-black uppercase tracking-wider text-foreground">
          2. Simulate Delhivery Status Webhook (Updates /track-order Live)
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <Input
            value={awb}
            onChange={(e) => setAwb(e.target.value)}
            placeholder="AWB (e.g. DLVDEMO12345678)"
            className="h-9 font-mono text-xs bg-background"
          />
          <select
            value={whStatus}
            onChange={(e) => setWhStatus(e.target.value)}
            className="h-9 rounded-md border border-border bg-background px-2.5 text-xs font-semibold"
          >
            <option value="Picked Up">Picked Up</option>
            <option value="In Transit">In Transit</option>
            <option value="Dispatched">Out for Delivery (Dispatched)</option>
            <option value="Delivered">Delivered</option>
          </select>
          <Input
            value={whLocation}
            onChange={(e) => setWhLocation(e.target.value)}
            placeholder="Hub Location"
            className="h-9 text-xs bg-background"
          />
        </div>
        <Button size="sm" onClick={handleSimulateWebhook} disabled={whBusy} className="h-9 font-bold">
          {whBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> : <Send className="w-3.5 h-3.5 mr-1.5" />}
          Fire Test Webhook
        </Button>
        {whResult && (
          <pre className="mt-2 p-3 rounded-lg bg-zinc-950 text-sky-400 text-[11px] font-mono overflow-x-auto">
            {`HTTP ${whResult.status}\n${JSON.stringify(whResult.body, null, 2)}`}
          </pre>
        )}
      </div>

      {/* 3. Recent API Log Table */}
      <div className="space-y-2">
        <div className="text-xs font-black uppercase tracking-wider text-foreground">
          3. Recent Delhivery API & Webhook Logs ({logs.length})
        </div>
        {logs.length === 0 ? (
          <p className="text-xs text-muted-foreground py-4 text-center border border-dashed border-border rounded-xl">
            No API calls logged yet. Run a Pincode check, Book Auto AWB, or Webhook test above.
          </p>
        ) : (
          <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
            {logs.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg border border-border bg-muted/10 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Badge
                    variant="outline"
                    className={`text-[9px] font-black uppercase shrink-0 ${
                      log.status === "SUCCESS"
                        ? "border-emerald-500/40 text-emerald-500"
                        : "border-red-500/40 text-red-500"
                    }`}
                  >
                    {log.action}
                  </Badge>
                  <Badge variant="secondary" className="text-[9px] uppercase shrink-0">
                    {log.env}
                  </Badge>
                  <span className="font-mono font-bold text-foreground truncate">{log.ref}</span>
                  <span className="text-muted-foreground truncate hidden sm:inline">{log.summary}</span>
                </div>
                <span className="text-[10px] font-mono text-muted-foreground shrink-0">
                  {new Date(log.timestamp).toLocaleTimeString("en-IN")}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
