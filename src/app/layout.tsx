import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Hillary OS",
  description: "Centro de mando personal y empresarial.",
};

export const viewport: Viewport = {
  themeColor: "#0B1326",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // data-ws arranca en el tema núcleo; el switcher lo reescribe en cliente.
  return (
    <html lang="es" data-ws="hillary">
      <body>{children}</body>
    </html>
  );
}
