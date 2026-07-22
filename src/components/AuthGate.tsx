import { SignedIn, SignedOut, SignIn } from '@clerk/clerk-react';
import { AppStateProvider } from '../context/AppState';
import App from '../App';

export function AuthGate() {
  return (
    <>
      <SignedOut>
        <div className="flex min-h-svh items-center justify-center px-4 py-8">
          <div className="w-full max-w-sm space-y-6">
            <h1 className="text-center font-display text-xl tracking-wide text-sand-200">
              🎣 Shel's Fishing Dashboard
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
