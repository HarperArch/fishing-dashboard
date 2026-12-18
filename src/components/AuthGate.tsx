import { SignedIn, SignedOut, SignIn } from '@clerk/clerk-react';
import { AppStateProvider } from '../context/AppState';
import { SPOT_PHOTOS } from '../lib/spotPhotos';
import App from '../App';

export function AuthGate() {
  return (
    <>
      <SignedOut>
        <div className="relative isolate flex min-h-svh flex-col items-center justify-center gap-8 px-4 py-8">
          <img src={SPOT_PHOTOS.dock} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-b from-deep-950/50 to-deep-950/90" />
          <h1 className="text-center text-4xl leading-tight tracking-tight text-ink">
            <span className="block font-light">Know before you go</span>
            <span className="block font-bold">Reel-ality Check</span>
          </h1>
          <SignIn routing="virtual" />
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
