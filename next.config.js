/** @type {import('next').NextConfig} */
const nextConfig = {
  // Build a fully static site into ./out: no server, deployable on any free
  // static host (Vercel, Netlify, Cloudflare Pages, GitHub Pages…).
  output: "export",
  reactStrictMode: true,
};

export default nextConfig;
