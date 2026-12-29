import type { NextConfig } from "next";

const config: NextConfig = {
  transpilePackages: ["@voice/shared"],
  poweredByHeader: false,
  agentRules: false, // stop `next dev` writing AI assistant notes (AGENTS.md) into the repo
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "microphone=(self), camera=()" },
        ],
      },
    ];
  },
};
export default config;
