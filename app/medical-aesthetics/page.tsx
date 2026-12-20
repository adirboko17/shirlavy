import "../treatments.css";
import { permanentRedirect } from "next/navigation";

export default function Page() {
  permanentRedirect("/aesthetics#medical");
}
