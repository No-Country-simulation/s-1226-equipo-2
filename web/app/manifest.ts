import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FieldFlow",
    short_name: "FieldFlow",
    description:
      "Sistema de órdenes de trabajo en campo para asignación, ejecución y conformidad.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    lang: "es",
    background_color: "#f7f8fa",
    theme_color: "#1d4ed8",
    icons: [
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    screenshots: [
    {
        src: "/screenshots/desktop-home.png",
        sizes: "1314x891",
        type: "image/png",
        form_factor: "wide",
    },
    {
        src: "/screenshots/mobile-home.png",
        sizes: "361x748",
        type: "image/png",
        form_factor: "narrow",
    },
    ],
  };
}