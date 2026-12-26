import '../styles/globals.css';
import { AuthProvider } from '../hooks/useAuth';
import { ToastProvider } from '../hooks/useToast';

export const metadata = {
  title: 'BCBUZZ Connect — Product Demo Scheduling Platform',
  description:
    'Schedule live product demonstrations with our specialists across PulseCRM Pro, FlowDesk Analytics, and CloudShield Suite.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-[#fafafa] text-zinc-900">
        <AuthProvider>
          <ToastProvider>{children}</ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
