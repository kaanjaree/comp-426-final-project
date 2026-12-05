import { requireUser } from "@/utils/supabase/auth";
import SpendingPage from "./spending-page";

export default async function Page() {
  await requireUser();

  return <SpendingPage />;
}
