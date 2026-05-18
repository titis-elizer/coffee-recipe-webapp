package com.coffeerecipe.model;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record RecipeAdjustmentRequest(
        @NotNull(message = "Original request is required")
        RecipeRequest originalRequest,

        @NotNull(message = "Original recipe is required")
        RecipeResponse originalRecipe,

        @NotBlank(message = "Adjustment goal is required")
        String adjustmentGoal,

        String tasteFeedback,
        Integer drawdownSeconds
) {
}