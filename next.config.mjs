/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  //Optimization start
  compiler: {
    removeConsole: process.env.NODE_ENV === "production",
  },
  experimental: {
    optimizePackageImports: ["echarts", "echarts-for-react", "lucide-react", "recharts", "chart.js"],
  },
  //Optimization end
};

export default nextConfig;
