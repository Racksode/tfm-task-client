import type { Metadata } from "next";
import "./globals.css";
import { Plus_Jakarta_Sans } from "next/font/google";
import { cn } from "@/lib/utils";

const jakarta = Plus_Jakarta_Sans({subsets:['latin'],variable:'--font-sans'});

export const metadata: Metadata = {
  title: "TFM Task Client",
  description: "Proyecto tecnico base del MVP"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={cn("font-sans", jakarta.variable)}>
      <body>{children}</body>
    </html>
  );
}
