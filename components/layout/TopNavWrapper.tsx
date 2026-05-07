'use client';

import { signOut } from 'next-auth/react';
import { TopNav } from './TopNav';

interface TopNavWrapperProps {
  userName: string;
  department?: string;
  isAdmin?: boolean;
}

export function TopNavWrapper({ userName, department, isAdmin }: TopNavWrapperProps) {
  const handleSignOut = () => {
    signOut({ callbackUrl: '/login' });
  };

  return (
    <TopNav
      userName={userName}
      department={department}
      isAdmin={isAdmin}
      onSignOut={handleSignOut}
    />
  );
}
