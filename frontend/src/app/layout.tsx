import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'SkillVaani — Learn a Skill, Not a Language',
  description:
    'Voice-first vocational learning platform powered by Sarvam AI (Bulbul TTS, Saaras STT, and Token Factory models).',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Yrsa:wght@600;700&family=Merriweather+Sans:wght@400;600;700&family=Spline+Sans+Mono:wght@600&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block"
          rel="stylesheet"
        />
      </head>
      <body className="bg-light-surface text-light-on-surface font-body antialiased min-h-screen">
        {children}
      </body>
    </html>
  );
}
