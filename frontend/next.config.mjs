import constants from 'next/constants.js';

/** @type {import('next').NextConfig} */
export default function nextConfig(phase) {
  const isDev = phase === constants.PHASE_DEVELOPMENT_SERVER;
  return {
    ...(isDev
      ? {
          onDemandEntries: {
            maxInactiveAge: 60 * 60 * 1000,
            pagesBufferLength: 15
          }
        }
      : { output: 'export' }),
    reactStrictMode: true,
    images: {
      unoptimized: true
    }
  };
}
