"use client";

import { OTPInput, OTPInputContext } from "input-otp";
import { useContext, type ComponentProps } from "react";

import { cn } from "@/lib/utils";

/**
 * Por dentro es un solo campo: se puede pegar el código entero y el teclado
 * puede sugerirlo. Las casillas son solo dibujo.
 */
function InputOTP({ containerClassName, ...props }: ComponentProps<typeof OTPInput>) {
  return (
    <OTPInput
      data-slot="input-otp"
      containerClassName={cn("group flex gap-2 has-disabled:opacity-55", containerClassName)}
      spellCheck={false}
      {...props}
    />
  );
}

function InputOTPSlot({
  index,
  invalido,
  className,
}: {
  index: number;
  invalido?: boolean;
  className?: string;
}) {
  const { char, hasFakeCaret, isActive } = useContext(OTPInputContext).slots[index] ?? {};

  return (
    <div
      data-slot="input-otp-slot"
      className={cn(
        "relative flex h-15 flex-1 items-center justify-center rounded-lg border-[1.5px] border-input bg-background font-heading text-[1.75rem] font-bold transition-colors",
        isActive && "border-ring outline-3 outline-ring",
        invalido && "border-destructive bg-error-suave",
        className,
      )}
    >
      {char}
      {hasFakeCaret && (
        <span aria-hidden className="absolute h-7 w-0.5 animate-caret-blink bg-foreground" />
      )}
    </div>
  );
}

export { InputOTP, InputOTPSlot };
