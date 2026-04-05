import { DedicatedMockResultPage } from "@/src/components/results/dedicated-mock-result-page";

export default function MiniTestResultPage() {
  return (
    <DedicatedMockResultPage
      expectedAttemptType="mini-test"
      retryHref="/mock-test/runner?type=mini&test=1"
      continueHref="/mock-test"
      showScaledScore={false}
    />
  );
}
