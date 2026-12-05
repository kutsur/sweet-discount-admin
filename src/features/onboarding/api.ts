import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/client";
import { unwrap } from "../../api/envelope";
import type { components } from "../../api/schema.gen";
import { discountsKeys } from "../discounts/queryKeys";
import { placesKeys } from "../places/queryKeys";

export type OnboardingRequest = components["schemas"]["OnboardingRequest"];
export type OnboardingResult = components["schemas"]["OnboardingResult"];
export type NewDiscountRequest = components["schemas"]["NewDiscountRequest"];

export function onboardVenue(body: OnboardingRequest) {
  return unwrap<OnboardingResult>(api.POST("/manage/onboarding", { body }));
}

export function useOnboardVenue() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: onboardVenue,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: placesKeys.lists() });
      void queryClient.invalidateQueries({ queryKey: discountsKeys.lists() });
    },
  });
}
