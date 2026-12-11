import { mockedDomains, MOCK_DOMAIN } from "@/mocks/domains";
import { LEARNER_PREVIEW_ROUTES } from "@/shared/constants/routes/learnerPreview.routes";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
export function learningDestination() {
  return mockedDomains().has(MOCK_DOMAIN.AUTH) ? LEARNER_PREVIEW_ROUTES.home : LEARNING_ROUTES.learn;
}
