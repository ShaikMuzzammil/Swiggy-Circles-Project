import { readDB } from "@/lib/repo";
import { ShopShell } from "@/components/shell";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const db = await readDB();
  return <ShopShell hubs={db.settings.hubs}>{children}</ShopShell>;
}
