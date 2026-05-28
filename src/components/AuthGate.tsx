import { type ReactNode } from 'react';

interface AuthGateProps {
  children: ReactNode;
}

export function AuthGate({ children }: AuthGateProps) {
  // Authentication is now bypassed as we use the Python Yahoo Finance backend
  return <>{children}</>;
}
