import type { Metadata, Viewport } from 'next';
import { Inter, Playfair_Display, Space_Grotesk, Cormorant_Garamond, DM_Sans, Manrope } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/lib/auth';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const playfair = Playfair_Display({ subsets: ['latin'], variable: '--font-playfair' });
const grotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-grotesk' });
const cormorant = Cormorant_Garamond({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-cormorant' });
const dmsans = DM_Sans({ subsets: ['latin'], variable: '--font-dmsans' });
const manrope = Manrope({ subsets: ['latin'], variable: '--font-manrope' });

export const metadata: Metadata = {
  title: 'Card — Your page, one tap away',
  description: 'An NFC card that opens your living profile page: links, contact, work and more.',
};

export const viewport: Viewport = { themeColor: '#0b0b0c', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const fonts = [inter, playfair, grotesk, cormorant, dmsans, manrope].map((f) => f.variable).join(' ');
  return (
    <html lang="en" className={fonts}>
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
