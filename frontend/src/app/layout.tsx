import type { Metadata, Viewport } from 'next';
import './globals.css';
import {
  BASE_SEO_KEYWORDS,
  SCHOOL_NAME_BN,
  SCHOOL_NAME_EN,
  SITE_URL,
} from '@/lib/seo';

const DEFAULT_TITLE = `${SCHOOL_NAME_BN} | ${SCHOOL_NAME_EN} — Khagrachari`;
const DEFAULT_DESCRIPTION =
  'বর্ণমালা আইডিয়াল স্কুল (Bornomala Ideal School), মেহেদীবাগ, গঞ্জপাড়া রোড, খাগড়াছড়ি সদর। অনলাইন ভর্তি, পরীক্ষার ফলাফল ও মার্কশিট, বেতন ও ফি পরিশোধ, ক্লাস রুটিন ও স্মার্ট স্কুল ইআরপি পোর্টাল।';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: DEFAULT_TITLE,
    template: `%s | ${SCHOOL_NAME_EN}`,
  },
  description: DEFAULT_DESCRIPTION,
  applicationName: 'Bornomala',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: 'Bornomala',
    statusBarStyle: 'default',
  },
  keywords: BASE_SEO_KEYWORDS,
  authors: [{ name: SCHOOL_NAME_EN }],
  creator: SCHOOL_NAME_EN,
  publisher: SCHOOL_NAME_EN,
  category: 'education',
  alternates: {
    canonical: '/',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'bn_BD',
    alternateLocale: ['en_US'],
    url: SITE_URL,
    siteName: `${SCHOOL_NAME_BN} (${SCHOOL_NAME_EN})`,
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: [
      {
        url: '/school_logo.jpeg',
        width: 800,
        height: 800,
        alt: 'Bornomala Ideal School Official Crest',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: ['/school_logo.jpeg'],
  },
  icons: {
    icon: [
      { url: '/school_logo.jpeg', type: 'image/jpeg' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: '/icon-192.png',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#059669',
};

const schoolStructuredData = {
  '@context': 'https://schema.org',
  '@type': 'School',
  name: SCHOOL_NAME_EN,
  alternateName: SCHOOL_NAME_BN,
  url: SITE_URL,
  logo: `${SITE_URL}/school_logo.jpeg`,
  image: `${SITE_URL}/school_logo.jpeg`,
  description: DEFAULT_DESCRIPTION,
  telephone: '+880 2-9876543',
  email: 'info@bornomala.edu.bd',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Mehedibag, Gonjopara Road, Khagrachari Sadar',
    addressLocality: 'Khagrachari',
    postalCode: '4400',
    addressCountry: 'BD',
  },
  sameAs: [
    `${SITE_URL}/results`,
    `${SITE_URL}/fee-payment`,
    `${SITE_URL}/class-routine`,
    `${SITE_URL}/exam-routine`,
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="bn">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schoolStructuredData) }}
        />
      </head>
      <body className="antialiased min-h-dvh">{children}</body>
    </html>
  );
}
