import { AssessmentCategoryRunner } from '@/components/assessment/assessment-category-runner';

export default function AdvancedAssessmentPage() {
  return (
    <AssessmentCategoryRunner
      categoryId="advanced"
      title="Advanced Architecture & Problem Solving"
      badgeText="L4–L5 Mastery Check"
      blueprintType="TECHNICAL_SPECIALTY"
    />
  );
}
