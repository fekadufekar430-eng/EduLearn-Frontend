import { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import api from '../../services/api';

const GSI_SCRIPT_ID = 'google-identity-services-script';
const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

const BUTTON_LABELS = {
  signin_with: 'Sign in with Google',
  signup_with: 'Sign up with Google',
  continue_with: 'Continue with Google',
};

let gsiLoadPromise = null;
let cachedClientId = '';

function GoogleIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
      />
    </svg>
  );
}

function loadGoogleIdentityScript() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window is unavailable.'));
  }

  if (window.google?.accounts?.id) {
    return Promise.resolve(window.google);
  }

  if (gsiLoadPromise) {
    return gsiLoadPromise;
  }

  gsiLoadPromise = new Promise((resolve, reject) => {
    const existing = document.getElementById(GSI_SCRIPT_ID);
    if (existing) {
      existing.addEventListener('load', () => resolve(window.google));
      existing.addEventListener('error', () => {
        gsiLoadPromise = null;
        reject(new Error('Failed to load Google script.'));
      });
      return;
    }

    const script = document.createElement('script');
    script.id = GSI_SCRIPT_ID;
    script.src = GSI_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.google?.accounts?.id) {
        resolve(window.google);
      } else {
        gsiLoadPromise = null;
        reject(new Error('Google Identity Services did not initialize.'));
      }
    };
    script.onerror = () => {
      gsiLoadPromise = null;
      reject(new Error('Failed to load Google Identity Services.'));
    };
    document.head.appendChild(script);
  });

  return gsiLoadPromise;
}

async function resolveGoogleClientId() {
  const envId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
  if (envId) return envId;
  if (cachedClientId) return cachedClientId;

  try {
    const res = await api.get('/auth/google/config');
    const data = res.data?.data || {};
    const id = data.enabled && data.client_id ? String(data.client_id).trim() : '';
    if (id) cachedClientId = id;
    return id;
  } catch {
    return '';
  }
}

export default function GoogleAuthButton({
  onCredential,
  onError,
  disabled = false,
  text = 'continue_with', // 'signin_with' | 'signup_with' | 'continue_with'
  dividerLabel = 'or',
  showDivider = true,
}) {
  const wrapperRef = useRef(null);
  const buttonRef = useRef(null);
  const onCredentialRef = useRef(onCredential);
  const onErrorRef = useRef(onError);

  const [clientId, setClientId] = useState(null); // null = checking, '' = not configured
  const [ready, setReady] = useState(false);
  const [scriptFailed, setScriptFailed] = useState(false);

  useEffect(() => {
    onCredentialRef.current = onCredential;
    onErrorRef.current = onError;
  }, [onCredential, onError]);

  useEffect(() => {
    let active = true;

    resolveGoogleClientId().then((id) => {
      if (active) setClientId(id || '');
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!clientId || !buttonRef.current) return undefined;

    let active = true;
    setScriptFailed(false);

    loadGoogleIdentityScript()
      .then((google) => {
        if (!active || !buttonRef.current || !google?.accounts?.id) return;

        google.accounts.id.initialize({
          client_id: clientId,
          callback: (response) => {
            if (response?.credential) {
              onCredentialRef.current?.(response.credential);
            } else {
              onErrorRef.current?.('Google did not return a valid sign-in credential.');
            }
          },
          auto_select: false,
          cancel_on_tap_outside: true,
        });

        const measuredWidth = wrapperRef.current?.offsetWidth || 320;
        const buttonWidth = Math.max(220, Math.min(400, Math.floor(measuredWidth)));

        buttonRef.current.innerHTML = '';
        google.accounts.id.renderButton(buttonRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text,
          shape: 'rectangular',
          logo_alignment: 'left',
          width: buttonWidth,
        });

        setReady(true);
      })
      .catch(() => {
        if (active) {
          setReady(false);
          setScriptFailed(true);
        }
      });

    return () => {
      active = false;
    };
  }, [clientId, text]);

  const handleFallbackClick = () => {
    if (disabled || clientId === null) return;

    if (!clientId) {
      onErrorRef.current?.(
        'Google Sign-In is not configured yet. Add GOOGLE_CLIENT_ID to Server/.env and restart the server.'
      );
      return;
    }

    if (scriptFailed) {
      onErrorRef.current?.(
        'Could not load Google Sign-In. Check your internet connection and refresh the page.'
      );
    }
  };

  const label = BUTTON_LABELS[text] || BUTTON_LABELS.continue_with;
  const isChecking = clientId === null;
  const isLoadingGsi = Boolean(clientId) && !ready && !scriptFailed;

  return (
    <div ref={wrapperRef} className="w-full">
      {showDivider && (
        <div className="my-4 flex items-center gap-3">
          <span className="h-px flex-1 bg-slate-200/80" />
          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            {dividerLabel}
          </span>
          <span className="h-px flex-1 bg-slate-200/80" />
        </div>
      )}

      <div className="relative flex min-h-[42px] w-full items-center justify-center">
        {!ready && (
          <button
            type="button"
            disabled={disabled || isChecking || isLoadingGsi}
            onClick={handleFallbackClick}
            className="flex h-10 w-full items-center justify-center gap-2.5 rounded-lg border border-slate-200 bg-white px-4 text-xs font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            {isLoadingGsi ? (
              <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
            ) : (
              <GoogleIcon />
            )}
            <span>{label}</span>
          </button>
        )}

        <div
          ref={buttonRef}
          className={`flex w-full justify-center overflow-hidden ${ready ? '' : 'hidden'} ${
            disabled ? 'pointer-events-none opacity-60' : ''
          }`}
        />

        {disabled && ready && (
          <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-white/70">
            <Loader2 className="h-4 w-4 animate-spin text-brand-600" />
          </div>
        )}
      </div>
    </div>
  );
}