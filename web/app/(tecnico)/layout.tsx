import type { ReactNode } from "react";

export default function TecnicoLayout({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto min-h-screen w-full max-w-[430px] bg-ff-bg shadow-sm">
      {children}
    </main>
  );
}
