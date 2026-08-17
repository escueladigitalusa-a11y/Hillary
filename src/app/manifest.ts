import type { MetadataRoute } from "next";

/**
 * Manifiesto PWA — arreglo 26.
 *
 * Es lo que permite instalarla en la pantalla de inicio del iPhone y que
 * se abra sin barra de navegador. Capturas la mitad de tus ideas fuera
 * del escritorio; sin esto, esas se pierden.
 *
 * Aviso: instalar exige HTTPS. En localhost funciona para probar, pero
 * para tenerla de verdad en el móvil hay que publicarla en internet.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Hillary OS",
    short_name: "Hillary OS",
    description: "Centro de mando personal y empresarial.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0B1326",
    theme_color: "#0B1326",
    lang: "es",
    categories: ["productivity", "business"],
    icons: [
      {
        src: "/icono-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icono-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icono-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      { name: "Capturar", url: "/inbox", description: "Escribir una idea" },
      { name: "Tareas", url: "/tareas", description: "Ver todo lo pendiente" },
    ],
  };
}
