import { Playfair_Display, DM_Sans } from 'next/font/google';
import { Toaster } from 'react-hot-toast';
import './globals.css';

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-body',
  display: 'swap',
});

export const metadata = {
  title: 'FreshEats — Delicious Food Delivered',
  description: 'Order fresh, delicious food delivered right to your door.',
  keywords: 'food delivery, fresh food, order online, Nigerian food',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${playfair.variable} ${dmSans.variable}`}>
      <body className="font-body bg-dark-900 text-white antialiased">
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#1c1c1c',
              color: '#fff',
              border: '1px solid #333',
              borderRadius: '12px',
              fontFamily: 'var(--font-body)',
            },
            success: {
              iconTheme: { primary: '#fb8c0a', secondary: '#fff' },
            },
          }}
        />
      </body>
    </html>
  );
}
