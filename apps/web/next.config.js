const createNextIntlPlugin = require('next-intl/plugin');

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  experimental: {
    optimizePackageImports: [
      'lucide-react',
      'framer-motion',
      'gsap',
      'zod',
      'clsx',
      'tailwind-merge',
      '@supabase/supabase-js',
      '@supabase/ssr',
    ],
  },
  async redirects() {
    return [
      { source: '/projects', destination: '/app/practice', permanent: false },
      { source: '/projects/:path*', destination: '/app/practice', permanent: false },
      { source: '/projects-proof', destination: '/app/practice', permanent: false },
      { source: '/projects-proof/:path*', destination: '/app/practice', permanent: false },
      { source: '/app/projects', destination: '/app/practice', permanent: false },
      { source: '/app/projects/:path*', destination: '/app/practice', permanent: false },
      { source: '/app/skill-proof/projects', destination: '/app/practice', permanent: false },
      { source: '/practice', destination: '/app/practice', permanent: false },
    ];
  },
};

module.exports = withNextIntl(nextConfig);
