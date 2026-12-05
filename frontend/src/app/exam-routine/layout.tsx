import React from 'react';
import { createRouteMetadata } from '@/lib/seo';

export const metadata = createRouteMetadata({
  title: 'পরীক্ষার রুটিন (Exam Routine)',
  description:
    'বর্ণমালা আইডিয়াল স্কুলের অর্ধ-বার্ষিক, বার্ষিক ও মডেল টেস্ট পরীক্ষার সময়সূচি এবং প্রবেশপত্র সংক্রান্ত তথ্য।',
  path: '/exam-routine',
  keywords: ['Exam Routine', 'Exam Schedule', 'Board Preparation'],
});

export default function ExamRoutineLayout({ children }: { children: React.ReactNode }) {
  return children;
}
