import { redirect } from "next/navigation";

// La pantalla principal es la alacena
export default function Inicio() {
  redirect("/alacena");
}
