package com.coffeerecipe.controller;

import com.coffeerecipe.model.RecipeAdjustmentRequest;
import com.coffeerecipe.model.RecipeRequest;
import com.coffeerecipe.model.RecipeResponse;
import com.coffeerecipe.service.CoffeeRecipeService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/recipes")
public class RecipeController {
    private final CoffeeRecipeService coffeeRecipeService;

    public RecipeController(CoffeeRecipeService coffeeRecipeService) {
        this.coffeeRecipeService = coffeeRecipeService;
    }

    @PostMapping("/generate")
    public RecipeResponse generateRecipe(@Valid @RequestBody RecipeRequest request) {
        return coffeeRecipeService.generateRecipe(request);
    }

    @PostMapping("/adjust")
    public RecipeResponse adjustRecipe(@Valid @RequestBody RecipeAdjustmentRequest request) {
        return coffeeRecipeService.adjustRecipe(request);
    }
}