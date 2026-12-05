import React from 'react';
import { createRouteMetadata } from '@/lib/seo';

export const metadata = createRouteMetadata({
  title: 'পোর্টাল লগইন (Portal Sign In)',
  description: 'Authorized staff, teacher, accountant, and administration login portal.',
  path: '/login',
  noIndex: true,
});

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
