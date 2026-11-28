const bp = process.env.NEXT_PUBLIC_BASE_PATH || '';
export default { output: 'export', basePath: bp, assetPrefix: bp || undefined, images: { unoptimized: true },
  typescript: { ignoreBuildErrors: true }, eslint: { ignoreDuringBuilds: true } };
