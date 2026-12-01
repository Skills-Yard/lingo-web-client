import { notFound } from "next/navigation";
import { OperatorsRoute } from "@/components/python/operators/OperatorsRoute";
import { isOperatorsStep } from "@/components/python/operators/operators";

/** The Operators module's screens: `/module/operators?step=0` (the title screen, the default) … `step=40`, plus `step=complete`. */
export default async function OperatorsPage({
  searchParams,
}: {
  searchParams: Promise<{ step?: string }>;
}) {
  const { step = "0" } = await searchParams;
  if (!isOperatorsStep(step)) notFound();
  return <OperatorsRoute step={step} />;
}
