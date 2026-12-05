import React from 'react';
import { createRouteMetadata } from '@/lib/seo';

export const metadata = createRouteMetadata({
  title: 'Super Admin Control',
  description: 'Bornomala Ideal School Root System Governance.',
  path: '/super-admin',
  noIndex: true,
});

export default function SuperAdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
