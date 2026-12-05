"use client";

import { useEffect, useState } from "react";

type Props = {
  /** Auth.js route, e.g. `/api/auth/signin/google` or `/api/auth/signout`. */
  action: string;
  callbackUrl: string;
  children: React.ReactNode;
  className?: string;
  buttonClassName?: string;
};

/**
 * POST direto ao handler HTTP do Auth.js.
 * Evita `signIn()`/`signOut()` em Server Action — quebram no Next.js 16
 * (pedido sintético via createActionURL) enquanto `/api/auth/*` funciona.
 */
export function AuthJsForm({
  action,
  callbackUrl,
  children,
  className,
  buttonClassName,
}: Props) {
  const [csrfToken, setCsrfToken] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/csrf")
      .then((res) => res.json())
      .then((data: { csrfToken?: string }) => {
        if (!cancelled && data.csrfToken) {
          setCsrfToken(data.csrfToken);
        }
      })
      .catch(() => {
        /* botão permanece desabilitado */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <form action={action} method="POST" className={className}>
      <input type="hidden" name="csrfToken" value={csrfToken} />
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      <button type="submit" disabled={!csrfToken} className={buttonClassName}>
        {children}
      </button>
    </form>
  );
}
