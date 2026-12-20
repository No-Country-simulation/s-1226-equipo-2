import type { ReactNode } from "react";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-ff-bg">
      <header className="flex h-[72px] items-center border-b border-ff-border bg-ff-surface px-8">
        <span className="font-semibold">FieldFlow Admin</span>
      </header>
      <main className="mx-auto w-full max-w-[1440px] p-8">{children}</main>
    </div>
  );
}
