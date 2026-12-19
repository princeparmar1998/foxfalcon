import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact Us | Knightos",
  description: "Get in touch with the Knightos customer support team for inquiries regarding orders, shipping, custom designs, or store locations.",
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
