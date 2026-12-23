import { SealCheckIcon } from "@phosphor-icons/react/dist/ssr";

export function SelloVerificado() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-hoja-suave py-1 pr-3 pl-2 text-sm font-semibold text-hoja">
      <SealCheckIcon aria-hidden weight="fill" className="size-5" />
      Verificado
    </span>
  );
}
