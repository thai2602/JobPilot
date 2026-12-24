/** Thang màu quanh xanh chủ đạo #0f4c51 (mức 700). */
const brand = {
  50: "#f0f7f7",
  100: "#dcebec",
  200: "#bcd8da",
  300: "#8dbcc0",
  400: "#579a9f",
  500: "#2f7d83",
  600: "#1b656b",
  700: "#0f4c51",
  800: "#0b3a3e",
  900: "#082b2e",
  950: "#041a1c",
};

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      // Mã nguồn dùng cả emerald-* và teal-*: trỏ cả hai về cùng một thang
      colors: { emerald: brand, teal: brand },
    },
  },
  plugins: [],
};
