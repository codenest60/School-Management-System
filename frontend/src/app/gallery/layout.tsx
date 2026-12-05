import React from 'react';
import { createRouteMetadata } from '@/lib/seo';

export const metadata = createRouteMetadata({
  title: 'ফটো গ্যালারি (Campus Photo Gallery)',
  description:
    'বর্ণমালা আইডিয়াল স্কুল, খাগড়াছড়ির ক্যাম্পাস, বার্ষিক অনুষ্ঠান, ক্রীড়া ও শিক্ষা কার্যক্রমের সকল ছবি দেখুন।',
  path: '/gallery',
  keywords: ['School Gallery', 'Bornomala Campus Photos', 'School Events'],
});

export default function GalleryLayout({ children }: { children: React.ReactNode }) {
  return children;
}
