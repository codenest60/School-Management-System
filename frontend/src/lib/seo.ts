import type { Metadata } from 'next';

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || 'https://bornomalaschool.netlify.app';

export const SCHOOL_NAME_EN = 'Bornomala Ideal School';
export const SCHOOL_NAME_BN = 'বর্ণমালা আইডিয়াল স্কুল';
export const SCHOOL_TAGLINE =
  'খাগড়াছড়ির একটি অন্যতম আধুনিক ও ডিজিটাল শিক্ষাপ্রতিষ্ঠান';

export const BASE_SEO_KEYWORDS = [
  'Bornomala Ideal School',
  'বর্ণমালা আইডিয়াল স্কুল',
  'Khagrachari school',
  'খাগড়াছড়ি স্কুল',
  'School Management System Bangladesh',
  'Online Fee Payment School',
  'Exam Results Marksheet Khagrachari',
  'Online Admission Bornomala',
  'Class Routine Exam Routine',
];

interface RouteMetadataInput {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  noIndex?: boolean;
}

/**
 * Generates consistent route-level Next.js Metadata with OpenGraph, Twitter,
 * canonical URL, and indexing rules.
 */
export function createRouteMetadata({
  title,
  description,
  path,
  keywords = [],
  noIndex = false,
}: RouteMetadataInput): Metadata {
  const fullUrl = `${SITE_URL}${path === '/' ? '' : path}`;
  return {
    title,
    description,
    keywords: [...BASE_SEO_KEYWORDS, ...keywords],
    alternates: {
      canonical: path,
    },
    robots: noIndex
      ? { index: false, follow: false }
      : {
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
      title: `${title} | ${SCHOOL_NAME_EN}`,
      description,
      url: fullUrl,
      siteName: `${SCHOOL_NAME_BN} (${SCHOOL_NAME_EN})`,
      locale: 'bn_BD',
      alternateLocale: ['en_US'],
      type: 'website',
      images: [
        {
          url: '/school_logo.jpeg',
          width: 800,
          height: 800,
          alt: `${SCHOOL_NAME_EN} Logo`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | ${SCHOOL_NAME_EN}`,
      description,
      images: ['/school_logo.jpeg'],
    },
  };
}
