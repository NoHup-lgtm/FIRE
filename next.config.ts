import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // Pacotes que usam módulos nativos do Node.js (net, tls, crypto)
  // não podem ser bundlados pelo Next.js — devem ser resolvidos em runtime
  serverExternalPackages: ["pg", "@prisma/adapter-pg", "@prisma/client", "bcryptjs"],
};

export default nextConfig;
