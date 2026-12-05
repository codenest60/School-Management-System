import React from 'react';
import { createRouteMetadata } from '@/lib/seo';

export const metadata = createRouteMetadata({
  title: 'Admin Portal',
  description: 'Bornomala Ideal School Administration Portal.',
  path: '/admin',
  noIndex: true,
});

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
