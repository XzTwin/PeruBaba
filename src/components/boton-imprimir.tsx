"use client";

import { PrinterIcon } from "@phosphor-icons/react/dist/ssr";

import { Button } from "./ui/button";

export const BotonImprimir = ({ children }: { children: string }) => (
  <Button variant="outline" onClick={() => window.print()} className="w-full print:hidden sm:w-auto">
    <PrinterIcon aria-hidden weight="bold" />
    {children}
  </Button>
);
