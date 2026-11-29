import constants from 'next/constants.js';

/** @type {import('next').NextConfig} */
export default function nextConfig(phase) {
  const isDev = phase === constants.PHASE_DEVELOPMENT_SERVER;
  return {
    ...(isDev ? {} : { output: 'export' }),
    reactStrictMode: true,
    images: {
      unoptimized: true
    }
  };
}
