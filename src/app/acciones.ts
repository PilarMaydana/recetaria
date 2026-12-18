"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { COOKIE_HOGAR } from "@/lib/datos";
import { crearClienteServidor } from "@/lib/supabase/servidor";

/** Cambia el hogar activo (se guarda en una cookie por un año) */
export async function cambiarHogar(hogarId: string) {
  (await cookies()).set(COOKIE_HOGAR, hogarId, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  revalidatePath("/", "layout");
}

export async function cerrarSesion() {
  const supabase = await crearClienteServidor();
  await supabase.auth.signOut();
  (await cookies()).delete(COOKIE_HOGAR);
  redirect("/ingresar");
}
