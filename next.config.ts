import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
    ],
  },
  // This is required to make 'async_hooks' resolve correctly.
  webpack: (config, { webpack, isServer, nextRuntime }) => {
    if (isServer && nextRuntime === "nodejs") {
      config.plugins.push(
        new webpack.BannerPlugin({
          banner: "var import_async_hooks=require('async_hooks');",
          raw: true,
        }),
      );
    }
    return config
  },
};

export default nextConfig;
