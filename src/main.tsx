import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { ClerkProvider } from '@clerk/clerk-react'
import 'leaflet/dist/leaflet.css'
import './index.css'
import { AuthGate } from './components/AuthGate.tsx'

const clerkPublishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY
if (!clerkPublishableKey) {
  throw new Error('VITE_CLERK_PUBLISHABLE_KEY is not set (see .env.example)')
}

// Matches Clerk's sign-in card and account menu to the theme in index.css.
const clerkAppearance = {
  variables: {
    colorPrimary: '#ffa033',
    colorTextOnPrimaryBackground: '#041418',
    colorBackground: '#0d2a33',
    colorInputBackground: '#17404c',
    colorInputText: '#f3f7f6',
    colorText: '#f3f7f6',
    colorTextSecondary: '#a9c0c4',
    colorNeutral: '#f3f7f6',
    colorDanger: '#ff8f7a',
    borderRadius: '1rem',
    fontFamily: '"Manrope Variable", ui-sans-serif, system-ui, sans-serif',
  },
}

// Clerk's default wording uses the name of the app in its dashboard. Setting it
// here keeps the sign-in screens right whatever that is called.
const APP_NAME = 'Reel-ality Check'
const clerkLocalization = {
  signIn: { start: { title: `Sign in to ${APP_NAME}`, titleCombined: `Continue to ${APP_NAME}` } },
  signUp: { start: { titleCombined: `Continue to ${APP_NAME}` } },
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <ClerkProvider publishableKey={clerkPublishableKey} afterSignOutUrl="/" appearance={clerkAppearance} localization={clerkLocalization}>
        <AuthGate />
      </ClerkProvider>
    </BrowserRouter>
  </StrictMode>,
)
