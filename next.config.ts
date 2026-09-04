import type {NextConfig} from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const nextConfig: NextConfig = {
  images: {
    // Ürün görselleri modern formatlarda servis edilsin
    formats: ['image/avif', 'image/webp']
  }
};

// i18n istek yapılandırmasını (src/i18n/request.ts) bağlar
const withNextIntl = createNextIntlPlugin();

export default withNextIntl(nextConfig);
