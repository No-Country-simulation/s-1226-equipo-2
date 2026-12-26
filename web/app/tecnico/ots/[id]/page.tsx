import { OtDetalleScreen } from "./_components/ot-detalle-screen";

type Props = { params: Promise<{ id: string }> };

export default async function OtDetallePage({ params }: Props) {
  const { id } = await params;
  return <OtDetalleScreen otId={id} />;
}
