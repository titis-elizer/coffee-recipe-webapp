const tasteProfiles = [
  { match: ['ethiopia', 'yirgacheffe', 'sidamo', 'gesha'], roastGuess: 'Light roast', processingGuess: 'Washed or natural', notes: ['Jasmine aroma', 'Lemon acidity', 'Peach sweetness', 'Tea-like body'], hotTemperature: 93, coldTemperature: 92, grindSize: 'Medium-fine' },
  { match: ['kenya', 'kirinyaga', 'nyeri'], roastGuess: 'Light roast', processingGuess: 'Washed', notes: ['Blackcurrant', 'Grapefruit', 'Syrupy sweetness', 'Sparkling acidity'], hotTemperature: 94, coldTemperature: 92, grindSize: 'Medium-fine' },
  { match: ['colombia', 'huila', 'narino'], roastGuess: 'Light-medium roast', processingGuess: 'Washed', notes: ['Red apple', 'Caramel', 'Orange', 'Balanced acidity'], hotTemperature: 92, coldTemperature: 91, grindSize: 'Medium' },
  { match: ['brazil', 'santos', 'cerrado'], roastGuess: 'Medium roast', processingGuess: 'Natural or pulped natural', notes: ['Chocolate', 'Hazelnut', 'Brown sugar', 'Low acidity'], hotTemperature: 90, coldTemperature: 89, grindSize: 'Medium' },
  { match: ['indonesia', 'sumatra', 'java', 'bali'], roastGuess: 'Medium-dark roast', processingGuess: 'Wet-hulled', notes: ['Dark chocolate', 'Spice', 'Herbal depth', 'Full body'], hotTemperature: 89, coldTemperature: 88, grindSize: 'Medium-coarse' },
];

export function safe(value, fallback = '') {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

function inferTasteProfile(request) {
  const haystack = `${safe(request.beanName)} ${safe(request.variety)} ${safe(request.processing)} ${safe(request.flavorGoal)}`.toLowerCase();
  return tasteProfiles.find((profile) => profile.match.some((term) => haystack.includes(term))) || {
    roastGuess: 'Light-medium roast',
    processingGuess: haystack.includes('natural') || haystack.includes('anaerobic') || haystack.includes('honey') ? 'Experimental / fruit-forward' : 'Washed or honey',
    notes: haystack.includes('natural') || haystack.includes('anaerobic') || haystack.includes('honey') ? ['Berry jam', 'Tropical fruit', 'Winey sweetness', 'Round body'] : ['Citrus', 'Stone fruit', 'Honey sweetness', 'Clean finish'],
    hotTemperature: haystack.includes('natural') || haystack.includes('anaerobic') || haystack.includes('honey') ? 91 : 92,
    coldTemperature: haystack.includes('natural') || haystack.includes('anaerobic') || haystack.includes('honey') ? 90 : 91,
    grindSize: 'Medium',
  };
}

function grindRecommendation(grind, mode, profile) {
  const temperatureTip = mode === 'HOT' ? `Use ${profile.hotTemperature}°C water to balance sweetness and clarity.` : `Use ${profile.coldTemperature}°C hot water over ice for a Japanese iced brew.`;
  return `Recommended grind is ${grind.toLowerCase()}. If the cup is sour or drains too fast, go slightly finer; if bitter or stalled, go coarser. ${temperatureTip}`;
}

function aiSummary(request, profile, mode, prefix = '') {
  const style = mode === 'HOT' ? 'hot pour-over' : 'Japanese iced pour-over';
  return `${prefix}Expect ${profile.notes.join(', ').toLowerCase()} from this ${safe(request.roastProfile, profile.roastGuess).toLowerCase()} ${safe(request.processing, profile.processingGuess).toLowerCase()} coffee. This ${style} recipe is tuned for ${safe(request.flavorGoal, 'clarity, sweetness, and balance')}.`;
}

export function buildRecipe(request) {
  const mode = request.brewMode === 'COLD' ? 'COLD' : 'HOT';
  const cups = Math.max(1, Math.min(Number(request.cups) || 1, 4));
  const profile = inferTasteProfile(request);
  const roast = safe(request.roastProfile, profile.roastGuess);
  const processing = safe(request.processing, profile.processingGuess);
  const grind = safe(request.grindSize, profile.grindSize);
  const method = safe(request.method, mode === 'HOT' ? 'V60 Pour Over' : 'Japanese Iced Pour Over');

  if (mode === 'COLD') {
    const coffee = 22 * cups;
    const water = 240 * cups;
    const ice = 120 * cups;
    const steps = [
      [1, 'Prep ice & filter', 'Place ice in the server, rinse the filter with hot water, then discard rinse water.', 0, 25, 0, 0, 'ice'],
      [2, 'Add coffee', 'Add grounds, level the bed, and make a small center divot for an even bloom.', 25, 20, 0, 0, 'grounds'],
      [3, 'Hot bloom', 'Start timer. Pour hot water in tight circles until every dry spot disappears, then swirl gently.', 45, 40, Math.round(water * 0.22), Math.round(water * 0.22), 'bloom'],
      [4, 'Sweetness pour', 'Pour a slow spiral from center outward. Keep the slurry bright and moving.', 85, 35, Math.round(water * 0.33), Math.round(water * 0.55), 'spiral'],
      [5, 'Final pour', 'Pulse pour to the final hot-water target, then give one gentle swirl.', 120, 45, Math.round(water * 0.45), water, 'kettle'],
      [6, 'Chill & serve', 'Let the drawdown finish over ice. Swirl the server until chilled and aromatic.', 165, 60, 0, water, 'snow'],
    ].map(([step, title, instruction, startSecond, durationSeconds, waterGrams, targetWaterGrams, visualCue]) => ({ step, title, instruction, startSecond, durationSeconds, waterGrams, targetWaterGrams, visualCue }));
    return { beanName: safe(request.beanName, 'Your coffee'), brewMode: mode, method, roastGuess: roast, processing, expectedTasteProfile: profile.notes, aiSummary: aiSummary(request, profile, mode), coffeeGrams: coffee, waterGrams: water, iceGrams: ice, waterLiters: (water + ice) / 1000, temperatureCelsius: profile.coldTemperature, grindSize: grind, grindRecommendation: grindRecommendation(grind, mode, profile), ratio: `1:${Math.round((water + ice) / coffee)}`, totalBrewSeconds: 225, steps, aiEnhanced: false };
  }

  const coffee = 18 * cups;
  const water = 300 * cups;
  const steps = [
    [1, 'Bloom', 'Start the timer. Pour in tight circles until all grounds are wet, then swirl gently.', 0, 45, Math.round(water * 0.16), Math.round(water * 0.16), 'bloom'],
    [2, 'First pour', 'Pour slowly from center outward, raising the slurry without touching the filter wall.', 45, 35, Math.round(water * 0.34), Math.round(water * 0.50), 'spiral'],
    [3, 'Second pour', 'Pulse pour with a calm stream. Aim for sweetness and an even coffee bed.', 80, 40, Math.round(water * 0.30), Math.round(water * 0.80), 'kettle'],
    [4, 'Final drawdown', 'Pour to the final target, give one gentle swirl, and let the coffee drain flat.', 120, 60, Math.round(water * 0.20), water, 'drip'],
    [5, 'Serve', 'Decant, smell the aroma, and taste as it cools for more sweetness.', 180, 15, 0, water, 'cup'],
  ].map(([step, title, instruction, startSecond, durationSeconds, waterGrams, targetWaterGrams, visualCue]) => ({ step, title, instruction, startSecond, durationSeconds, waterGrams, targetWaterGrams, visualCue }));
  return { beanName: safe(request.beanName, 'Your coffee'), brewMode: mode, method, roastGuess: roast, processing, expectedTasteProfile: profile.notes, aiSummary: aiSummary(request, profile, mode), coffeeGrams: coffee, waterGrams: water, iceGrams: 0, waterLiters: water / 1000, temperatureCelsius: profile.hotTemperature, grindSize: grind, grindRecommendation: grindRecommendation(grind, mode, profile), ratio: `1:${Math.round(water / coffee)}`, totalBrewSeconds: 195, steps, aiEnhanced: false };
}

export function buildAdjustedRecipe(payload) {
  const originalRequest = payload.originalRequest || {};
  const base = payload.originalRecipe || buildRecipe(originalRequest);
  const goal = safe(payload.adjustmentGoal, 'balanced improvement').toLowerCase();
  const feedback = safe(payload.tasteFeedback).toLowerCase();
  const updated = structuredClone(base);
  let explanation = 'AI-style adjustment: ';

  if (goal.includes('sweet')) {
    updated.temperatureCelsius = Math.max(85, updated.temperatureCelsius - 1);
    explanation += 'lowered temperature slightly and kept pours calmer to emphasize sweetness.';
  } else if (goal.includes('bright')) {
    updated.temperatureCelsius = Math.min(96, updated.temperatureCelsius + 1);
    updated.grindSize = 'Medium-fine';
    explanation += 'raised extraction with hotter water and a slightly finer grind for brighter acidity.';
  } else if (goal.includes('strong') || goal.includes('body')) {
    updated.grindSize = 'Medium-fine';
    updated.coffeeGrams = Math.round(updated.coffeeGrams * 1.05);
    explanation += 'increased dose and extraction pressure for more body.';
  } else if (goal.includes('bitter') || feedback.includes('bitter')) {
    updated.temperatureCelsius = Math.max(85, updated.temperatureCelsius - 2);
    updated.grindSize = 'Medium-coarse';
    explanation += 'reduced extraction using cooler water and coarser grind to reduce bitterness.';
  } else if (feedback.includes('sour') || feedback.includes('thin')) {
    updated.temperatureCelsius = Math.min(96, updated.temperatureCelsius + 1);
    updated.grindSize = 'Medium-fine';
    explanation += 'increased extraction to fix sourness or thin body.';
  } else {
    explanation += 'made a balanced adjustment while keeping the recipe beginner-friendly.';
  }

  updated.aiSummary = `${explanation} ${updated.aiSummary}`;
  updated.grindRecommendation = `${explanation} ${updated.grindRecommendation}`;
  updated.aiEnhanced = true;
  return updated;
}