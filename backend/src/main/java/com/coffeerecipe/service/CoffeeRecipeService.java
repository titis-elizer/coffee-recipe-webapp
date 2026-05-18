package com.coffeerecipe.service;

import com.coffeerecipe.model.BrewMode;
import com.coffeerecipe.model.BrewStep;
import com.coffeerecipe.model.RecipeRequest;
import com.coffeerecipe.model.RecipeResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestClient;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class CoffeeRecipeService {
    private final RestClient restClient;
    private final String apiKey;
    private final String apiUrl;
    private final String model;

    public CoffeeRecipeService(
            RestClient restClient,
            @Value("${coffee.ai.api-key}") String apiKey,
            @Value("${coffee.ai.api-url}") String apiUrl,
            @Value("${coffee.ai.model}") String model
    ) {
        this.restClient = restClient;
        this.apiKey = apiKey;
        this.apiUrl = apiUrl;
        this.model = model;
    }

    public RecipeResponse generateRecipe(RecipeRequest request) {
        RecipeResponse fallback = buildFallbackRecipe(request, false, null);

        if (!StringUtils.hasText(apiKey)) {
            return fallback;
        }

        try {
            String summary = requestAiSummary(request, fallback);
            return buildFallbackRecipe(request, true, summary);
        } catch (RuntimeException ignored) {
            return fallback;
        }
    }

    private String requestAiSummary(RecipeRequest request, RecipeResponse fallback) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("model", model);
        body.put("temperature", 0.6);
        body.put("messages", List.of(
                Map.of("role", "system", "content", "You are a specialty coffee brewing assistant. Return concise practical guidance only."),
                Map.of("role", "user", "content", "Create guidance for this coffee recipe. Bean: " + request.beanName()
                        + ", variety: " + safe(request.variety(), "unknown")
                        + ", roast: " + safe(request.roastProfile(), fallback.roastGuess())
                        + ", processing: " + safe(request.processing(), "unknown")
                        + ", flavor goal: " + safe(request.flavorGoal(), "balanced clarity")
                        + ", brew mode: " + request.brewMode()
                        + ", method: " + fallback.method()
                        + ", grind: " + fallback.grindSize()
                        + ", temperature: " + fallback.temperatureCelsius() + "C"
                        + ", water: " + fallback.waterGrams() + "g"
                        + ", coffee: " + fallback.coffeeGrams() + "g. Describe likely taste profile, why this recipe fits, and one adjustment tip in under 90 words.")
        ));

        @SuppressWarnings("unchecked")
        Map<String, Object> response = restClient.post()
                .uri(apiUrl)
                .header("Authorization", "Bearer " + apiKey)
                .header("Content-Type", "application/json")
                .body(body)
                .retrieve()
                .body(Map.class);

        if (response == null || !(response.get("choices") instanceof List<?> choices) || choices.isEmpty()) {
            throw new IllegalStateException("AI response did not contain choices");
        }
        Object firstChoice = choices.get(0);
        if (firstChoice instanceof Map<?, ?> choice && choice.get("message") instanceof Map<?, ?> message) {
            Object content = message.get("content");
            if (content instanceof String text && StringUtils.hasText(text)) {
                return text.trim();
            }
        }
        throw new IllegalStateException("AI response did not contain content");
    }

    private RecipeResponse buildFallbackRecipe(RecipeRequest request, boolean aiEnhanced, String aiSummary) {
        int cups = request.cups() == null || request.cups() < 1 ? 1 : Math.min(request.cups(), 4);
        String method = StringUtils.hasText(request.method()) ? request.method() : (request.brewMode() == BrewMode.HOT ? "V60 Pour Over" : "Japanese Iced Pour Over");
        TasteProfile profile = inferTasteProfile(request);
        String grind = StringUtils.hasText(request.grindSize()) ? request.grindSize() : profile.grindSize();
        String roast = StringUtils.hasText(request.roastProfile()) ? request.roastProfile() : profile.roastGuess();
        String processing = StringUtils.hasText(request.processing()) ? request.processing() : profile.processingGuess();

        if (request.brewMode() == BrewMode.COLD) {
            int coffee = 22 * cups;
            int water = 240 * cups;
            int ice = 120 * cups;
            List<BrewStep> steps = List.of(
                    new BrewStep(1, "Prep ice & filter", "Place ice in the server, rinse the filter with hot water, then discard rinse water.", 0, 25, 0, 0, "ice"),
                    new BrewStep(2, "Add coffee", "Add grounds, level the bed, and make a small center divot for an even bloom.", 25, 20, 0, 0, "grounds"),
                    new BrewStep(3, "Hot bloom", "Start timer. Pour hot water in tight circles until every dry spot disappears, then swirl gently.", 45, 40, Math.round(water * 0.22f), Math.round(water * 0.22f), "bloom"),
                    new BrewStep(4, "Sweetness pour", "Pour a slow spiral from center outward. Keep the slurry bright and moving.", 85, 35, Math.round(water * 0.33f), Math.round(water * 0.55f), "spiral"),
                    new BrewStep(5, "Final pour", "Pulse pour to the final hot-water target, then give one gentle swirl.", 120, 45, Math.round(water * 0.45f), water, "kettle"),
                    new BrewStep(6, "Chill & serve", "Let the drawdown finish over ice. Swirl the server until chilled and aromatic.", 165, 60, 0, water, "snow")
            );
            return new RecipeResponse(
                    request.beanName(), request.brewMode(), method, roast, processing, profile.notes(),
                    aiSummaryOrDefault(aiSummary, profile, request.brewMode()), coffee, water, ice, (water + ice) / 1000.0, profile.coldTemperature(),
                    grind, grindRecommendation(grind, request.brewMode(), profile), "1:" + Math.round((water + ice) / (float) coffee), 225, steps, aiEnhanced
            );
        }

        int coffee = 18 * cups;
        int water = 300 * cups;
        List<BrewStep> steps = new ArrayList<>();
        steps.add(new BrewStep(1, "Bloom", "Start the timer. Pour in tight circles until all grounds are wet, then swirl gently.", 0, 45, Math.round(water * 0.16f), Math.round(water * 0.16f), "bloom"));
        steps.add(new BrewStep(2, "First pour", "Pour slowly from center outward, raising the slurry without touching the filter wall.", 45, 35, Math.round(water * 0.34f), Math.round(water * 0.50f), "spiral"));
        steps.add(new BrewStep(3, "Second pour", "Pulse pour with a calm stream. Aim for sweetness and an even coffee bed.", 80, 40, Math.round(water * 0.30f), Math.round(water * 0.80f), "kettle"));
        steps.add(new BrewStep(4, "Final drawdown", "Pour to the final target, give one gentle swirl, and let the coffee drain flat.", 120, 60, Math.round(water * 0.20f), water, "drip"));
        steps.add(new BrewStep(5, "Serve", "Decant, smell the aroma, and taste as it cools for more sweetness.", 180, 15, 0, water, "cup"));

        return new RecipeResponse(
                request.beanName(), request.brewMode(), method, roast, processing, profile.notes(),
                aiSummaryOrDefault(aiSummary, profile, request.brewMode()), coffee, water, 0, water / 1000.0, profile.hotTemperature(),
                grind, grindRecommendation(grind, request.brewMode(), profile), "1:" + Math.round(water / (float) coffee), 195, steps, aiEnhanced
        );
    }

    private String safe(String value, String fallback) {
        return StringUtils.hasText(value) ? value : fallback;
    }

    private String grindRecommendation(String grind, BrewMode mode, TasteProfile profile) {
        String temperatureTip = mode == BrewMode.HOT
                ? "Use " + profile.hotTemperature() + "°C water to balance sweetness and clarity."
                : "Use " + profile.coldTemperature() + "°C hot water over ice for a Japanese iced brew.";
        return "Recommended grind is " + grind.toLowerCase(Locale.ROOT)
                + ". If the cup is sour or drains too fast, go slightly finer; if bitter or stalled, go coarser. "
                + temperatureTip;
    }

    private String aiSummaryOrDefault(String aiSummary, TasteProfile profile, BrewMode mode) {
        if (StringUtils.hasText(aiSummary)) {
            return aiSummary;
        }
        String style = mode == BrewMode.HOT ? "hot pour-over" : "cold manual brew";
        return "Based on the bean name, expect " + String.join(", ", profile.notes()).toLowerCase(Locale.ROOT)
                + ". This " + style + " recipe is designed to highlight clarity, sweetness, and balance. Adjust grind finer if it tastes thin, or coarser if it tastes bitter.";
    }

    private TasteProfile inferTasteProfile(RecipeRequest request) {
        String name = (request.beanName() + " " + safe(request.variety(), "") + " " + safe(request.processing(), "") + " " + safe(request.flavorGoal(), "")).toLowerCase(Locale.ROOT);
        if (name.contains("ethiopia") || name.contains("yirgacheffe") || name.contains("sidamo") || name.contains("gesha")) {
            return new TasteProfile("Light roast", "Washed or natural", List.of("Jasmine aroma", "Lemon acidity", "Peach sweetness", "Tea-like body"), 93, 92, "Medium-fine");
        }
        if (name.contains("kenya") || name.contains("kirinyaga") || name.contains("nyeri")) {
            return new TasteProfile("Light roast", "Washed", List.of("Blackcurrant", "Grapefruit", "Syrupy sweetness", "Sparkling acidity"), 94, 92, "Medium-fine");
        }
        if (name.contains("colombia") || name.contains("huila") || name.contains("narino")) {
            return new TasteProfile("Light-medium roast", "Washed", List.of("Red apple", "Caramel", "Orange", "Balanced acidity"), 92, 91, "Medium");
        }
        if (name.contains("brazil") || name.contains("santos") || name.contains("cerrado")) {
            return new TasteProfile("Medium roast", "Natural or pulped natural", List.of("Chocolate", "Hazelnut", "Brown sugar", "Low acidity"), 90, 89, "Medium");
        }
        if (name.contains("indonesia") || name.contains("sumatra") || name.contains("java") || name.contains("bali")) {
            return new TasteProfile("Medium-dark roast", "Wet-hulled", List.of("Dark chocolate", "Spice", "Herbal depth", "Full body"), 89, 88, "Medium-coarse");
        }
        if (name.contains("natural") || name.contains("anaerobic") || name.contains("honey")) {
            return new TasteProfile("Light-medium roast", "Experimental / fruit-forward", List.of("Berry jam", "Tropical fruit", "Winey sweetness", "Round body"), 91, 90, "Medium");
        }
        return new TasteProfile("Light-medium roast", "Washed or honey", List.of("Citrus", "Stone fruit", "Honey sweetness", "Clean finish"), 92, 91, "Medium");
    }

    private record TasteProfile(String roastGuess, String processingGuess, List<String> notes, int hotTemperature, int coldTemperature, String grindSize) {
    }
}