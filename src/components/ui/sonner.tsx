"use client";

import { CheckCircleIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { Toaster as Sonner } from "sonner";

/**
 * Avisos breves de que algo salió bien o mal. En el celular aparecen arriba, lejos
 * del pulgar. En escritorio, a la derecha y debajo del menú, para no taparlo.
 */
function Toaster() {
  return (
    <Sonner
      theme="light"
      position="top-right"
      offset={{ top: "5.25rem", right: "1.5rem" }}
      visibleToasts={1}
      duration={4000}
      containerAriaLabel="Avisos"
      icons={{
        success: <CheckCircleIcon weight="fill" className="size-6 text-[#8fd6b8]" />,
        error: <WarningCircleIcon weight="fill" className="size-6 text-[#ffb4ab]" />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "flex w-(--width) items-center gap-3 rounded-lg bg-foreground px-4 py-3.5 text-base text-background shadow-lg",
          title: "font-heading font-bold",
          actionButton:
            "-my-2 -mr-2 ml-auto min-h-11 shrink-0 px-2 font-heading font-bold underline decoration-2 underline-offset-4",
        },
      }}
    />
  );
}

export { Toaster };
