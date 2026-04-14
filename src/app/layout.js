import './globals.css';

export const metadata = {
  title: 'The Bounty Hunter — Automated Website Audit',
  description: 'Find underperforming business websites. Audit. Score. Pitch.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#FAFAFA]">{children}</body>
    </html>
  );
}
