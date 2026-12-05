import React from 'react';
import { createRouteMetadata } from '@/lib/seo';

export const metadata = createRouteMetadata({
  title: 'বেতন ও ফি স্ট্যাটাস (Fee & Payment History)',
  description:
    'বর্ণমালা আইডিয়াল স্কুলের শিক্ষার্থীদের ১২ মাসের বেতন বক্স (Paid/Unpaid), পরীক্ষার ফি স্ট্যাটাস এবং পরিশোধিত পেমেন্ট হিস্ট্রি ও রসিদ বিবরণী দেখুন।',
  path: '/fee-payment',
  keywords: ['Student Fee Status', 'Monthly Fee History', 'Paid Unpaid Fees'],
});

export default function FeePaymentLayout({ children }: { children: React.ReactNode }) {
  return children;
}
