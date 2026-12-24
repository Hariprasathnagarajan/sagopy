import { SagopyIntro } from "@/components/player/SagopyIntro";
import { SagopyShell } from "@/components/player/SagopyShell";

export default function HomePage() {
  return (
    <SagopyIntro>
      <SagopyShell />
    </SagopyIntro>
  );
}
