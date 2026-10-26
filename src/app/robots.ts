import type {MetadataRoute} from 'next';
import {canIndex, siteUrl} from '@/lib/seo';
export default function robots(): MetadataRoute.Robots {return {rules: {userAgent: '*', ...(canIndex ? {allow: '/', disallow: ['/sepet', '/odeme', '/en/sepet', '/en/odeme']} : {disallow: '/'})}, sitemap: canIndex && siteUrl ? `${siteUrl}/sitemap.xml` : undefined};}
