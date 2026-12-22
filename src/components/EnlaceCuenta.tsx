"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, type ComponentProps } from "react";
import { conVolver } from "@/lib/volver";

type Props = Omit<ComponentProps<typeof Link>, "href"> & { href: "/login" | "/registro" };

function EnlaceConVolver({ href, ...resto }: Props) {
  const volver = useSearchParams().get("volver");
  return <Link href={conVolver(href, volver)} {...resto} />;
}

// Link entre login y registro que no pierde a dónde hay que volver.
export default function EnlaceCuenta(props: Props) {
  return (
    <Suspense fallback={<Link {...props} />}>
      <EnlaceConVolver {...props} />
    </Suspense>
  );
}
