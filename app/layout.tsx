import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'CodePocket — Developer Toolbox',
  description: 'A lightweight, privacy-focused developer toolbox. JSON formatter, Regex playground, Color toolkit, and Fake API generator — all in the browser.',
  keywords: 'developer tools, JSON formatter, regex playground, color picker, fake API generator',
  authors: [{ name: 'CodePocket' }],
  robots: 'noindex',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
