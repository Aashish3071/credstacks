import type { Metadata } from "next";
import { Studio } from "@/components/studio/Studio";
import "./studio.css";

export const metadata: Metadata = {
  title: "Credstacks studio",
  description: "Make, edit and manage your ads.",
  robots: { index: false },
};

export default function Page() {
  return <Studio />;
}
