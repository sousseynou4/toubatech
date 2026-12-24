/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Ancienne page « Bientôt disponible » : la boutique existe désormais.
  redirects: async () => [{ source: '/reconditionne', destination: '/boutique', permanent: true }],
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**' },
    ],
  },
};

module.exports = nextConfig;
