"use client";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useSession } from "next-auth/react";
import { Settings, ShieldAlert, Database, Globe, Bell, Palette, Save, AlertTriangle, CreditCard, CheckCircle2, Loader2, Copy, Truck } from "lucide-react";
import { useState, useEffect } from "react";
import { useTheme } from "next-themes";
import { showToast } from "@/lib/toast";
import { DelhiveryTestConsole } from "@/components/admin/DelhiveryTestConsole";

const Label = ({ children }: { children: React.ReactNode }) => (
  <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground block mb-2">{children}</label>
);

export default function AdminSettingsPage() {
  const { data: session } = useSession();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Razorpay & UPI Gateway state
  const [pgLoading, setPgLoading] = useState(true);
  const [pgSaving, setPgSaving] = useState(false);
  const [pgMode, setPgMode] = useState<"live" | "test" | "sandbox">("sandbox");
  const [pgKeyId, setPgKeyId] = useState("");
  const [pgKeySecret, setPgKeySecret] = useState("");
  const [pgSecretMasked, setPgSecretMasked] = useState("");
  const [pgWebhookSecret, setPgWebhookSecret] = useState("");
  const [pgWebhookMasked, setPgWebhookMasked] = useState("");
  const [pgUpiId, setPgUpiId] = useState("");

  // Delhivery One API state
  const [dlvLoading, setDlvLoading] = useState(true);
  const [dlvSaving, setDlvSaving] = useState(false);
  const [dlvConfigured, setDlvConfigured] = useState(false);
  const [dlvEnv, setDlvEnv] = useState<"demo" | "staging" | "production">("demo");
  const [dlvToken, setDlvToken] = useState("");
  const [dlvTokenMasked, setDlvTokenMasked] = useState("");
  const [dlvPickup, setDlvPickup] = useState("");
  const [dlvPhone, setDlvPhone] = useState("");

  useEffect(() => {
    setMounted(true);
    fetch("/api/admin/payment-settings")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setPgMode(data.mode || "sandbox");
          setPgKeyId(data.keyId || "");
          setPgSecretMasked(data.keySecretMasked || "");
          setPgWebhookMasked(data.webhookSecretMasked || "");
          setPgUpiId(data.upiId || "");
        }
      })
      .catch(() => {})
      .finally(() => setPgLoading(false));

    fetch("/api/admin/shipping-settings")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setDlvConfigured(Boolean(data.configured));
          setDlvEnv(
            data.env === "production"
              ? "production"
              : data.env === "staging"
                ? "staging"
                : "demo"
          );
          setDlvTokenMasked(data.tokenMasked || "");
          setDlvPickup(data.pickupLocation || "");
          setDlvPhone(data.defaultPhone || "");
        }
      })
      .catch(() => {})
      .finally(() => setDlvLoading(false));
  }, []);

  const handleSaveDelhiverySettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setDlvSaving(true);
    try {
      const res = await fetch("/api/admin/shipping-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiToken: dlvToken || undefined,
          pickupLocation: dlvPickup,
          env: dlvEnv,
          defaultPhone: dlvPhone,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to verify Delhivery token");
      }
      setDlvConfigured(Boolean(data.configured));
      setDlvEnv(data.env);
      setDlvTokenMasked(data.tokenMasked || "");
      setDlvToken("");
      showToast.success(`Delhivery (${data.env.toUpperCase()}) verified and active!`);
    } catch (err: any) {
      showToast.error(err?.message || "Failed to save Delhivery settings");
    } finally {
      setDlvSaving(false);
    }
  };

  const handleSavePaymentSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setPgSaving(true);
    try {
      const res = await fetch("/api/admin/payment-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          keyId: pgKeyId,
          keySecret: pgKeySecret || undefined,
          webhookSecret: pgWebhookSecret || undefined,
          upiId: pgUpiId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to save Razorpay keys");
      }
      setPgMode(data.mode || "sandbox");
      setPgSecretMasked(data.keySecretMasked || "");
      setPgWebhookMasked(data.webhookSecretMasked || "");
      setPgKeySecret("");
      setPgWebhookSecret("");
      showToast.success(
        data.configured
          ? `Razorpay (${data.mode.toUpperCase()}) verified and activated!`
          : "Payment settings saved"
      );
    } catch (err: any) {
      showToast.error(err?.message || "Failed to save Razorpay settings");
    } finally {
      setPgSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-black tracking-tighter">SETTINGS</h1>
        <p className="text-muted-foreground">Manage your store configuration and preferences.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">

          {/* Razorpay Payment Gateway Configuration */}
          <Card className="p-6 border-border bg-card">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
              <h3 className="font-black flex items-center gap-2 text-sm uppercase tracking-wider text-foreground">
                <CreditCard className="w-4 h-4 text-primary" /> Razorpay Payment Gateway
              </h3>
              {pgLoading ? (
                <Badge variant="outline" className="text-[10px]">Loading...</Badge>
              ) : pgMode === "live" ? (
                <Badge className="bg-emerald-500 text-black font-black text-[10px] uppercase tracking-wider gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Live Active
                </Badge>
              ) : pgMode === "test" ? (
                <Badge className="bg-amber-500 text-black font-black text-[10px] uppercase tracking-wider">
                  Test Mode Active
                </Badge>
              ) : (
                <Badge variant="outline" className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Demo Sandbox (Keys Required)
                </Badge>
              )}
            </div>

            <form onSubmit={handleSavePaymentSettings} className="space-y-4 max-w-lg">
              <div className="space-y-1">
                <Label>Razorpay Key ID</Label>
                <Input
                  value={pgKeyId}
                  onChange={(e) => setPgKeyId(e.target.value)}
                  placeholder="rzp_live_xxxxxxxxxxxx or rzp_test_xxxxxxxxxxxx"
                  className="bg-muted/30 border-border font-mono text-xs"
                />
              </div>

              <div className="space-y-1">
                <Label>Razorpay Key Secret</Label>
                <Input
                  type="password"
                  value={pgKeySecret}
                  onChange={(e) => setPgKeySecret(e.target.value)}
                  placeholder={pgSecretMasked ? `Saved (${pgSecretMasked}) — leave blank to keep` : "Paste Razorpay Key Secret"}
                  className="bg-muted/30 border-border font-mono text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label>Webhook Secret (Optional)</Label>
                  <Input
                    type="password"
                    value={pgWebhookSecret}
                    onChange={(e) => setPgWebhookSecret(e.target.value)}
                    placeholder={pgWebhookMasked ? `Saved (${pgWebhookMasked})` : "Webhook Secret"}
                    className="bg-muted/30 border-border font-mono text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label>Business UPI ID (0% MDR QR)</Label>
                  <Input
                    value={pgUpiId}
                    onChange={(e) => setPgUpiId(e.target.value)}
                    placeholder="yourname@okaxis"
                    className="bg-muted/30 border-border font-mono text-xs"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-muted/30 border border-border flex items-center justify-between gap-2 text-[11px]">
                <span className="font-mono text-muted-foreground truncate">
                  Webhook URL: <strong className="text-foreground">/api/payment/razorpay/webhook</strong>
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-7 px-2 text-[10px] font-bold shrink-0"
                  onClick={() => {
                    const url = `${window.location.origin}/api/payment/razorpay/webhook`;
                    navigator.clipboard?.writeText(url);
                    showToast.success("Webhook URL copied");
                  }}
                >
                  <Copy className="w-3 h-3 mr-1" /> Copy
                </Button>
              </div>

              <Button type="submit" disabled={pgSaving} className="bg-primary hover:bg-primary/90 font-bold gap-2 h-11 px-6 active-scale">
                {pgSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Verify & Activate Razorpay
              </Button>
            </form>
          </Card>

          {/* Delhivery One Courier API Configuration */}
          <Card className="p-6 border-border bg-card">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
              <h3 className="font-black flex items-center gap-2 text-sm uppercase tracking-wider text-foreground">
                <Truck className="w-4 h-4 text-primary" /> Delhivery One Shipping API
              </h3>
              {dlvLoading ? (
                <Badge variant="outline" className="text-[10px]">Loading...</Badge>
              ) : dlvConfigured ? (
                <Badge
                  className={
                    dlvEnv === "production"
                      ? "bg-emerald-500 text-black font-black text-[10px] uppercase tracking-wider gap-1"
                      : "bg-amber-500 text-black font-black text-[10px] uppercase tracking-wider gap-1"
                  }
                >
                  <CheckCircle2 className="w-3 h-3" />
                  {dlvEnv === "production"
                    ? "Live Active"
                    : dlvEnv === "staging"
                      ? "Staging Active"
                      : "Demo Mode Active"}
                </Badge>
              ) : (
                <Badge variant="outline" className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Token Required
                </Badge>
              )}
            </div>

            <form onSubmit={handleSaveDelhiverySettings} className="space-y-4 max-w-lg">
              <div className="space-y-1">
                <Label>Delhivery API Token</Label>
                <Input
                  type="password"
                  value={dlvToken}
                  onChange={(e) => setDlvToken(e.target.value)}
                  placeholder={dlvTokenMasked ? `Saved (${dlvTokenMasked}) — leave blank to keep` : "Paste token from Delhivery One -> API Setup"}
                  className="bg-muted/30 border-border font-mono text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label>Pickup Warehouse Name</Label>
                  <Input
                    value={dlvPickup}
                    onChange={(e) => setDlvPickup(e.target.value)}
                    placeholder="Exact warehouse name in Delhivery"
                    className="bg-muted/30 border-border text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label>Environment</Label>
                  <select
                    value={dlvEnv}
                    onChange={(e) => setDlvEnv(e.target.value as "demo" | "staging" | "production")}
                    className="w-full h-10 rounded-md border border-border bg-muted/30 px-3 text-xs font-semibold"
                  >
                    <option value="demo">Demo (Safe Simulation — No Real Pickup)</option>
                    <option value="staging">Staging (Test Server)</option>
                    <option value="production">Production (Live Real Pickup)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <Label>Fallback Customer Phone (10 digits)</Label>
                <Input
                  value={dlvPhone}
                  onChange={(e) => setDlvPhone(e.target.value)}
                  placeholder="9999999999"
                  className="bg-muted/30 border-border font-mono text-xs"
                />
              </div>

              <div className="p-3 rounded-xl bg-muted/30 border border-border flex items-center justify-between gap-2 text-[11px]">
                <span className="font-mono text-muted-foreground truncate">
                  Webhook URL: <strong className="text-foreground">/api/shipping/delhivery/webhook</strong>
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-7 px-2 text-[10px] font-bold shrink-0"
                  onClick={() => {
                    const url = `${window.location.origin}/api/shipping/delhivery/webhook`;
                    navigator.clipboard?.writeText(url);
                    showToast.success("Delhivery Webhook URL copied");
                  }}
                >
                  <Copy className="w-3 h-3 mr-1" /> Copy
                </Button>
              </div>

              <Button type="submit" disabled={dlvSaving} className="bg-primary hover:bg-primary/90 font-bold gap-2 h-11 px-6 active-scale">
                {dlvSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Verify & Activate Delhivery
              </Button>
            </form>
          </Card>

          <DelhiveryTestConsole />

          {/* Store Info */}
          <Card className="p-6 border-border bg-card">
            <h3 className="font-black flex items-center gap-2 mb-6 text-sm uppercase tracking-wider text-foreground">
              <Globe className="w-4 h-4 text-primary" /> Store Information
            </h3>
            <div className="space-y-5 max-w-md">
              <div className="space-y-1">
                <Label>Store Name</Label>
                <Input defaultValue="Knightos" className="bg-muted/30 border-border" />
              </div>
              <div className="space-y-1">
                <Label>Store URL</Label>
                <Input defaultValue={process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"} disabled className="bg-muted/50 border-border text-muted-foreground font-mono text-xs cursor-not-allowed" />
              </div>
              <div className="space-y-1">
                <Label>Support Email</Label>
                <Input defaultValue="support@knightos.com" className="bg-muted/30 border-border" />
              </div>
              <Button className="bg-primary hover:bg-primary/90 font-bold gap-2 h-11 px-6 active-scale">
                <Save className="w-4 h-4" /> Save Changes
              </Button>
            </div>
          </Card>

          {/* Notification Settings */}
          <Card className="p-6 border-border bg-card">
            <h3 className="font-black flex items-center gap-2 mb-6 text-sm uppercase tracking-wider text-foreground">
              <Bell className="w-4 h-4 text-primary" /> Notification Preferences
            </h3>
            <div className="space-y-4">
              {[
                { label: "New Order Notifications", desc: "Get notified when a new order is placed" },
                { label: "Low Stock Alerts", desc: "Alert when product inventory drops below 10" },
                { label: "Customer Sign-up Alerts", desc: "Notify on new user registrations" },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between p-4 rounded-xl bg-muted/10 border border-border/80 hover:border-primary/20 transition-all duration-300">
                  <div>
                    <p className="font-bold text-sm text-foreground">{item.label}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{item.desc}</p>
                  </div>
                  <div className="relative flex items-center">
                    <input type="checkbox" defaultChecked className="w-4 h-4 accent-primary cursor-pointer" />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Appearance */}
          <Card className="p-6 border-border bg-card">
            <h3 className="font-black flex items-center gap-2 mb-6 text-sm uppercase tracking-wider text-foreground">
              <Palette className="w-4 h-4 text-primary" /> Appearance
            </h3>
            <div className="space-y-4">
              <div className="space-y-1">
                <Label>Theme</Label>
                <div className="flex gap-2 bg-muted/30 p-1 rounded-xl border border-border w-fit">
                  {["dark", "light", "system"].map((t) => {
                    const isActive = mounted && theme === t;
                    return (
                      <button
                        key={t}
                        onClick={() => setTheme(t)}
                        className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-all duration-300 ${
                          isActive
                            ? "bg-primary text-primary-foreground shadow-lg"
                            : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
                        }`}
                      >
                        {t}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          {/* Admin Profile */}
          <Card className="p-6 border-border bg-card">
            <h3 className="font-black flex items-center gap-2 mb-6 text-sm uppercase tracking-wider text-foreground">
              <Settings className="w-4 h-4 text-primary" /> Admin Profile
            </h3>
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-muted/30 border border-border">
                <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-black">
                  {session?.user?.name?.[0]?.toUpperCase() || "A"}
                </div>
                <div>
                  <p className="font-bold text-sm text-foreground">{session?.user?.name || "Admin"}</p>
                  <p className="text-xs text-muted-foreground">{session?.user?.email}</p>
                </div>
              </div>
              <Badge variant="outline" className="border-primary/20 bg-primary/5 text-primary text-[10px] font-black uppercase tracking-widest gap-1 px-2.5 py-1">
                <ShieldAlert className="w-3.5 h-3.5" /> Admin Access
              </Badge>
            </div>
          </Card>

          {/* System Engine Status */}
          <Card className="p-6 border-border bg-card">
            <h3 className="font-black flex items-center gap-2 mb-4 text-sm uppercase tracking-wider text-foreground">
              <Database className="w-4 h-4 text-primary" /> System Engine
            </h3>
            <div className="space-y-3.5 text-sm">
              <div className="flex justify-between items-center border-b border-border/40 pb-2">
                <span className="text-xs text-muted-foreground font-bold uppercase tracking-wider">Provider</span>
                <Badge variant="outline" className="text-[10px] font-black border-green-500/20 bg-green-500/5 text-green-500 font-mono">PostgreSQL</Badge>
              </div>
              <div className="flex justify-between items-center border-b border-border/40 pb-2">
                <span className="text-xs text-muted-foreground font-bold uppercase tracking-wider">ORM</span>
                <span className="font-bold text-xs font-mono">Prisma 7</span>
              </div>
              <div className="flex justify-between items-center border-b border-border/40 pb-2">
                <span className="text-xs text-muted-foreground font-bold uppercase tracking-wider">Status</span>
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  <span className="font-bold text-green-500 text-xs font-mono uppercase tracking-wider">Connected</span>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-muted-foreground font-bold uppercase tracking-wider">Host</span>
                <span className="font-bold text-xs font-mono">Neon (Serverless)</span>
              </div>
            </div>
          </Card>

          {/* Danger Zone */}
          <Card className="p-6 border-destructive/20 bg-destructive/5 hover:border-destructive/30 transition-all duration-300">
            <h3 className="font-black text-destructive flex items-center gap-2 mb-4 text-sm uppercase tracking-wider">
              <AlertTriangle className="w-4 h-4" /> Danger Zone
            </h3>
            <p className="text-xs text-muted-foreground mb-4 leading-relaxed">These actions are irreversible and will wipe settings or metadata. Proceed with caution.</p>
            <Button variant="outline" className="w-full border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground font-bold transition-all" disabled>
              Clear All Orders
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}
