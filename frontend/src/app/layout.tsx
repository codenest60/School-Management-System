import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Bornomala Ideal School - Smart School Management System (SMS & ERP)",
  description: "Comprehensive School Management ERP platform for Bornomala Ideal School, Mehedibag, Gonjopara Road, Khagrachari Sadar, Khagrachari - 4400. Featuring student tracking, fee collection, attendance, and role portals.",
  icons: {
    icon: "/school_logo.jpeg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased min-h-dvh">
        {children}
      </body>
    </html>
  );
}
