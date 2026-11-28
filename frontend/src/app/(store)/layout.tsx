import type { ReactNode } from "react";
import { GlobalStoreHeader } from "@/components/layout/GlobalStoreHeader";

export default function StoreLayout({
  children
}: {
  children: ReactNode;
}) {
  return (
    <div className="nm-global-store">
      <GlobalStoreHeader />
      {children}
    </div>
  );
}
