import fs from "fs";
import path from "path";
import type { TrackingCheckpoint } from "@/lib/couriers";

const SHIPPING_SETTINGS_FILE = path.join(process.cwd(), ".shipping-settings.json");

export type DelhiveryEnv = "demo" | "staging" | "production";

export interface StoredShippingSettings {
  apiToken?: string;
  pickupLocation?: string;
  env?: DelhiveryEnv;
  defaultPhone?: string;
  updatedAt?: string;
}

export function readStoredShippingSettings(): StoredShippingSettings {
  try {
    if (!fs.existsSync(SHIPPING_SETTINGS_FILE)) return {};
    const parsed = JSON.parse(fs.readFileSync(SHIPPING_SETTINGS_FILE, "utf8"));
    return typeof parsed === "object" && parsed ? parsed : {};
  } catch {
    return {};
  }
}

export function writeStoredShippingSettings(next: StoredShippingSettings): void {
  fs.writeFileSync(
    SHIPPING_SETTINGS_FILE,
    JSON.stringify({ ...next, updatedAt: new Date().toISOString() }, null, 2),
    "utf8"
  );
}

export function getDelhiveryConfig(): {
  apiToken: string;
  pickupLocation: string;
  env: DelhiveryEnv;
  baseUrl: string;
  configured: boolean;
  defaultPhone: string;
} {
  const stored = readStoredShippingSettings();
  const apiToken = stored.apiToken?.trim() || process.env.DELHIVERY_API_TOKEN?.trim() || "";
  const pickupLocation =
    stored.pickupLocation?.trim() || process.env.DELHIVERY_PICKUP_LOCATION?.trim() || "";
  const rawEnv = (stored.env || process.env.DELHIVERY_ENV || "demo").toLowerCase();
  const env: DelhiveryEnv =
    rawEnv === "production"
      ? "production"
      : rawEnv === "staging"
        ? "staging"
        : "demo";
  const baseUrl =
    env === "production"
      ? "https://track.delhivery.com"
      : "https://staging-express.delhivery.com";
  const defaultPhone =
    stored.defaultPhone?.trim() || process.env.DELHIVERY_PICKUP_PHONE?.trim() || "9999999999";

  return {
    apiToken,
    pickupLocation,
    env,
    baseUrl,
    configured: env === "demo" || Boolean(apiToken),
    defaultPhone,
  };
}

export async function checkDelhiveryServiceability(pin: string) {
  const cleanPin = (pin || "").replace(/\D/g, "").slice(0, 6);
  if (cleanPin.length !== 6) {
    throw new Error("Please enter a valid 6-digit Indian pincode.");
  }

  const cfg = getDelhiveryConfig();
  if (cfg.env === "demo") {
    return {
      pin: cleanPin,
      serviceable: true,
      prepaid: true,
      cod: true,
      pickup: true,
      city: "Demo City",
      state: "IN",
      demoMode: true,
    };
  }
  if (!cfg.configured) {
    throw new Error("Delhivery API token is not configured yet.");
  }

  const res = await fetch(
    `${cfg.baseUrl}/c/api/pin-codes/json/?filter_codes=${encodeURIComponent(cleanPin)}`,
    {
      headers: {
        Authorization: `Token ${cfg.apiToken}`,
        Accept: "application/json",
      },
      cache: "no-store",
    }
  );

  if (res.status === 401 || res.status === 403) {
    throw new Error("Invalid Delhivery API token (authentication failed).");
  }
  if (!res.ok) {
    throw new Error(`Delhivery serviceability check failed (${res.status}).`);
  }

  const data = await res.json();
  const entry = data?.delivery_codes?.[0]?.postal_code;
  if (!entry) {
    return {
      pin: cleanPin,
      serviceable: false,
      prepaid: false,
      cod: false,
      pickup: false,
      embargo: false,
      remarks: "",
      city: null,
      state: null,
    };
  }

  const remarks = typeof entry.remarks === "string" ? entry.remarks.trim() : "";
  const embargo = remarks.toLowerCase().includes("embargo");

  return {
    pin: cleanPin,
    serviceable: !embargo && (entry.pre_paid === "Y" || entry.cash === "Y"),
    prepaid: !embargo && entry.pre_paid === "Y",
    cod: !embargo && entry.cash === "Y",
    pickup: !embargo && entry.pickup === "Y",
    embargo,
    remarks,
    city: entry.city || null,
    state: entry.state_code || null,
  };
}

export function mapDelhiveryStatusToOrderStatus(delhiveryStatus?: string): string {
  const s = (delhiveryStatus || "").toLowerCase();
  if (s.includes("delivered") && !s.includes("undelivered")) return "DELIVERED";
  if (s.includes("rto") || s.includes("cancelled") || s.includes("canceled")) return "CANCELLED";
  if (
    s.includes("in transit") ||
    s.includes("dispatched") ||
    s.includes("out for delivery") ||
    s.includes("pending") ||
    s.includes("picked")
  ) {
    return "SHIPPED";
  }
  if (s.includes("manifested") || s.includes("not picked")) return "PROCESSING";
  return "PROCESSING";
}

export async function createDelhiveryShipment(params: {
  orderId: string;
  customerName: string;
  phone?: string | null;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country?: string;
  paymentMethod: string;
  totalAmount: number;
  codAmount?: number;
  productsDesc: string;
  quantity: number;
  weightGrams?: number;
  pickupLocation?: string;
}) {
  const cfg = getDelhiveryConfig();
  if (cfg.env === "demo") {
    const waybill = `DLVDEMO${Date.now().toString().slice(-8)}`;
    return {
      waybill,
      courierName: "Delhivery (Demo)",
      trackingUrl: `https://www.delhivery.com/track-v2/package/${encodeURIComponent(waybill)}`,
      status: "PROCESSING",
      demoMode: true,
      raw: { waybill, status: "Demo Manifested" },
    };
  }
  if (!cfg.configured) {
    throw new Error("Delhivery API token is not configured in Admin Settings.");
  }

  const pickupName = params.pickupLocation?.trim() || cfg.pickupLocation;
  if (!pickupName) {
    throw new Error("Please set your Delhivery Pickup Location Name in Admin Settings.");
  }

  const pm = (params.paymentMethod || "").toUpperCase();
  const isCod = pm === "COD" || pm === "PARTIAL_COD";
  const collectAmount =
    pm === "PARTIAL_COD"
      ? Math.max(0, Number((params.codAmount ?? params.totalAmount).toFixed(2)))
      : isCod
        ? Number(params.totalAmount.toFixed(2))
        : 0;
  const payload = {
    shipments: [
      {
        name: params.customerName || "Customer",
        add: params.street,
        pin: params.postalCode.replace(/\D/g, "").slice(0, 6),
        city: params.city,
        state: params.state,
        country: params.country || "India",
        phone: (params.phone || cfg.defaultPhone).replace(/\D/g, "").slice(-10) || cfg.defaultPhone,
        order: params.orderId,
        payment_mode: isCod && collectAmount > 0 ? "COD" : "Prepaid",
        return_pin: "",
        return_city: "",
        return_phone: "",
        return_add: "",
        return_state: "",
        return_country: "",
        products_desc: params.productsDesc.slice(0, 180) || "Apparel",
        hsn_code: "",
        cod_amount: collectAmount,
        order_date: null,
        total_amount: Number(params.totalAmount.toFixed(2)),
        seller_add: "",
        seller_name: "Knightos Store",
        seller_inv: params.orderId,
        quantity: String(Math.max(1, params.quantity)),
        waybill: "",
        shipment_width: "25",
        shipment_height: "5",
        shipment_length: "30",
        weight: String(params.weightGrams || 450),
        shipping_mode: "Surface",
        address_type: "home",
      },
    ],
    pickup_location: {
      name: pickupName,
    },
  };

  const formBody = `format=json&data=${encodeURIComponent(JSON.stringify(payload))}`;
  const res = await fetch(`${cfg.baseUrl}/api/cmu/create.json`, {
    method: "POST",
    headers: {
      Authorization: `Token ${cfg.apiToken}`,
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: formBody,
  });

  const json = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(json?.rmk || json?.message || `Delhivery API error (${res.status})`);
  }

  const pkg = json?.packages?.[0];
  if (!pkg || pkg.status === "Fail" || !pkg.waybill) {
    const errText =
      pkg?.remarks?.join(", ") ||
      json?.rmk ||
      "Delhivery rejected shipment creation. Check pickup location name & pincode.";
    throw new Error(errText);
  }

  const waybill = String(pkg.waybill);
  return {
    waybill,
    courierName: "Delhivery",
    trackingUrl: `https://www.delhivery.com/track-v2/package/${encodeURIComponent(waybill)}`,
    status: "PROCESSING",
    raw: pkg,
  };
}

export async function fetchDelhiveryTracking(waybillOrRef: string): Promise<{
  waybill: string;
  orderStatus: string;
  currentStatusLabel: string;
  currentLocation: string;
  estimatedDelivery: string | null;
  checkpoints: TrackingCheckpoint[];
}> {
  const cfg = getDelhiveryConfig();
  if (cfg.env === "demo") {
    const now = Date.now();
    const h = 3600 * 1000;
    const checkpoints: TrackingCheckpoint[] = [
      {
        status: "PROCESSING",
        title: "Manifested with Delhivery (Demo)",
        location: "Knightos Demo Warehouse",
        note: "Simulated AWB generated — no real pickup requested.",
        courierName: "Delhivery (Demo)",
        timestamp: new Date(now - 18 * h).toISOString(),
      },
      {
        status: "SHIPPED",
        title: "Picked Up by Delhivery (Demo)",
        location: "Origin Pickup Hub",
        courierName: "Delhivery (Demo)",
        timestamp: new Date(now - 12 * h).toISOString(),
      },
      {
        status: "SHIPPED",
        title: "In Transit • Mother Hub (Demo)",
        location: "Regional Sortation Center",
        note: "Package cleared automated sortation (simulation).",
        courierName: "Delhivery (Demo)",
        timestamp: new Date(now - 4 * h).toISOString(),
      },
    ];
    return {
      waybill: waybillOrRef,
      orderStatus: "SHIPPED",
      currentStatusLabel: "In Transit (Demo Mode)",
      currentLocation: "Regional Sortation Center (Demo)",
      estimatedDelivery: new Date(now + 2 * 24 * h).toISOString(),
      checkpoints,
    };
  }
  if (!cfg.configured) {
    throw new Error("Delhivery API token is not configured in Admin Settings.");
  }

  const res = await fetch(
    `${cfg.baseUrl}/api/v1/packages/json/?waybill=${encodeURIComponent(waybillOrRef)}`,
    {
      headers: {
        Authorization: `Token ${cfg.apiToken}`,
        Accept: "application/json",
      },
      cache: "no-store",
    }
  );

  if (!res.ok) {
    throw new Error(`Delhivery tracking fetch failed (${res.status}).`);
  }

  const data = await res.json();
  const shipment = data?.ShipmentData?.[0]?.Shipment;
  if (!shipment) {
    throw new Error("No tracking record found on Delhivery for this waybill yet.");
  }

  const currentStatusLabel = shipment?.Status?.Status || "In Transit";
  const currentLocation = shipment?.Status?.StatusLocation || "Delhivery Hub";
  const orderStatus = mapDelhiveryStatusToOrderStatus(currentStatusLabel);

  const scans: any[] = Array.isArray(shipment?.Scans) ? shipment.Scans : [];
  const checkpoints: TrackingCheckpoint[] = scans.map((s) => {
    const d = s?.ScanDetail || {};
    return {
      status: mapDelhiveryStatusToOrderStatus(d.Scan),
      title: d.Scan || d.Instructions || "Courier Scan",
      location: d.ScannedLocation || currentLocation,
      note: d.Instructions || undefined,
      courierName: "Delhivery",
      timestamp: d.ScanDateTime ? new Date(d.ScanDateTime).toISOString() : new Date().toISOString(),
    };
  });

  return {
    waybill: String(shipment.AWB || waybillOrRef),
    orderStatus,
    currentStatusLabel,
    currentLocation,
    estimatedDelivery: shipment.ExpectedDeliveryDate || null,
    checkpoints,
  };
}
