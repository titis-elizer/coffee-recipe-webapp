package com.coffeerecipe.model;

import java.util.List;

public record RecipeResponse(
        String beanName,
        BrewMode brewMode,
        String method,
        String roastGuess,
        String processing,
        List<String> expectedTasteProfile,
        String aiSummary,
        int coffeeGrams,
        int waterGrams,
        int iceGrams,
        double waterLiters,
        int temperatureCelsius,
        String grindSize,
        String grindRecommendation,
        String ratio,
        int totalBrewSeconds,
        List<BrewStep> steps,
        boolean aiEnhanced
) {
}