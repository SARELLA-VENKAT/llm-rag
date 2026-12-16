import type { Metadata } from "next";
import "./venture-engine.css";
import SessionProviderWrapper from "@/components/SessionProviderWrapper";
import SmoothScroll from "@/components/SmoothScroll";

export const metadata: Metadata = {
  title: "LR Engine | LLM-RAG Feasibility & Market Validation",
  description: "A calmer way to test startup ideas through market research, RAG retrieval, and structured AI analysis.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased selection:bg-cyan-500/30 selection:text-cyan-200">
        <SessionProviderWrapper>
          <SmoothScroll />
          {children}
        </SessionProviderWrapper>
      </body>
    </html>
  );
}
