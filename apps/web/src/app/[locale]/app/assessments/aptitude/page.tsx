import { AssessmentCategoryRunner } from '@/components/assessment/assessment-category-runner';

export default function AptitudeAssessmentPage() {
  return (
    <AssessmentCategoryRunner
      categoryId="aptitude"
      title="Quantitative Aptitude Assessment"
      badgeText="Aptitude Screening"
      blueprintType="APTITUDE"
    />
  );
}
