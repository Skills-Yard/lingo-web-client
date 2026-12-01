import { notFound } from "next/navigation";
import { ConditionsRoute } from "@/components/conditions/ConditionsRoute";
import { isConditionsStep } from "@/components/conditions/conditions";

/** The Conditions module's screens: `/module/conditions?step=0` (the title screen, also what no `?step` opens) … `step=38`, plus `step=complete`. */
export default async function ConditionsPage({
  searchParams,
}: {
  searchParams: Promise<{ step?: string }>;
}) {
  const { step = "0" } = await searchParams;
  if (!isConditionsStep(step)) notFound();
  return <ConditionsRoute step={step} />;
}
