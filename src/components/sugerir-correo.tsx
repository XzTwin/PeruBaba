import { Aviso } from "./aviso";
import { Button } from "./ui/button";

/** Cuando el correo parece mal escrito. Si está vacío no ocupa espacio. */
export const SugerirCorreo = ({
  correo,
  alAceptar,
  children,
}: {
  correo: string | null;
  alAceptar: (correo: string) => void;
  children: string;
}) => (
  <div role="status">
    {correo && (
      <Aviso className="mt-4 animate-aparecer">
        <p>
          ¿Quisiste escribir <strong className="wrap-anywhere">{correo}</strong>?
        </p>
        <Button
          type="button"
          variant="link"
          size="texto"
          className="text-aviso-tinta hover:text-aviso-tinta"
          onClick={() => alAceptar(correo)}
        >
          {children}
        </Button>
      </Aviso>
    )}
  </div>
);
