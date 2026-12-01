"use client";

import { useParams } from "next/navigation";
import { playable } from "@/components/kit/runtime/modules";
import { CharacterFace } from "@/components/python/sequence/sequenceFlow";
import { VariableCharacterGate } from "@/components/python/variable/VariableCharacterGate";

/**
 * A module played from its data: when its data says `look.character`, it is played as its own route is (`/module/datatypes`):
 * the gate loads the chosen 3D character first, and its face stands where Hex stood beside his bubbles.
 */
export default function PlayLayout({ children }: { children: React.ReactNode }) {
  const { module } = useParams<{ module: string }>();
  if (!playable(module)?.data.look?.character) return children;
  return (
    <VariableCharacterGate>
      <CharacterFace>{children}</CharacterFace>
    </VariableCharacterGate>
  );
}
