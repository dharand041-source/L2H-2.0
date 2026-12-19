import { AssessmentCategoryRunner } from '@/components/assessment/assessment-category-runner';

export default function RoleAssessmentPage() {
  return (
    <AssessmentCategoryRunner
      categoryId="role"
      title="Role-Specific Diagnostic"
      badgeText="Role Competency"
      blueprintType="TECHNICAL_SPECIALTY"
    />
  );
}
