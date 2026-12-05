import React from 'react';
import { createRouteMetadata } from '@/lib/seo';

export const metadata = createRouteMetadata({
  title: 'Accountant Portal',
  description: 'Bornomala Ideal School Finance & Fee Collection Portal.',
  path: '/accountant',
  noIndex: true,
});

export default function AccountantLayout({ children }: { children: React.ReactNode }) {
  return children;
}
