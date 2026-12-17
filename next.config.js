/** @type {import('next').NextConfig} */
module.exports = {
  eslint: { ignoreDuringBuilds: true },
  poweredByHeader: false,
  experimental: { serverActions: { bodySizeLimit: '4mb' } },
  images: { unoptimized: true },
  async headers() {
    return [{ source: '/admin/:path*', headers: [
      { key: 'X-Frame-Options', value: 'DENY' }, { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
      { key: 'Cache-Control', value: 'no-store' }] }];
  },
};
