import { AssessmentCategoryRunner } from '@/components/assessment/assessment-category-runner';

export default function TechnicalAssessmentPage() {
  return (
    <AssessmentCategoryRunner
      categoryId="technical"
      title="Technical Core Assessment"
      badgeText="Technical Diagnostic"
      blueprintType="TECHNICAL_SPECIALTY"
    />
  );
}
