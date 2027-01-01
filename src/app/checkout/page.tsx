"use client";

import { useCart } from "@/hooks/use-cart";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { CreditCard, Truck, ShieldCheck, ArrowRight, Loader2, MapPin, ChevronDown, Plus, BadgePercent, Sparkles, QrCode, Smartphone, CheckCircle2, Zap } from "lucide-react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import Image from "next/image";
import { showToast } from "@/lib/toast";
import { userApi, checkoutApi } from "@/lib/api";
import { calculateOrderTotals, PRICING_RULES, type CheckoutPaymentMethod } from "@/lib/pricing";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

function ConfettiEmitter() {
  const [particles, setParticles] = useState<any[]>([]);

  useEffect(() => {
    const colors = ["#f97316", "#3b82f6", "#22c55e", "#eab308", "#ec4899", "#a855f7"];
    
    const spawnBatch = (batchId: number) => {
      const newBatch = Array.from({ length: 45 }).map((_, i) => ({
        id: `${batchId}-${i}`,
        x: Math.random() * 80 - 40,
        y: Math.random() * 80 - 40,
        angle: Math.random() * 360,
        speed: 12 + Math.random() * 25,
        rotation: Math.random() * 720,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: 5 + Math.random() * 8,
        shape: Math.random() > 0.5 ? "circle" : "square",
        duration: 1.8 + Math.random() * 2.5,
      }));
      setParticles((prev) => [...prev, ...newBatch]);
    };

    // Spawn 3 waves of confetti for a continuous celebration effect
    spawnBatch(0);
    const t1 = setTimeout(() => spawnBatch(1), 500);
    const t2 = setTimeout(() => spawnBatch(2), 1200);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-50">
      {particles.map((p) => {
        const rad = (p.angle * Math.PI) / 180;
        const targetX = Math.cos(rad) * p.speed * 15 + p.x;
        const targetY = Math.sin(rad) * p.speed * 15 - 200 + p.y;
        
        return (
          <motion.div
            key={p.id}
            initial={{ x: "50vw", y: "50vh", scale: 0, rotate: 0, opacity: 1 }}
            animate={{
              x: `calc(50vw + ${targetX}px)`,
              y: `calc(50vh + ${targetY}px)`,
              scale: [0, 1.2, 1, 0.6, 0],
              rotate: p.rotation,
              opacity: [1, 1, 0.8, 0],
            }}
            transition={{ duration: p.duration, ease: "easeOut" }}
            style={{
              position: "absolute",
              width: p.size,
              height: p.size,
              backgroundColor: p.color,
              borderRadius: p.shape === "circle" ? "50%" : "2px",
            }}
          />
        );
      })}
    </div>
  );
}

const Separator = ({ className }: { className?: string }) => (
  <div className={cn("h-px w-full bg-border", className)} />
);

declare global {
  interface Window {
    Razorpay?: any;
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window !== "undefined" && window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutPage() {
  const { items, clearCart } = useCart();
  const [loading, setLoading] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [confirmedOrderId, setConfirmedOrderId] = useState<string | null>(null);
  const router = useRouter();
  const { data: session } = useSession();

  // Saved addresses
  const [addresses, setAddresses] = useState<any[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const [useNewAddress, setUseNewAddress] = useState(false);

  // New address form
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [street, setStreet] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [country, setCountry] = useState("India");
  const [saveAddress, setSaveAddress] = useState(true);

  // Payment Options (Razorpay Primary Gateway, Instant UPI QR 0% Fee, COD)
  const [paymentMethod, setPaymentMethod] = useState<CheckoutPaymentMethod>("RAZORPAY");
  const [upiTransactionId, setUpiTransactionId] = useState("");
  const [paymentConfig, setPaymentConfig] = useState<{
    razorpayConfigured: boolean;
    mode: "live" | "test" | "sandbox";
    upiId: string;
  }>({
    razorpayConfigured: false,
    mode: "sandbox",
    upiId: process.env.NEXT_PUBLIC_UPI_ID || "7554908899@upi",
  });

  useEffect(() => {
    fetch("/api/payment/config")
      .then((r) => (r.ok ? r.json() : null))
      .then((cfg) => {
        if (cfg) setPaymentConfig(cfg);
      })
      .catch(() => {});
  }, []);

  const [loyaltyData, setLoyaltyData] = useState<any>(null);
  const [applyLoyaltyDiscount, setApplyLoyaltyDiscount] = useState(false);

  useEffect(() => {
    if (!session) return;
    const loadLoyalty = async () => {
      try {
        const data = await userApi.getLoyalty();
        setLoyaltyData(data);
        if (data?.isRewardReady) {
          setApplyLoyaltyDiscount(true);
        }
      } catch (err) {
        console.error("Failed to load loyalty status", err);
      }
    };
    loadLoyalty();
  }, [session]);

  const rawSubtotal = items.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const {
    subtotal,
    shipping,
    codFee,
    upiDiscount,
    loyaltyDiscount,
    total,
    payableNow,
    codBalance,
  } = calculateOrderTotals({
    subtotal: rawSubtotal,
    paymentMethod,
    loyaltyReady: Boolean(loyaltyData?.isRewardReady),
    applyLoyaltyDiscount,
  });
  const businessUpiId = paymentConfig.upiId;

  // Load user's saved addresses
  useEffect(() => {
    if (!session) return;
    const load = async () => {
      try {
        setLoadingAddresses(true);
        const data = await userApi.getAddresses();
        setAddresses(data);
        const def = data.find((a: any) => a.isDefault) || data[0];
        if (def) {
          setSelectedAddressId(def.id);
          setUseNewAddress(false);
        } else {
          setUseNewAddress(true);
        }
      } catch (_) {
        setUseNewAddress(true);
      } finally {
        setLoadingAddresses(false);
      }
    };
    load();
  }, [session]);

  const onCheckout = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!session) {
      showToast.error("Please log in to checkout.");
      router.push("/login");
      return;
    }

    setLoading(true);

    try {
      let addressId = selectedAddressId;

      // If using a new address form, create address first
      if (useNewAddress || !addressId) {
        if (!street || !city || !state || !postalCode) {
          showToast.error("Please fill in all address fields.");
          setLoading(false);
          return;
        }

        const fullName = `${firstName} ${lastName}`.trim();
        const saved = await userApi.createAddress({
          street: `${fullName ? fullName + ", " : ""}${street}`,
          city,
          state,
          postalCode,
          country,
          isDefault: addresses.length === 0 || saveAddress,
        });
        addressId = saved.id;
      }

      if (paymentMethod === "UPI_QR") {
        const cleanUtr = upiTransactionId.trim();
        if (cleanUtr.length < 8 || !/^[A-Za-z0-9_-]{8,40}$/.test(cleanUtr)) {
          showToast.error("Please enter your 12-digit UPI Transaction / UTR ID after paying.");
          setLoading(false);
          return;
        }
      }

      let razorpayPayment: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      } | null = null;

      // If Razorpay or Partial COD is selected, initiate authoritative server-priced Razorpay order & popup
      if (paymentMethod === "RAZORPAY" || paymentMethod === "PARTIAL_COD") {
        const rzpRes = await fetch("/api/payment/razorpay", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items, applyLoyaltyDiscount, paymentMethod }),
        });
        if (!rzpRes.ok) {
          const errBody = await rzpRes.json().catch(() => null);
          throw new Error(errBody?.error || "Failed to create Razorpay order");
        }
        const rzpOrder = await rzpRes.json();

        if (rzpOrder.isSandbox) {
          showToast.success("Razorpay Test Mode: Simulated online payment approved!");
        } else {
          const loaded = await loadRazorpayScript();
          if (!loaded || !window.Razorpay) {
            throw new Error("Unable to load Razorpay Checkout SDK");
          }

          razorpayPayment = await new Promise((resolve, reject) => {
            const rzp = new window.Razorpay({
              key: rzpOrder.keyId,
              amount: rzpOrder.amount,
              currency: rzpOrder.currency || "INR",
              name: "Knightos Store",
              description:
                paymentMethod === "PARTIAL_COD"
                  ? `Partial COD Advance (Balance ₹${codBalance.toFixed(2)} on delivery)`
                  : "Order Payment",
              order_id: rzpOrder.orderId,
              prefill: {
                name: session.user?.name || `${firstName} ${lastName}`.trim(),
                email: session.user?.email || "",
              },
              theme: { color: "#FF8000" },
              handler: async (response: {
                razorpay_order_id: string;
                razorpay_payment_id: string;
                razorpay_signature: string;
              }) => {
                try {
                  const verifyRes = await fetch("/api/payment/verify", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      razorpay_order_id: response.razorpay_order_id,
                      razorpay_payment_id: response.razorpay_payment_id,
                      razorpay_signature: response.razorpay_signature,
                      isSandbox: false,
                    }),
                  });
                  if (!verifyRes.ok) {
                    reject(new Error("Payment signature verification failed"));
                    return;
                  }
                  const verified = await verifyRes.json();
                  if (!verified?.verified) {
                    reject(new Error("Payment verification failed"));
                    return;
                  }
                  resolve(response);
                } catch (err) {
                  reject(err);
                }
              },
              modal: {
                ondismiss: () => reject(new Error("Payment cancelled by user")),
              },
            });

            rzp.on("payment.failed", (err: any) => {
              reject(new Error(err?.error?.description || "Payment failed"));
            });
            rzp.open();
          });
        }
      }

      const data = await checkoutApi.createSession({ 
        items, 
        addressId,
        paymentMethod,
        upiTransactionId: paymentMethod === "UPI_QR" ? upiTransactionId.trim() : null,
        applyLoyaltyDiscount,
        razorpayPayment,
      });

      if (data.success) {
        setConfirmedOrderId(data.orderId || null);
        setShowCelebration(true);
        clearCart();
      } else {
        throw new Error(data?.error || "Checkout session failed");
      }
    } catch (error: any) {
      const serverMsg = error?.response?.data?.error;
      showToast.error(serverMsg || error?.message || "Something went wrong with checkout. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (items.length === 0 && !showCelebration) {
      router.push("/cart");
    }
  }, [items, router, showCelebration]);

  if (items.length === 0 && !showCelebration) {
    return null;
  }

  const selectedAddress = addresses.find(a => a.id === selectedAddressId);

  return (
    <div className="container px-6 mx-auto pt-32 pb-20 max-w-6xl text-foreground bg-background">
      <h1 className="text-5xl font-black tracking-tighter mb-12 uppercase">CHECKOUT</h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* Shipping & Payment Form */}
        <form onSubmit={onCheckout} className="lg:col-span-7 space-y-8">
          
          {/* Shipping Address Section */}
          <div className="space-y-6">
            <h3 className="text-xl font-black uppercase tracking-wider text-foreground flex items-center gap-2">
              <Truck className="w-5 h-5 text-primary" /> Shipping Address
            </h3>

            {!session ? (
              <div className="p-4 rounded-xl border border-border bg-muted/20 text-center">
                <p className="text-sm text-muted-foreground mb-3">You need to be logged in to checkout.</p>
                <Button asChild className="bg-primary font-bold">
                  <Link href="/login">Login to Continue</Link>
                </Button>
              </div>
            ) : loadingAddresses ? (
              <div className="flex items-center gap-3 text-muted-foreground p-4">
                <Loader2 className="w-5 h-5 animate-spin text-primary" />
                <span className="font-bold text-sm">Loading saved addresses...</span>
              </div>
            ) : addresses.length > 0 && !useNewAddress ? (
              <div className="space-y-4">
                {/* Saved Address Selector */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" className="w-full h-auto py-4 px-4 justify-between border border-border bg-muted/20 font-medium text-left rounded-xl active-scale">
                      <div className="flex items-start gap-3">
                        <MapPin className="w-4.5 h-4.5 text-primary mt-0.5 shrink-0" />
                        <div>
                          <p className="font-bold text-sm text-foreground">{selectedAddress?.street}</p>
                          <p className="text-xs text-muted-foreground">
                            {selectedAddress?.city}, {selectedAddress?.state} {selectedAddress?.postalCode}, {selectedAddress?.country}
                          </p>
                        </div>
                      </div>
                      <ChevronDown className="w-4 h-4 shrink-0 text-muted-foreground" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-full min-w-[320px] bg-card border-border">
                    {addresses.map(addr => (
                      <DropdownMenuItem
                        key={addr.id}
                        onClick={() => setSelectedAddressId(addr.id)}
                        className="font-medium py-3 cursor-pointer"
                      >
                        <div>
                          <p className="font-bold text-sm text-foreground">{addr.street}</p>
                          <p className="text-xs text-muted-foreground">{addr.city}, {addr.state} {addr.postalCode}</p>
                        </div>
                        {addr.isDefault && <span className="ml-auto text-[10px] text-primary font-black uppercase tracking-wider px-2 py-0.5 border border-primary/20 bg-primary/5 rounded">Default</span>}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
                
                <Button
                  type="button"
                  variant="ghost"
                  className="text-primary hover:text-primary/90 hover:bg-primary/5 font-bold text-sm gap-2"
                  onClick={() => setUseNewAddress(true)}
                >
                  <Plus className="w-4.5 h-4.5" /> Use a different address
                </Button>
              </div>
            ) : (
              /* New Address Form */
              <div className="space-y-4">
                {addresses.length > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    className="text-primary font-bold text-sm gap-2 -mt-2 hover:bg-primary/5"
                    onClick={() => setUseNewAddress(false)}
                  >
                    ← Use saved address
                  </Button>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="firstName" className="text-xs font-black uppercase tracking-widest text-muted-foreground">First Name</Label>
                    <Input id="firstName" placeholder="John" value={firstName} onChange={e => setFirstName(e.target.value)} required className="bg-muted/30 border-border rounded-xl" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastName" className="text-xs font-black uppercase tracking-widest text-muted-foreground">Last Name</Label>
                    <Input id="lastName" placeholder="Doe" value={lastName} onChange={e => setLastName(e.target.value)} className="bg-muted/30 border-border rounded-xl" />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="address" className="text-xs font-black uppercase tracking-widest text-muted-foreground">Street Address</Label>
                  <Input id="address" placeholder="123 Street Name" value={street} onChange={e => setStreet(e.target.value)} required className="bg-muted/30 border-border rounded-xl" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="city" className="text-xs font-black uppercase tracking-widest text-muted-foreground">City</Label>
                    <Input id="city" placeholder="City" value={city} onChange={e => setCity(e.target.value)} required className="bg-muted/30 border-border rounded-xl" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="state" className="text-xs font-black uppercase tracking-widest text-muted-foreground">State</Label>
                    <Input id="state" placeholder="State" value={state} onChange={e => setState(e.target.value)} required className="bg-muted/30 border-border rounded-xl" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="postalCode" className="text-xs font-black uppercase tracking-widest text-muted-foreground">Postal Code</Label>
                    <Input id="postalCode" placeholder="000000" value={postalCode} onChange={e => setPostalCode(e.target.value)} required className="bg-muted/30 border-border rounded-xl" />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="country" className="text-xs font-black uppercase tracking-widest text-muted-foreground">Country</Label>
                  <Input id="country" placeholder="India" value={country} onChange={e => setCountry(e.target.value)} required className="bg-muted/30 border-border rounded-xl" />
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="saveAddress"
                    checked={saveAddress}
                    onChange={e => setSaveAddress(e.target.checked)}
                    className="w-4 h-4 accent-primary cursor-pointer"
                  />
                  <label htmlFor="saveAddress" className="text-xs font-bold cursor-pointer text-muted-foreground select-none">Save this address for future orders</label>
                </div>
              </div>
            )}
          </div>

          <Separator className="bg-border/60" />

          {/* Payment Method Selector */}
          <div className="space-y-6">
            <h3 className="text-xl font-black uppercase tracking-wider text-foreground flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-primary" /> Payment Method
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Option 1: Razorpay Gateway (Recommended) */}
              <button
                type="button"
                onClick={() => setPaymentMethod("RAZORPAY")}
                className={cn(
                  "p-5 rounded-2xl border-2 flex flex-col items-start text-left gap-2 transition-all duration-300 active-scale relative overflow-hidden",
                  paymentMethod === "RAZORPAY" 
                    ? "border-primary bg-primary/5 shadow-lg ring-1 ring-primary/30" 
                    : "border-border hover:border-primary/40"
                )}
              >
                <div className="absolute top-2 right-2 bg-primary/15 text-primary border border-primary/30 text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full">
                  RECOMMENDED
                </div>
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary mt-1">
                  <CreditCard className="w-4.5 h-4.5" />
                </div>
                <div>
                  <p className="font-sans font-black text-xs uppercase tracking-widest text-foreground">Razorpay Online</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">UPI, Cards, Netbanking & Wallets</p>
                </div>
              </button>

              {/* Option 2: Instant UPI QR (0% Fee) */}
              <button
                type="button"
                onClick={() => setPaymentMethod("UPI_QR")}
                className={cn(
                  "p-5 rounded-2xl border-2 flex flex-col items-start text-left gap-2 transition-all duration-300 active-scale relative overflow-hidden",
                  paymentMethod === "UPI_QR" 
                    ? "border-primary bg-primary/5 shadow-lg ring-1 ring-primary/30" 
                    : "border-border hover:border-primary/40"
                )}
              >
                <div className="absolute top-2 right-2 bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full">
                  0% FEE + 2% OFF
                </div>
                <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-500 mt-1">
                  <QrCode className="w-4.5 h-4.5" />
                </div>
                <div>
                  <p className="font-sans font-black text-xs uppercase tracking-widest text-foreground">Instant UPI QR</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">2% Prepaid Discount above ₹499</p>
                </div>
              </button>

              {/* Option 3: Partial COD (₹99 Advance via Razorpay, Balance on Delivery) — sole COD option to prevent RTO */}
              <button
                type="button"
                disabled={rawSubtotal <= PRICING_RULES.PARTIAL_COD_ADVANCE_AMOUNT}
                onClick={() => setPaymentMethod("PARTIAL_COD")}
                className={cn(
                  "p-5 rounded-2xl border-2 flex flex-col items-start text-left gap-2 transition-all duration-300 active-scale relative overflow-hidden disabled:opacity-50 disabled:cursor-not-allowed",
                  paymentMethod === "PARTIAL_COD"
                    ? "border-primary bg-primary/5 shadow-lg ring-1 ring-primary/30"
                    : "border-border hover:border-primary/40"
                )}
              >
                <div className="absolute top-2 right-2 bg-amber-500/15 text-amber-500 border border-amber-500/30 text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full">
                  ₹0 COD FEE
                </div>
                <div className="w-8 h-8 rounded-full bg-amber-500/10 flex items-center justify-center text-amber-500 mt-1">
                  <ShieldCheck className="w-4.5 h-4.5" />
                </div>
                <div>
                  <p className="font-sans font-black text-xs uppercase tracking-widest text-foreground">
                    Partial COD
                  </p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    Pay ₹{PRICING_RULES.PARTIAL_COD_ADVANCE_AMOUNT} now, rest on delivery
                  </p>
                </div>
              </button>
            </div>

            {/* Instant 0% Fee UPI QR Payment Block */}
            {paymentMethod === "UPI_QR" && (
              <div className="p-6 rounded-2xl border border-emerald-500/30 bg-emerald-950/10 space-y-6 shadow-xl relative overflow-hidden">
                <div className="flex items-center justify-between border-b border-emerald-500/20 pb-4">
                  <div className="space-y-1">
                    <span className="text-[9px] font-black uppercase tracking-widest text-emerald-500 flex items-center gap-1.5 font-mono">
                      <Zap className="w-3.5 h-3.5 fill-emerald-500" /> 0% MDR FEE GUARANTEE
                    </span>
                    <h4 className="text-lg font-black uppercase tracking-tight text-foreground">Scan & Pay via UPI QR</h4>
                  </div>
                  <Badge className="bg-emerald-500 text-black font-black text-[9px] uppercase tracking-wider px-2.5 py-1">
                    {upiDiscount > 0 ? `Saved ₹${upiDiscount} (2% Off)` : "₹0 Gateway Fees"}
                  </Badge>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                  {/* Dynamic QR Code Display */}
                  <div className="flex flex-col items-center justify-center p-4 bg-white rounded-2xl shadow-lg border border-emerald-500/20 text-center space-y-2 max-w-[240px] mx-auto">
                    <img 
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(`upi://pay?pa=${businessUpiId}&pn=Knightos%20Store&am=${total.toFixed(2)}&cu=INR&tn=Knightos%20Order`)}`}
                      alt="Knightos Instant UPI QR Code"
                      className="w-44 h-44 object-contain rounded-lg"
                    />
                    <div className="text-[10px] font-mono font-black text-slate-800 tracking-wider uppercase">
                      SCAN & PAY ₹{total.toFixed(2)}
                    </div>
                  </div>

                  {/* UPI Apps Launcher & Reference Input */}
                  <div className="space-y-4 font-sans">
                    <div className="space-y-2">
                      <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Pay Directly With Your App:</p>
                      <div className="grid grid-cols-2 gap-2">
                        <a 
                          href={`upi://pay?pa=${businessUpiId}&pn=Knightos%20Store&am=${total.toFixed(2)}&cu=INR&tn=Knightos%20Order`}
                          className="flex items-center justify-center gap-2 p-2.5 rounded-xl bg-card border border-border hover:border-emerald-500/50 text-xs font-bold transition-all hover:scale-105 active-scale"
                        >
                          <Smartphone className="w-3.5 h-3.5 text-emerald-500" /> Google Pay
                        </a>
                        <a 
                          href={`upi://pay?pa=${businessUpiId}&pn=Knightos%20Store&am=${total.toFixed(2)}&cu=INR&tn=Knightos%20Order`}
                          className="flex items-center justify-center gap-2 p-2.5 rounded-xl bg-card border border-border hover:border-emerald-500/50 text-xs font-bold transition-all hover:scale-105 active-scale"
                        >
                          <Smartphone className="w-3.5 h-3.5 text-purple-500" /> PhonePe
                        </a>
                        <a 
                          href={`upi://pay?pa=${businessUpiId}&pn=Knightos%20Store&am=${total.toFixed(2)}&cu=INR&tn=Knightos%20Order`}
                          className="flex items-center justify-center gap-2 p-2.5 rounded-xl bg-card border border-border hover:border-emerald-500/50 text-xs font-bold transition-all hover:scale-105 active-scale"
                        >
                          <Smartphone className="w-3.5 h-3.5 text-blue-500" /> Paytm
                        </a>
                        <a 
                          href={`upi://pay?pa=${businessUpiId}&pn=Knightos%20Store&am=${total.toFixed(2)}&cu=INR&tn=Knightos%20Order`}
                          className="flex items-center justify-center gap-2 p-2.5 rounded-xl bg-card border border-border hover:border-emerald-500/50 text-xs font-bold transition-all hover:scale-105 active-scale"
                        >
                          <Smartphone className="w-3.5 h-3.5 text-orange-500" /> BHIM UPI
                        </a>
                      </div>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-border/40">
                      <Label htmlFor="upiTransactionId" className="text-xs font-black uppercase tracking-widest text-muted-foreground">
                        UPI Reference / UTR No. (Required)
                      </Label>
                      <Input
                        id="upiTransactionId"
                        required={paymentMethod === "UPI_QR"}
                        minLength={8}
                        placeholder="Enter 12-digit UTR (e.g. 423456789012)"
                        value={upiTransactionId}
                        onChange={(e) => setUpiTransactionId(e.target.value)}
                        className="bg-background/80 border-border h-11 focus-visible:ring-emerald-500/40 rounded-xl font-mono text-xs"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Partial COD Explanation Card */}
            {paymentMethod === "PARTIAL_COD" && (
              <div className="p-6 rounded-2xl border border-amber-500/30 bg-amber-500/5 space-y-3 shadow-lg">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <span className="text-[9px] font-black uppercase tracking-widest text-amber-500 flex items-center gap-1.5 font-mono">
                      <ShieldCheck className="w-3.5 h-3.5" /> SMART PARTIAL COD • ₹0 EXTRA FEE
                    </span>
                    <h4 className="text-lg font-black uppercase tracking-tight text-foreground">
                      Pay ₹{payableNow.toFixed(0)} Now, Balance on Delivery
                    </h4>
                  </div>
                  <Badge className="bg-amber-500 text-black font-black text-[9px] uppercase tracking-wider px-2.5 py-1">
                    Save ₹49 Fee
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs font-bold pt-1">
                  <div className="rounded-xl border border-border bg-background/80 p-3">
                    <p className="text-[10px] uppercase text-muted-foreground">Pay Now (Razorpay)</p>
                    <p className="text-lg font-mono font-black text-primary">₹{payableNow.toLocaleString("en-IN")}</p>
                  </div>
                  <div className="rounded-xl border border-border bg-background/80 p-3">
                    <p className="text-[10px] uppercase text-muted-foreground">Due on Delivery</p>
                    <p className="text-lg font-mono font-black text-foreground">₹{codBalance.toLocaleString("en-IN")}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Razorpay Online Gateway Block */}
            {paymentMethod === "RAZORPAY" && (
              <div className="p-6 rounded-2xl border border-primary/30 bg-primary/5 space-y-4 shadow-lg">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <span className="text-[9px] font-black uppercase tracking-widest text-primary flex items-center gap-1.5 font-mono">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      {paymentConfig.mode === "live"
                        ? "LIVE RAZORPAY GATEWAY"
                        : paymentConfig.mode === "test"
                          ? "RAZORPAY TEST MODE"
                          : "RAZORPAY SANDBOX READY"}
                    </span>
                    <h4 className="text-lg font-black uppercase tracking-tight text-foreground">Razorpay Checkout Hub</h4>
                  </div>
                  <span className="text-[10px] font-mono text-muted-foreground uppercase">256-BIT ENCRYPTED</span>
                </div>
                <p className="text-xs text-muted-foreground font-sans leading-relaxed">
                  {paymentConfig.razorpayConfigured
                    ? "Clicking Complete Order opens the official Razorpay popup supporting UPI (GPay, PhonePe, Paytm), Credit/Debit Cards, Netbanking, and Wallets."
                    : "Running in instant Test Sandbox until Razorpay Key ID & Secret are added in Admin Settings -> Razorpay Payment Gateway."}
                </p>
              </div>
            )}

            {paymentMethod === "COD" && (
              <div className="p-5 rounded-2xl border border-border/80 bg-muted/20 text-muted-foreground text-[10px] font-black uppercase tracking-widest leading-relaxed">
                📢 Cash on delivery order confirmation notice. Please ensure someone is available at your physical shipping address with exact change when our courier executive arrives.
              </div>
            )}
          </div>

          <Button 
            type="submit"
            disabled={loading || !session}
            className="w-full h-14 text-sm font-black uppercase tracking-widest bg-primary hover:bg-primary/95 group rounded-xl active-scale"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin text-primary-foreground" />
            ) : (
              <>
                Complete Order (₹{total.toFixed(2)}) <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </>
            )}
          </Button>

          <div className="flex items-center justify-center gap-2 text-muted-foreground text-[10px] font-black uppercase tracking-widest">
            <ShieldCheck className="w-4.5 h-4.5 text-green-500" />
            256-BIT ENCRYPTED CHECKOUT • ALL TAXES INCLUDED
          </div>
        </form>

        {/* Order Summary */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="p-8 border border-border bg-card rounded-2xl sticky top-32 shadow-lg dark:shadow-black/40">
            <h2 className="text-2xl font-black tracking-tighter mb-6 uppercase">ORDER SUMMARY</h2>
            
            <div className="space-y-5 max-h-[300px] overflow-y-auto pr-1 scrollbar-thin">
              {items.map((item) => (
                <div key={`${item.id}-${item.size}`} className="flex gap-4">
                  <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-muted border border-border shrink-0">
                    {item.image ? (
                      <Image src={item.image} alt={item.name} fill className="object-cover animate-fade-in" unoptimized />
                    ) : (
                      <div className="w-full h-full bg-muted" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0 space-y-1">
                    <h4 className="font-black text-sm uppercase tracking-tight text-foreground truncate">{item.name}</h4>
                    <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">
                      Qty: <span className="font-mono text-primary">{item.quantity}</span>{item.size ? ` | Size: ${item.size}` : ""}{item.color ? ` | Color: ${item.color}` : ""}
                    </p>
                    <p className="text-sm font-black text-primary font-mono">₹{(item.price * item.quantity).toLocaleString("en-IN")}</p>
                  </div>
                </div>
              ))}
            </div>

            {(() => {
              const baseDelivery = subtotal > 0 ? PRICING_RULES.STANDARD_SHIPPING_FEE : 0;
              const freeDeliverySavings = shipping === 0 && subtotal > 0 ? baseDelivery : 0;
              const grossTotal = subtotal + baseDelivery + codFee;
              const fmtInr = (v: number) =>
                `₹${v.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

              return (
                <div className="mt-8 pt-6 border-t border-border/60 space-y-2.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Items:</span>
                    <span className="font-mono text-foreground">{fmtInr(subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Delivery:</span>
                    <span className="font-mono text-foreground">{fmtInr(baseDelivery)}</span>
                  </div>
                  {(codFee > 0 || paymentMethod === "PARTIAL_COD") && (
                    <div className="flex justify-between">
                      <span className="text-blue-600 dark:text-blue-400">
                        {paymentMethod === "PARTIAL_COD"
                          ? "Cash/Pay on Delivery fee (Waived)"
                          : "Cash/Pay on Delivery fee"}
                      </span>
                      <span className="font-mono text-foreground">{fmtInr(codFee)}</span>
                    </div>
                  )}

                  <div className="flex justify-between pt-2 border-t border-border/40 font-semibold">
                    <span className="text-foreground">Total:</span>
                    <span className="font-mono text-foreground">{fmtInr(grossTotal)}</span>
                  </div>

                  {freeDeliverySavings > 0 && (
                    <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-medium">
                      <span>FREE Delivery</span>
                      <span className="font-mono">-{fmtInr(freeDeliverySavings)}</span>
                    </div>
                  )}
                  {upiDiscount > 0 && (
                    <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-medium">
                      <span>UPI 2% Prepaid Discount</span>
                      <span className="font-mono">-{fmtInr(upiDiscount)}</span>
                    </div>
                  )}

                  {/* Loyalty reward discount display */}
                  {loyaltyData?.isRewardReady && (
                    <div className="flex items-center justify-between p-3 mt-2 rounded-xl bg-primary/10 border border-primary/20 text-primary">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-black text-[10px]">🎁 LOYALTY CASHBACK ACTIVE</span>
                        <span className="text-[10px] text-primary/80">Apply ₹100 cashback reward</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          id="applyLoyalty"
                          checked={applyLoyaltyDiscount}
                          onChange={(e) => setApplyLoyaltyDiscount(e.target.checked)}
                          className="w-4 h-4 accent-primary cursor-pointer"
                        />
                        <span className="font-mono text-sm font-black">-{fmtInr(loyaltyDiscount)}</span>
                      </div>
                    </div>
                  )}

                  <Separator className="bg-border/60 my-2" />
                  <div className="flex justify-between text-lg font-black text-foreground">
                    <span>Order Total:</span>
                    <span className="text-primary font-mono">{fmtInr(total)}</span>
                  </div>
                  {paymentMethod === "PARTIAL_COD" && (
                    <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 space-y-1.5 text-xs font-bold mt-2">
                      <div className="flex justify-between text-amber-600 dark:text-amber-400">
                        <span>Advance Now (Razorpay)</span>
                        <span className="font-mono">{fmtInr(payableNow)}</span>
                      </div>
                      <div className="flex justify-between text-foreground">
                        <span>Balance on Delivery (COD)</span>
                        <span className="font-mono">{fmtInr(codBalance)}</span>
                      </div>
                    </div>
                  )}
                  <p className="text-[10px] text-muted-foreground font-medium text-right">
                    Inclusive of all taxes (GST)
                  </p>
                </div>
              );
            })()}
          </Card>
        </div>
      </div>

      <AnimatePresence>
        {showCelebration && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md animate-fade-in">
            <ConfettiEmitter />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="max-w-md w-full mx-4 p-8 bg-zinc-950 border border-zinc-800 rounded-3xl text-center space-y-6 relative overflow-hidden shadow-2xl shadow-primary/10"
            >
              <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] pointer-events-none" />
              <div className="absolute -right-20 -top-20 w-40 h-40 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
              
              <div className="w-16 h-16 bg-primary/10 border border-primary/20 text-primary rounded-full flex items-center justify-center mx-auto shadow-lg shadow-primary/10 animate-bounce">
                <Sparkles className="w-8 h-8" />
              </div>

              <div className="space-y-2">
                <h2 className="text-3xl font-black tracking-tighter text-white uppercase leading-none">ORDER SECURED!</h2>
                <p className="text-zinc-400 text-xs font-medium">Premium Streetwear for Men. Wear Your Legacy. Your custom drop is now in production.</p>
              </div>

              <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-850 text-left space-y-2.5 text-xs font-mono">
                {confirmedOrderId && (
                  <div className="flex justify-between items-center gap-2">
                    <span className="text-zinc-500">ORDER ID //</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(confirmedOrderId);
                        showToast.success("Order ID copied");
                      }}
                      className="text-white font-black hover:text-primary truncate"
                      title="Click to copy Order ID"
                    >
                      {confirmedOrderId}
                    </button>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-zinc-500">PAYMENT TYPE //</span>
                  <span className="text-foreground font-black">{paymentMethod}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">STAMP STATUS //</span>
                  <span className="text-primary font-black">+1 SLOT STAMPED</span>
                </div>
                {applyLoyaltyDiscount && loyaltyData?.isRewardReady && (
                  <div className="flex justify-between text-green-500">
                    <span>CASHBACK REDEEMED //</span>
                    <span className="font-black">₹100 DISCOUNT APPLIED</span>
                  </div>
                )}
              </div>

              <div className="pt-2 flex flex-col gap-2">
                {confirmedOrderId && (
                  <Button
                    asChild
                    className="w-full h-12 bg-primary hover:bg-primary/95 text-white font-bold rounded-xl active-scale"
                  >
                    <Link href={`/track-order?orderId=${confirmedOrderId}`}>
                      Track Order Live
                    </Link>
                  </Button>
                )}
                <Button
                  variant={confirmedOrderId ? "outline" : "default"}
                  onClick={() => {
                    setShowCelebration(false);
                    router.push("/profile");
                  }}
                  className={cn(
                    "w-full h-11 font-bold rounded-xl active-scale",
                    !confirmedOrderId && "bg-primary hover:bg-primary/95 text-white h-12"
                  )}
                >
                  View Profile & Orders
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
