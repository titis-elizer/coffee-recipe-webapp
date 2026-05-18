package com.coffeerecipe.model;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record RecipeRequest(
        @NotBlank(message = "Bean name is required")
        String beanName,

        String variety,
        String roastProfile,
        String processing,
        String flavorGoal,

        @NotNull(message = "Brew mode is required")
        BrewMode brewMode,

        String grindSize,
        String method,
        Integer cups
) {
}