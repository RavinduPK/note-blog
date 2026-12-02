import { DashboardClient } from "@/components/dashboard/DashboardClient";
import { SAMPLE_CATEGORIES, SAMPLE_NOTES } from "@/data/mockNotes";

export default function HomePage() {
  return (
    <DashboardClient
      initialNotes={SAMPLE_NOTES}
      initialCategories={SAMPLE_CATEGORIES}
    />
  );
}
