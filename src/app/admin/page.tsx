import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Studio } from "@/components/admin/Studio";
import "./admin.css";

export const metadata: Metadata = {
  title: "Studio",
  robots: { index: false, follow: false },
};

// The admin studio writes to data/catalog.json and public/, so it only exists under `next dev`.
export default function AdminPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <Studio />;
}
