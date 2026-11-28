import './globals.css';
import Header from '@/components/Header';
import AuthModal from '@/components/AuthModal';
import BlackWeekBanner from '@/components/BlackWeekBanner';

export const metadata = {
  title: 'Vascarin Beauty',
  description: 'Sua loja de perfumes e cosméticos',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="bg-white text-gray-900 antialiased">
        <BlackWeekBanner />
        <Header />
        {children}
        <AuthModal />
      </body>
    </html>
  );
}