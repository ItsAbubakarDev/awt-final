import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CUI Lab Loans",
    short_name: "Lab Loans",
    description: "Borrow lab equipment at COMSATS University Islamabad.",
    start_url: "/",
    display: "standalone",
    background_color: "#edf0f3",
    theme_color: "#0f1c2e",
    icons: [
      { src: "/icon", sizes: "64x64", type: "image/png" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
