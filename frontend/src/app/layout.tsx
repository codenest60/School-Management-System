import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Bornomala Ideal School - Smart School Management System (SMS & ERP)",
  description: "Comprehensive School Management ERP platform for Bornomala Ideal School, Dhanmondi, Dhaka. Featuring student tracking, fee collection, attendance, and role portals.",
  icons: {
    icon: "/logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen">
        {children}
      </body>
    </html>
  );
}
