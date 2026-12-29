import { Suspense } from "react";
import { connection } from "next/server";
import { MisOtsScreen } from "./_components/mis-ots-screen";
import { hoyIso } from "@/lib/ots-ui";

async function MisOtsHoy() {
  await connection();
  return <MisOtsScreen hoy={hoyIso()} />;
}

export default function TecnicoHomePage() {
  return (
    <Suspense fallback={<div className="p-4 text-sm text-ff-text-muted">Cargando...</div>}>
      <MisOtsHoy />
    </Suspense>
  );
}
