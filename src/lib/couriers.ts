export interface CourierPartnerPreset {
  id: string;
  name: string;
  buildUrl: (awb: string) => string;
}

export interface TrackingCheckpoint {
  status: string;
  title: string;
  location: string;
  note?: string;
  courierName?: string;
  timestamp: string;
}

export const COURIER_PARTNERS: CourierPartnerPreset[] = [
  {
    id: "Delhivery",
    name: "Delhivery",
    buildUrl: (awb) =>
      awb ? `https://www.delhivery.com/track-v2/package/${encodeURIComponent(awb)}` : "https://www.delhivery.com/tracking",
  },
  {
    id: "Blue Dart",
    name: "Blue Dart",
    buildUrl: (awb) =>
      awb ? `https://www.bluedart.com/tracking?trackFor=0&trackNo=${encodeURIComponent(awb)}` : "https://www.bluedart.com/tracking",
  },
  {
    id: "DTDC",
    name: "DTDC Express",
    buildUrl: () => "https://www.dtdc.in/tracking.asp",
  },
  {
    id: "Xpressbees",
    name: "Xpressbees",
    buildUrl: (awb) =>
      awb ? `https://www.xpressbees.com/shipment/tracking?awbNo=${encodeURIComponent(awb)}` : "https://www.xpressbees.com/shipment/tracking",
  },
  {
    id: "Shadowfax",
    name: "Shadowfax",
    buildUrl: (awb) =>
      awb ? `https://tracker.shadowfax.in/#/track/${encodeURIComponent(awb)}` : "https://tracker.shadowfax.in/",
  },
  {
    id: "Ecom Express",
    name: "Ecom Express",
    buildUrl: (awb) =>
      awb ? `https://ecomexpress.in/tracking/?awb_field=${encodeURIComponent(awb)}` : "https://ecomexpress.in/tracking/",
  },
  {
    id: "Shiprocket",
    name: "Shiprocket",
    buildUrl: (awb) =>
      awb ? `https://shiprocket.co/tracking/${encodeURIComponent(awb)}` : "https://www.shiprocket.in/shipment-tracking/",
  },
  {
    id: "India Post",
    name: "India Post (Speed Post)",
    buildUrl: () => "https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx",
  },
  {
    id: "Local Courier",
    name: "Self / Local Delivery",
    buildUrl: () => "",
  },
];

export function resolveCourierTrackingUrl(
  courierName?: string | null,
  trackingNumber?: string | null,
  customUrl?: string | null
): string {
  if (customUrl && customUrl.trim()) return customUrl.trim();
  const awb = (trackingNumber || "").trim();
  const preset = COURIER_PARTNERS.find(
    (c) => c.id.toLowerCase() === (courierName || "").trim().toLowerCase() ||
           c.name.toLowerCase() === (courierName || "").trim().toLowerCase()
  );
  return preset ? preset.buildUrl(awb) : "";
}

export function defaultTitleForStatus(status: string, courierName?: string | null): string {
  switch (status) {
    case "PENDING":
      return "Order Placed";
    case "PROCESSING":
      return "Packed & Preparing Dispatch";
    case "SHIPPED":
      return courierName ? `Handed to ${courierName}` : "Dispatched & In Transit";
    case "DELIVERED":
    case "COMPLETED":
      return "Delivered to Customer";
    case "CANCELLED":
      return "Order Cancelled";
    case "REJECTED":
      return "Order Rejected";
    default:
      return status.replace(/_/g, " ");
  }
}
