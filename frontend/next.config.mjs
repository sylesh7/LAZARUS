/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  poweredByHeader: false,
  experimental: {
    // Two root layouts, (site) and (app), so the 404 for unknown URLs is app/global-not-found.tsx.
    globalNotFound: true,
  },
};
export default nextConfig;
