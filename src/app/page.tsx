
import { requireUser } from "@/utils/supabase/auth";
import DashboardClient from "@/components/DashboardClient";

export default async function Home() {
  await requireUser();

  return <DashboardClient />;
}
