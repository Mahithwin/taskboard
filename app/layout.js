import './globals.css';

export const metadata = {
  title: 'Real-Time Task Board',
  description: 'A shared task board that syncs live across browsers over WebSocket.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
