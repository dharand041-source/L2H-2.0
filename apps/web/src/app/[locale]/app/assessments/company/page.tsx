import { AssessmentCategoryRunner } from '@/components/assessment/assessment-category-runner';

export default function CompanyAssessmentPage() {
  return (
    <AssessmentCategoryRunner
      categoryId="company"
      title="Company Pattern Simulation"
      badgeText="Reported Pattern Prep"
      blueprintType="COMPANY_PATTERN"
    />
  );
}
