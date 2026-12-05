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
      </div>
    </div>
  );
}
