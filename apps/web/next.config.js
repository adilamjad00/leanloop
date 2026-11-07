/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@leanloop/core", "@leanloop/db"],
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
