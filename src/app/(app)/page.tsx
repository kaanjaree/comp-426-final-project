import { requireUser } from "@/utils/supabase/auth";
import DashboardClient from "@/components/DashboardClient";

export default async function Home() {
  const user = await requireUser();

  return <DashboardClient user={user} />;
}
