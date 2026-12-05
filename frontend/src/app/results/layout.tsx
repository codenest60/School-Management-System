import React from 'react';
import { createRouteMetadata } from '@/lib/seo';

export const metadata = createRouteMetadata({
  title: 'পরীক্ষার ফলাফল ও মার্কশিট (Exam Results)',
  description:
    'শ্রেণি, শাখা, পরীক্ষা এবং রোল নম্বর দিয়ে বর্ণমালা আইডিয়াল স্কুলের শিক্ষার্থীদের একাডেমিক ফলাফল, জিপিএ ও ডিজিটাল মার্কশিট দেখুন এবং প্রিন্ট করুন।',
  path: '/results',
  keywords: ['Exam Result Lookup', 'Digital Marksheet', 'School GPA Transcript'],
});

export default function ResultsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
