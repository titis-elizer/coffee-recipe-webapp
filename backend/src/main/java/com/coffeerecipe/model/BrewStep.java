package com.coffeerecipe.model;

public record BrewStep(
        int step,
        String title,
        String instruction,
        int startSecond,
        int durationSeconds,
        int waterGrams,
        int targetWaterGrams,
        String visualCue
) {
}