import { MisOtsScreen } from "./_components/mis-ots-screen";
import { hoyIso } from "@/lib/ots-ui";

export default function TecnicoHomePage() {
  return <MisOtsScreen hoy={hoyIso()} />;
}
