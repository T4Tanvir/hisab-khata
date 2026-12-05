import React from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/lib/query-client';
import { LanguageProvider } from '@/hooks/useLanguage';
import { PrivacyProvider } from '@/hooks/usePrivacy';

interface ProvidersProps {
  children: React.ReactNode;
}

export const Providers: React.FC<ProvidersProps> = ({ children }) => {
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <PrivacyProvider>{children}</PrivacyProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
};

