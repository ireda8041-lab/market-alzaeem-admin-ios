"use client";

import { useEffect, useState, lazy, Suspense } from "react";

const components: Record<string, React.LazyExoticComponent<React.ComponentType>> = {
  PwaRegister: lazy(() => import("@/components/PwaRegister")),
  FirebaseMessaging: lazy(() => import("@/components/FirebaseMessaging")),
};

export default function ClientOnly({ component }: { component: string }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const Comp = components[component];
  if (!Comp) return null;

  return (
    <Suspense fallback={null}>
      <Comp />
    </Suspense>
  );
}
