import { createFileRoute } from "@tanstack/react-router";

import { GameScreen } from "@/game/ui/GameScreen";

const TITLE = "Asalto Estelar — Juego de naves tipo Galaga";
const DESCRIPTION =
  "Pilota tu nave, destruye enemigos, recoge mejoras y derrota a los jefes en 5 niveles de dificultad creciente.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return <GameScreen />;
}