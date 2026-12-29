import Link from "next/link";

/** Debajo de cada decisión nuestra que alguien puede creer injusta. */
export const PedirRevision = () => (
  <p className="mt-1">
    ¿Crees que nos equivocamos?{" "}
    <Link href="/libro-de-reclamaciones" className="font-bold underline underline-offset-4">
      Pide que lo revisemos
    </Link>
  </p>
);
