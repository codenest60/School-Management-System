import React from 'react';
import { createRouteMetadata } from '@/lib/seo';

export const metadata = createRouteMetadata({
  title: 'ক্লাস রুটিন (Class Routine)',
  description:
    'বর্ণমালা আইডিয়াল স্কুলের প্রথম থেকে দশম শ্রেণির দৈনিক ক্লাস রুটিন, বিষয় ও শিক্ষক তালিকা দেখুন।',
  path: '/class-routine',
  keywords: ['Class Routine', 'School Timetable', 'Daily Schedule'],
});

export default function ClassRoutineLayout({ children }: { children: React.ReactNode }) {
  return children;
}
