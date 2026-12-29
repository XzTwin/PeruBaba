import { avisarAlLlegar } from "./aviso-al-llegar";
import { quitarAvisosAlSalir } from "./avisos/este-equipo";
import { borrarBorrador } from "./borrador";
import { crearClienteNavegador } from "./supabase/navegador";

/** Cierra la sesión en este equipo, no deja nada de la cuenta en él y vuelve al inicio. */
export async function salirDeEsteEquipo(mensaje: string) {
  // Antes de salir: después ya no tendría permiso.
  await quitarAvisosAlSalir().catch(() => {});
  // Solo este dispositivo. Aunque falle la red, aquí la sesión se borra igual.
  await crearClienteNavegador().auth.signOut({ scope: "local" });
  await borrarBorrador();
  // Mensajes que no llegaron a salir, y lo que iba a hacer al volver de entrar.
  sessionStorage.clear();
  avisarAlLlegar(mensaje);
  // Carga de cero: en un celular prestado no debe quedar nada de esta cuenta.
  window.location.replace("/");
}
