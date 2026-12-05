import { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../shared/Button';
import { LoadingSpinner } from '../shared/LoadingSpinner';
import './WelcomeScreen.css';

function signInErrorMessage(err: unknown): string | null {
  const code = typeof err === 'object' && err !== null && 'code' in err ? String(err.code) : '';
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Sign-in window was closed before finishing. If it stayed blank, your network may be blocking Google sign-in. Try again or switch networks.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in popup. Allow popups for this site and try again.';
    case 'auth/network-request-failed':
    case 'auth/timeout':
      return "Couldn't reach Google sign-in. Check your connection and try again.";
    case 'auth/unauthorized-domain':
      return "This site isn't authorized for sign-in yet (Firebase authorized domains).";
    default:
      return `Failed to sign in. Please try again.${code ? ` (${code})` : ''}`;
  }
}

export function WelcomeScreen() {
  const { signIn } = useAuth();
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSignIn = async () => {
    setIsSigningIn(true);
    setError(null);
    
    try {
      await signIn();
    } catch (err) {
      console.error('Sign in error:', err);
      const message = signInErrorMessage(err);
      if (message) setError(message);
    } finally {
      setIsSigningIn(false);
    }
  };

  return (
    <div className="welcome-screen">
      <div className="welcome-container">
        <div className="welcome-brand" aria-hidden="true">
          <span style={{ background: '#4285F4' }} />
          <span style={{ background: '#EA4335' }} />
          <span style={{ background: '#FBBC05' }} />
          <span style={{ background: '#34A853' }} />
        </div>
        <div className="welcome-heading">
          <p className="welcome-eyebrow">GDG · DevFest</p>
          <h1 className="welcome-title">DevFest Memories</h1>
          <p className="welcome-subtitle">
            Every photo and clip from every DevFest, saved in albums by year.
          </p>
        </div>
        
        {error && (
          <div className="welcome-error">
            {error}
          </div>
        )}

        <Button
          onClick={handleSignIn}
          disabled={isSigningIn}
          className="welcome-button"
        >
          {isSigningIn ? (
            <>
              <LoadingSpinner size="small" />
              <span>Signing in...</span>
            </>
          ) : (
            <>
              <span className="google-icon">G</span>
              <span>sign in with google</span>
            </>
          )}
        </Button>

        <a
          className="welcome-repo-link"
          href="https://github.com/Lycan-Xx/GDG-post"
          target="_blank"
          rel="noopener noreferrer"
        >
          <svg viewBox="0 0 16 16" width="20" height="20" aria-hidden="true" fill="currentColor">
            <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
          </svg>
          <span>View the code on GitHub</span>
        </a>
      </div>
    </div>
  );
}
