import type { Metadata, Viewport } from "next";
import { Inter, Montserrat, Poppins } from "next/font/google";
import "./globals.css";

/**
 * Las tres familias de los brandboards. next/font las descarga en tiempo
 * de compilación y las sirve desde nuestro dominio: sin llamadas a Google
 * en tiempo de ejecución, sin salto de texto al cargar.
 *
 * Estaban declaradas en tokens.css desde el principio pero nunca se
 * cargaron: CEM y Happy Art llevaban todo este tiempo cayendo a la
 * tipografía del sistema.
 */
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-poppins",
  display: "swap",
});

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["400", "700", "800"],
  variable: "--font-montserrat",
  display: "swap",
});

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
    <html
      lang="es"
      data-ws="hillary"
      className={`${inter.variable} ${poppins.variable} ${montserrat.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
