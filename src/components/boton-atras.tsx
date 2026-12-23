"use client";

import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { useRouter } from "next/navigation";

/**
 * Vuelve a la pantalla anterior de la app. Si la persona llegó directo por un
 * enlace, no hay anterior y va a `href`.
 */
export function BotonAtras({ href = "/" }: { href?: string }) {
  const router = useRouter();

  return (
    <Link
      href={href}
      aria-label="Volver"
      onClick={(evento) => {
        const { navigation } = window as { navigation?: { canGoBack: boolean } };
        if (navigation?.canGoBack) {
          evento.preventDefault();
          router.back();
        }
      }}
      className="-ml-2.5 flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-secondary"
    >
      <ArrowLeftIcon aria-hidden weight="bold" className="size-6" />
    </Link>
  );
}
