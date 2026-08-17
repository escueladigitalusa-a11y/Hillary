import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Hillary OS",
  description: "Centro de mando personal y empresarial.",
  // iOS ignora el manifiesto para el icono de inicio: usa apple-touch-icon.
  appleWebApp: {
    capable: true,
    title: "Hillary OS",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: "/icono-192.png",
    apple: "/icono-192.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#0B1326",
  width: "device-width",
  initialScale: 1,
  // Sin esto, iOS hace zoom al enfocar un campo y descoloca la pantalla.
  maximumScale: 1,
  viewportFit: "cover",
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
