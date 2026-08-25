const path = require('path');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  outputFileTracingRoot: path.join(__dirname, '../../'),
  transpilePackages: [
    '@domate/types',
    '@domate/utils',
    '@domate/config',
    '@domate/contracts',
    '@domate/nlp',
  ],
};

module.exports = nextConfig;
