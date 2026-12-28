"use client";

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";

import { cn } from "@/lib/utils";

const Dialog = DialogPrimitive.Root;
const DialogTrigger = DialogPrimitive.Trigger;
const DialogClose = DialogPrimitive.Close;

function DialogTitle({ className, ...props }: DialogPrimitive.Title.Props) {
  return (
    <DialogPrimitive.Title
      className={cn("font-heading text-2xl leading-tight font-bold", className)}
      {...props}
    />
  );
}

/**
 * En el celular sube desde abajo, cerca del pulgar; en escritorio va al centro.
 * Con `completa` ocupa toda la pantalla.
 */
function DialogContent({
  className,
  completa = false,
  ...props
}: DialogPrimitive.Popup.Props & { completa?: boolean }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-black/55 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
      <DialogPrimitive.Popup
        className={cn(
          "fixed z-50 bg-background outline-none",
          completa
            ? "inset-0 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0"
            : "inset-x-0 bottom-0 flex max-h-[88dvh] flex-col rounded-t-2xl px-5 pt-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] transition-transform duration-250 ease-out data-ending-style:translate-y-full data-starting-style:translate-y-full sm:inset-auto sm:top-1/2 sm:left-1/2 sm:w-full sm:max-w-md sm:-translate-1/2 sm:rounded-2xl sm:p-7 sm:transition-opacity sm:data-ending-style:-translate-y-1/2 sm:data-ending-style:opacity-0 sm:data-starting-style:-translate-y-1/2 sm:data-starting-style:opacity-0",
          className,
        )}
        {...props}
      />
    </DialogPrimitive.Portal>
  );
}

export { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger };
