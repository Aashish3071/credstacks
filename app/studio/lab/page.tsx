import type { Metadata } from "next";
import { Lab } from "@/components/studio/Lab";
import "../studio.css";

export const metadata: Metadata = { title: "Design lab · Credstacks", robots: { index: false } };

// Every design, in every size, for the sample businesses. For checking the design engine by eye.
export default function Page() {
  return <Lab />;
}
