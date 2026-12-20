// Shown when /reports/<week> has no report (the page calls notFound()).
// Server component: it reads the list of weeks to point to the newest one.
import { FileQuestion } from "lucide-react";

import { MissingWeekTitle } from "@/components/reports/missing-week-title";
import { StateCard } from "@/components/ui/empty-state";
import { ButtonLink } from "@/components/ui/button-link";
import { loadWeeks } from "@/lib/data";
import { formatDate } from "@/lib/format";

export default async function ReportNotFound() {
  const weeks = await loadWeeks();
  const latest = weeks[0];
  return (
    <div className="lg:pt-10">
      <StateCard
        icon={FileQuestion}
        headingLevel={1}
        title={<MissingWeekTitle />}
        actions={
          <>
            <ButtonLink href="/reports">All reports</ButtonLink>
            {latest && (
              <ButtonLink
                href={`/reports/${latest.week}`}
                variant="primary"
                arrow
              >
                Latest report
              </ButtonLink>
            )}
          </>
        }
      >
        A new report is posted every Monday.
        {latest && ` The newest one is from ${formatDate(latest.week)}.`} Check
        the date, or pick a report from the list.
      </StateCard>
    </div>
  );
}
