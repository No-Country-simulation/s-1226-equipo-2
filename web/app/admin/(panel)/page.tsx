import { Suspense } from "react";
import { OtsList } from "./_components/ots-list";

export default function AdminHomePage() {
  return (
    <Suspense fallback={<div className="p-4 text-sm text-ff-text-muted">Cargando OTs...</div>}>
      <OtsList />
    </Suspense>
  );
}
