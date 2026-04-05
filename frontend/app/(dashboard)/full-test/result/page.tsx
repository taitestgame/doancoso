import { DedicatedMockResultPage } from "@/src/components/results/dedicated-mock-result-page";

export default function FullTestResultPage() {
  return (
    <DedicatedMockResultPage
      expectedAttemptType="full-test"
      retryHref="/mock-test/runner"
      continueHref="/mock-test"
      showScaledScore
    />
  );
}
