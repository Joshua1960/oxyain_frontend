"use client";

import React from "react";
import dynamic from "next/dynamic";
import { useOxyain } from "@/components/providers/OxyainProvider";

const SpotlightModalContent = dynamic(
  () => import("./SpotlightModalContent"),
  { ssr: false }
);

export function SpotlightSheet() {
  const { spotlightOpen } = useOxyain();
  if (!spotlightOpen) return null;
  return <SpotlightModalContent />;
}
