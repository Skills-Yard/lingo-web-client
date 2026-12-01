import { notFound } from "next/navigation";
import { DataTypesRoute } from "@/components/python/datatypes/DataTypesRoute";
import { isDatatypesStep } from "@/components/python/datatypes/datatypes";

/** The Data Types module's screens: `/module/datatypes?step=0` (the title screen, the default) … `step=30`, plus `step=complete`. */
export default async function DataTypesPage({
  searchParams,
}: {
  searchParams: Promise<{ step?: string }>;
}) {
  const { step = "0" } = await searchParams;
  if (!isDatatypesStep(step)) notFound();
  return <DataTypesRoute step={step} />;
}
