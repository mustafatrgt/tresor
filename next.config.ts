import type {NextConfig} from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Allow this computer's LAN address for same-Wi-Fi phone development only.
  allowedDevOrigins: ['192.168.1.36'],
  // Both layers must accept the 20 MB photo selection plus multipart overhead.
  experimental: {proxyClientMaxBodySize: '25mb', serverActions: {bodySizeLimit: '25mb'}},
  // Keep local production builds from rewriting files used by the running dev server.
  // Vercel reads the build from .next, so its builds keep the default folder.
  distDir: process.env.NODE_ENV === 'development' || process.env.VERCEL ? '.next' : '.next-build',
  // The special-days page was retired: old links and bookmarks land on the collection instead of a 404.
  async redirects() {
    return [
      {source: '/ozel-gunler', destination: '/koleksiyonlar', permanent: true},
      {source: '/tr/ozel-gunler', destination: '/koleksiyonlar', permanent: true},
      {source: '/en/occasions', destination: '/en/collections', permanent: true}
    ];
  },
  async headers() {
    return [{source: "/:path*", headers: [
      {key: "X-Content-Type-Options", value: "nosniff"},
      // Ödeme ve yönetim sayfaları başka bir sitenin çerçevesine gömülemesin (clickjacking)
      {key: "X-Frame-Options", value: "DENY"},
      // No plugins, no <base> hijacking, forms only post back to this site. Scripts are not restricted: a nonce-based
      // script-src would make every page dynamic and lose static generation.
      {key: "Content-Security-Policy", value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'"},
      // Browsers that once reached the shop over HTTPS never fall back to plain HTTP (ignored on http://localhost).
      {key: "Strict-Transport-Security", value: "max-age=63072000"},
      {key: "Referrer-Policy", value: "strict-origin-when-cross-origin"},
      {key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()"}
    ]}];
  },
  // The packaging mockup's print textures are read from disk by a staff-only route, not served from public/.
  outputFileTracingIncludes: {'/*/panel/ambalaj/*/doku/*': ['./private/ambalaj/**/*']},
  images: {
    // Ürün görselleri modern formatlarda servis edilsin
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [{protocol:'https',hostname:'liccbqsjmdqftwftxmbf.supabase.co',pathname:'/storage/v1/object/public/product-media/**'},{protocol:'https',hostname:'liccbqsjmdqftwftxmbf.supabase.co',pathname:'/storage/v1/object/public/avatars/**'}]
  }
};

// i18n istek yapılandırmasını (src/i18n/request.ts) bağlar
const withNextIntl = createNextIntlPlugin();

export default withNextIntl(nextConfig);
