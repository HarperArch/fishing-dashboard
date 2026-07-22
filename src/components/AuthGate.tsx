import { SignedIn, SignedOut, SignIn } from '@clerk/clerk-react';
import { AppStateProvider } from '../context/AppState';
import App from '../App';

export function AuthGate() {
  return (
    <>
      <SignedOut>
        <div className="flex min-h-svh items-center justify-center px-4 py-8">
          <div className="w-full max-w-sm space-y-6">
            <h1 className="text-center font-display text-xl tracking-wide bg-gradient-to-r from-sand-200 to-teal-300 bg-clip-text text-transparent">
              Reel-ality Check
            </h1>
            <SignIn routing="virtual" />
          </div>
        </div>
      </SignedOut>
      <SignedIn>
        <AppStateProvider>
          <App />
        </AppStateProvider>
      </SignedIn>
    </>
  );
}
