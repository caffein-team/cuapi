import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Dipakai saat build untuk VM: hasilnya bisa dijalankan tanpa npm install.
  output: process.env.BUILD_VM ? "standalone" : undefined,
  turbopack: {
    root: import.meta.dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
