import { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const nextConfig: NextConfig = {
  // The embedded Postgres for local development is loaded at runtime, never bundled.
  serverExternalPackages: ["@electric-sql/pglite"],
  // The progress card picture reads its fonts from disk.
  outputFileTracingIncludes: { "/api/card": ["./src/shared/fonts/*.ttf"] },
};

const withNextIntl = createNextIntlPlugin();
export default withNextIntl(nextConfig);