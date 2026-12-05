import React from 'react';
import { createRouteMetadata } from '@/lib/seo';

export const metadata = createRouteMetadata({
  title: 'Teacher Portal',
  description: 'Bornomala Ideal School Teacher Academic Portal.',
  path: '/teacher',
  noIndex: true,
});

export default function TeacherLayout({ children }: { children: React.ReactNode }) {
  return children;
}
