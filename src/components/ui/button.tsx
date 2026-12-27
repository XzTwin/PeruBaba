import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2.5 rounded-full text-center text-balance font-heading leading-tight font-bold transition-[background-color,scale] duration-150 select-none active:scale-[0.98] disabled:pointer-events-none disabled:opacity-55 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-marca-fuerte",
        secondary: "bg-secondary text-secondary-foreground hover:bg-border",
        outline: "border-[1.5px] border-input bg-background hover:bg-secondary",
        link: "text-marca-texto underline decoration-2 underline-offset-4 hover:text-marca-fuerte",
      },
      size: {
        // Altura mínima, no fija: con la letra grande, un texto largo pasa a dos líneas.
        default: "min-h-13 px-6 py-2 text-[1.125rem] [&_svg]:size-6",
        sm: "min-h-11 px-5 py-1.5 text-base [&_svg]:size-5",
        icon: "size-11 [&_svg]:size-6",
        texto: "min-h-11 text-base [&_svg]:size-5",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

function Button({
  className,
  variant,
  size,
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}

export { Button, buttonVariants };
