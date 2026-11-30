
import { requireUser } from "@/utils/supabase/auth";
import InventoryClient from "./InventoryClient";

export default async function InventoryPage() {
  await requireUser();

  return <InventoryClient />;
}
