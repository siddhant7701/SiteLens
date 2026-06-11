/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  images: { unoptimized: true },
  // Crawler libs run only on the server
  experimental: { serverComponentsExternalPackages: ['exceljs'] },
};

export default nextConfig;
