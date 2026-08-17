import type { ReactNode } from 'react';

interface MainLayoutProps {
  header: ReactNode;
  children: ReactNode;
}

export function MainLayout({ header, children }: MainLayoutProps) {
  return (
    <div className="main-layout">
      {header}
      <main className="main-layout__content">{children}</main>
    </div>
  );
}
