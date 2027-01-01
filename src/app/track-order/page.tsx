"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Search,
  Package,
  Truck,
  CheckCircle2,
  Clock,
  MapPin,
  Loader2,
  AlertCircle,
  ExternalLink,
  Copy,
  Navigation,
  Calendar,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useOrderTracking } from "@/hooks/use-order-tracking";
import { cn } from "@/lib/utils";
import { userApi } from "@/lib/api";
import { showToast } from "@/lib/toast";
import type { TrackingCheckpoint } from "@/lib/couriers";

const statusSteps = [
  { id: "PENDING", label: "Order Placed", icon: Clock },
  { id: "PROCESSING", label: "Packed & Processing", icon: Package },
  { id: "SHIPPED", label: "Shipped / In Transit", icon: Truck },
  { id: "DELIVERED", label: "Delivered", icon: CheckCircle2 },
];

export default function TrackOrderPage() {
  const [orderId, setOrderId] = useState("");
  const [searchId, setSearchId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orderData, setOrderData] = useState<any>(null);

  // Hook for live status updates via Pusher
  const { status: liveStatus } = useOrderTracking(searchId);

  const fetchOrderDetails = async (id: string) => {
    const clean = id.trim();
    if (!clean) return;
    setLoading(true);
    setError(null);
    try {
      const data = await userApi.trackOrder(clean);
      setOrderData(data);
      setSearchId(data.id || clean);
    } catch (err: any) {
      const msg =
        err?.response?.data?.error ||
        err?.response?.data ||
        "No order found. Please check your Order ID or AWB Tracking Number.";
      setError(typeof msg === "string" ? msg : "Order not found.");
      setOrderData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const queryOrderId = params.get("orderId") || params.get("awb");
      if (queryOrderId) {
        setOrderId(queryOrderId);
        fetchOrderDetails(queryOrderId);
      }
    }
  }, []);

  // Refresh full tracking payload whenever Pusher pushes an update
  useEffect(() => {
    if (liveStatus && searchId) {
      fetchOrderDetails(searchId);
      showToast.success(`Order status updated to: ${liveStatus}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveStatus]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderId.trim()) return;
    fetchOrderDetails(orderId.trim());
  };

  const currentStatus = orderData?.status || "PENDING";
  const isCancelled = currentStatus === "CANCELLED";
  const isRejected = currentStatus === "REJECTED";
  const mappedStatus = currentStatus === "COMPLETED" ? "DELIVERED" : currentStatus;
  const currentStepIndex = statusSteps.findIndex((step) => step.id === mappedStatus);

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });

  const formatDateTime = (date: string) =>
    new Date(date).toLocaleString("en-IN", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  const formatAddress = (address: any) => {
    if (!address) return orderData?.destinationSummary || "Destination pending";
    if (address.street) {
      return `${address.street}, ${address.city}, ${address.state} - ${address.postalCode}, ${address.country}`;
    }
    return `${address.city}, ${address.state} - ${address.postalCode}, ${address.country}`;
  };

  const timeline: TrackingCheckpoint[] = Array.isArray(orderData?.trackingHistory)
    ? [...orderData.trackingHistory].reverse()
    : [];

  return (
    <div className="container px-6 mx-auto pt-32 pb-20 max-w-4xl">
      <div className="text-center space-y-4 mb-10">
        <Badge variant="outline" className="border-primary/30 text-primary text-[10px] font-black uppercase tracking-widest px-3 py-1">
          Live Delivery & Courier Tracking
        </Badge>
        <h1 className="text-4xl font-black tracking-tighter">TRACK YOUR ORDER</h1>
        <p className="text-muted-foreground text-sm max-w-md mx-auto">
          Enter your <strong>Order ID</strong> or <strong>Courier AWB Number</strong> to see where your package has reached in real time.
        </p>

        <form onSubmit={handleSearch} className="flex gap-2 max-w-lg mx-auto pt-3">
          <Input
            placeholder="Order ID (e.g. cm...) or AWB Tracking No."
            className="h-12 bg-muted/50 border-border font-mono text-sm rounded-xl"
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
          />
          <Button type="submit" disabled={loading} className="h-12 px-6 font-bold bg-primary hover:bg-primary/90 rounded-xl">
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <Search className="w-4 h-4 mr-2" /> Track
              </>
            )}
          </Button>
        </form>
      </div>

      {error && (
        <Card className="p-6 border-red-500/20 bg-red-500/5 text-center max-w-md mx-auto">
          <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-2" />
          <p className="text-sm font-semibold text-red-500">{error}</p>
        </Card>
      )}

      {loading && (
        <div className="py-20 flex items-center justify-center gap-3 text-muted-foreground">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <span className="font-bold">Fetching courier & shipment updates...</span>
        </div>
      )}

      {!loading && orderData && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* Status Alert for Cancelled/Rejected Orders */}
          {(isCancelled || isRejected) && (
            <Card className="p-6 border-red-500/30 bg-red-500/10 text-red-500 overflow-hidden relative">
              <div className="absolute top-0 left-0 w-full h-1 bg-red-500" />
              <h3 className="font-black text-lg uppercase tracking-tight">
                Order {isCancelled ? "Cancelled" : "Rejected"}
              </h3>
              <p className="text-sm text-red-400 mt-1">
                This order was {isCancelled ? "cancelled" : "rejected by store administrators"}. Please reach out to support if needed.
              </p>
            </Card>
          )}

          {/* Courier Partner & Live Location Summary Card */}
          <Card className="p-6 border-border bg-card shadow-lg">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="space-y-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-1">
                  <Navigation className="w-3 h-3 text-primary" /> Current Location
                </span>
                <p className="font-bold text-sm text-foreground leading-snug">
                  {orderData.currentLocation || "Processing at Warehouse"}
                </p>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-1">
                  <Truck className="w-3 h-3 text-primary" /> Courier Partner
                </span>
                <p className="font-bold text-sm text-foreground">
                  {orderData.courierName || "Assigning Partner"}
                </p>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                  AWB / Tracking ID
                </span>
                {orderData.trackingNumber ? (
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono font-bold text-sm text-primary truncate">
                      {orderData.trackingNumber}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(orderData.trackingNumber);
                        showToast.success("Tracking number copied");
                      }}
                      className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground"
                      title="Copy AWB Number"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground font-medium">Pending dispatch</p>
                )}
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-primary" /> Est. Delivery
                </span>
                <p className="font-bold text-sm text-foreground">
                  {isCancelled || isRejected ? "—" : formatDate(orderData.estimatedDelivery)}
                </p>
              </div>
            </div>

            {orderData.trackingUrl && (
              <div className="mt-5 pt-4 border-t border-border/60 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-muted-foreground">
                  Order ID: <strong className="font-mono text-foreground">{orderData.id}</strong>
                </span>
                <Button asChild size="sm" variant="outline" className="font-bold border-primary/40 text-primary hover:bg-primary/10">
                  <a href={orderData.trackingUrl} target="_blank" rel="noopener noreferrer">
                    Track Live on {orderData.courierName || "Courier"} Website
                    <ExternalLink className="w-3.5 h-3.5 ml-1.5" />
                  </a>
                </Button>
              </div>
            )}
          </Card>

          {/* 4-Stage Progress Stepper */}
          {!isCancelled && !isRejected && (
            <Card className="p-8 border-border overflow-hidden relative">
              <div className="absolute top-0 left-0 w-full h-1.5 bg-primary" />
              <div className="grid grid-cols-1 md:grid-cols-4 gap-8 relative z-10">
                {statusSteps.map((step, index) => {
                  const isCompleted = index <= currentStepIndex;
                  const isActive = index === currentStepIndex;

                  return (
                    <div key={step.id} className="flex flex-col items-center text-center space-y-3 relative">
                      {index < statusSteps.length - 1 && (
                        <div className="hidden md:block absolute top-6 left-1/2 w-full h-0.5 bg-border -z-10">
                          <motion.div
                            className="h-full bg-primary"
                            initial={{ width: 0 }}
                            animate={{ width: index < currentStepIndex ? "100%" : "0%" }}
                            transition={{ duration: 0.5 }}
                          />
                        </div>
                      )}

                      <div
                        className={cn(
                          "w-12 h-12 rounded-full flex items-center justify-center transition-all duration-500 border-2",
                          isCompleted
                            ? "bg-primary border-primary text-primary-foreground shadow-lg shadow-primary/20"
                            : "bg-muted border-border text-muted-foreground",
                          isActive && "scale-110 ring-4 ring-primary/20"
                        )}
                      >
                        <step.icon className="w-5 h-5" />
                      </div>
                      <div className="space-y-1">
                        <p
                          className={cn(
                            "text-xs font-black uppercase tracking-widest",
                            isCompleted ? "text-primary" : "text-muted-foreground"
                          )}
                        >
                          {step.label}
                        </p>
                        {isActive && (
                          <p className="text-[10px] font-bold text-primary animate-pulse">
                            Current Stage
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}

          {/* Detailed Checkpoint Journey Timeline */}
          <Card className="p-6 border-border space-y-5">
            <h3 className="font-bold flex items-center gap-2 text-foreground uppercase tracking-wider text-sm">
              <Truck className="w-4 h-4 text-primary" /> Shipment Journey Timeline
            </h3>
            <div className="space-y-4 pl-3 border-l-2 border-primary/30">
              {timeline.map((ev, idx) => (
                <div key={`${ev.timestamp}-${idx}`} className="relative pl-5">
                  <span
                    className={cn(
                      "absolute -left-[21px] top-1.5 w-3 h-3 rounded-full border-2",
                      idx === 0
                        ? "bg-primary border-primary ring-4 ring-primary/20"
                        : "bg-background border-primary/50"
                    )}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-bold text-sm text-foreground">{ev.title}</div>
                    <span className="text-[11px] font-mono text-muted-foreground">
                      {formatDateTime(ev.timestamp)}
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
                    <MapPin className="w-3 h-3 text-primary shrink-0" />
                    <span>{ev.location}</span>
                    {ev.courierName && (
                      <Badge variant="outline" className="text-[9px] ml-1 py-0">
                        {ev.courierName}
                      </Badge>
                    )}
                  </div>
                  {ev.note && (
                    <p className="text-xs text-foreground/80 mt-1 bg-muted/40 rounded-lg px-2.5 py-1.5">
                      {ev.note}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Order Details */}
            <Card className="p-6 border-border space-y-4">
              <h3 className="font-bold flex items-center gap-2 text-foreground uppercase tracking-wider text-sm">
                <Package className="w-4 h-4 text-primary" /> Order Items
              </h3>
              <div className="space-y-4">
                {orderData.items.map((item: any, i: number) => (
                  <div key={i} className="flex items-center justify-between text-sm border-b border-border/50 pb-2 last:border-0 last:pb-0">
                    <div className="flex items-center gap-3">
                      {item.product?.images?.[0] && (
                        <img
                          src={item.product.images[0]}
                          alt={item.product.name}
                          className="w-10 h-10 object-cover rounded bg-muted"
                        />
                      )}
                      <div>
                        <p className="font-bold">{item.product?.name || "Item"}</p>
                        <p className="text-xs text-muted-foreground">Qty: {item.quantity}</p>
                      </div>
                    </div>
                    <span className="font-bold">₹{(parseFloat(item.price) * item.quantity).toFixed(2)}</span>
                  </div>
                ))}

                <Separator className="bg-border" />

                <div className="flex justify-between font-black text-lg text-primary">
                  <span>Total Amount</span>
                  <span>₹{parseFloat(orderData.totalAmount).toFixed(2)}</span>
                </div>
              </div>
            </Card>

            {/* Delivery Destination */}
            <Card className="p-6 border-border space-y-4">
              <h3 className="font-bold flex items-center gap-2 text-foreground uppercase tracking-wider text-sm">
                <MapPin className="w-4 h-4 text-primary" /> Delivery Destination
              </h3>
              <div className="space-y-2">
                <p className="text-sm font-semibold">{orderData.user?.name || "Customer"}</p>
                {orderData.user?.email && (
                  <p className="text-xs text-muted-foreground">{orderData.user.email}</p>
                )}
                <p className="text-sm text-muted-foreground leading-relaxed pt-2 border-t border-border/50">
                  {formatAddress(orderData.address)}
                </p>
                {!orderData.isVerifiedOwner && (
                  <p className="text-[11px] text-muted-foreground/80 pt-1">
                    Sign in with the order account to view the full street address.
                  </p>
                )}
              </div>
            </Card>
          </div>
        </motion.div>
      )}
    </div>
  );
}

const Separator = ({ className }: { className?: string }) => (
  <div className={cn("h-px w-full bg-border", className)} />
);
