import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FieldFlow — Demo",
  description: "Pantallas mockeadas del MVP de FieldFlow",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-ff-bg text-ff-text antialiased">
        {children}
      </body>
    </html>
  );
}
