/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@leanloop/core", "@leanloop/db", "@leanloop/analysis"],
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
