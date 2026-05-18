import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Bean, BrainCircuit, Clock3, Coffee, Droplets, Flame, IceCreamBowl, Play, RotateCcw, Sparkles, Thermometer, Waves } from 'lucide-react';
import './styles.css';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

const initialForm = {
  beanName: 'Ethiopia Yirgacheffe',
  variety: 'Heirloom',
  roastProfile: 'Light roast',
  processing: 'Washed',
  flavorGoal: 'sweet floral clarity',
  brewMode: 'HOT',
  grindSize: '',
  method: 'V60 Pour Over',
  cups: 1,
};

const sampleBeans = [
  { name: 'Ethiopia Yirgacheffe', variety: 'Heirloom', roast: 'Light roast', processing: 'Washed', goal: 'floral, tea-like, lemon sweetness' },
  { name: 'Kenya Nyeri AA', variety: 'SL28 / SL34', roast: 'Light roast', processing: 'Washed', goal: 'sparkling acidity and blackcurrant' },
  { name: 'Colombia Huila', variety: 'Caturra', roast: 'Light-medium roast', processing: 'Honey', goal: 'caramel sweetness and orange' },
  { name: 'Indonesia Sumatra', variety: 'Typica', roast: 'Medium roast', processing: 'Wet-hulled', goal: 'full body, spice, dark chocolate' },
];

function formatTime(seconds) {
  const min = Math.floor(seconds / 60).toString().padStart(2, '0');
  const sec = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${min}:${sec}`;
}

function cueIcon(cue) {
  const props = { size: 24, strokeWidth: 1.8 };
  if (cue === 'ice' || cue === 'snow') return <IceCreamBowl {...props} />;
  if (cue === 'bloom') return <Sparkles {...props} />;
  if (cue === 'spiral' || cue === 'kettle') return <Waves {...props} />;
  if (cue === 'drip') return <Droplets {...props} />;
  if (cue === 'cup') return <Coffee {...props} />;
  return <Bean {...props} />;
}

function App() {
  const [form, setForm] = useState(initialForm);
  const [recipe, setRecipe] = useState(null);
  const [lastRequest, setLastRequest] = useState(null);
  const [loading, setLoading] = useState(false);
  const [adjusting, setAdjusting] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState({ tasteFeedback: '', drawdownSeconds: '' });
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running || !recipe) return undefined;
    const id = window.setInterval(() => {
      setElapsed((value) => Math.min(value + 1, recipe.totalBrewSeconds));
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, recipe]);

  useEffect(() => {
    if (recipe && elapsed >= recipe.totalBrewSeconds) setRunning(false);
  }, [elapsed, recipe]);

  const activeStep = useMemo(() => {
    if (!recipe?.steps?.length) return null;
    return recipe.steps.find((step) => elapsed >= step.startSecond && elapsed < step.startSecond + step.durationSeconds) || recipe.steps.at(-1);
  }, [elapsed, recipe]);

  const progress = recipe ? Math.min(100, (elapsed / recipe.totalBrewSeconds) * 100) : 0;

  const updateForm = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const chooseSample = (bean) => {
    setForm((current) => ({
      ...current,
      beanName: bean.name,
      variety: bean.variety,
      roastProfile: bean.roast,
      processing: bean.processing,
      flavorGoal: bean.goal,
    }));
  };

  const generateRecipe = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setRunning(false);
    setElapsed(0);

    try {
      const requestPayload = { ...form, cups: Number(form.cups) };
      const response = await fetch(`${API_BASE_URL}/api/recipes/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestPayload),
      });
      if (!response.ok) throw new Error(`Backend returned ${response.status}`);
      const data = await response.json();
      setRecipe(data);
      setLastRequest(requestPayload);
    } catch (err) {
      setError('Could not generate recipe. Check the API connection or Vercel function.');
    } finally {
      setLoading(false);
    }
  };

  const adjustRecipe = async (adjustmentGoal) => {
    if (!recipe || !lastRequest) return;
    setAdjusting(true);
    setError('');
    setRunning(false);
    setElapsed(0);

    try {
      const response = await fetch(`${API_BASE_URL}/api/recipes/adjust`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          originalRequest: lastRequest,
          originalRecipe: recipe,
          adjustmentGoal,
          tasteFeedback: feedback.tasteFeedback,
          drawdownSeconds: feedback.drawdownSeconds ? Number(feedback.drawdownSeconds) : null,
        }),
      });
      if (!response.ok) throw new Error(`Backend returned ${response.status}`);
      setRecipe(await response.json());
    } catch (err) {
      setError('Could not adjust recipe. Check the API connection or Vercel function.');
    } finally {
      setAdjusting(false);
    }
  };

  return (
    <main>
      <section className="hero">
        <nav>
          <div className="brand"><Coffee size={28} /> BeanFlow AI</div>
          <span className="status"><BrainCircuit size={16} /> AI-assisted recipe builder</span>
        </nav>

        <div className="hero-grid">
          <div>
            <p className="eyebrow">Specialty coffee recipe webapp</p>
            <h1>Turn your beans into a guided brew recipe.</h1>
            <p className="hero-copy">
              Describe bean variety, roast and processing. The system estimates taste profile, recommends grind and brew mode,
              then calculates a beginner-friendly pour schedule with visual steps and timer guidance.
            </p>
          </div>
          <div className="hero-card">
            <div className="orb"><Sparkles /></div>
            <strong>{recipe ? recipe.method : 'Ready to brew'}</strong>
            <span>{recipe ? `${recipe.coffeeGrams}g coffee • ${recipe.waterGrams}g water` : 'AI + deterministic fallback recipe engine'}</span>
          </div>
        </div>
      </section>

      <section className="layout">
        <form className="panel form-panel" onSubmit={generateRecipe}>
          <div className="section-title">
            <Bean />
            <div><span>Step 1</span><h2>Describe your beans</h2></div>
          </div>

          <div className="samples">
            {sampleBeans.map((bean) => <button type="button" key={bean.name} onClick={() => chooseSample(bean)}>{bean.name}</button>)}
          </div>

          <label>Bean / origin
            <input value={form.beanName} onChange={(e) => updateForm('beanName', e.target.value)} placeholder="e.g. Ethiopia Guji" required />
          </label>

          <div className="two-col">
            <label>Variety
              <input value={form.variety} onChange={(e) => updateForm('variety', e.target.value)} placeholder="Gesha, Bourbon, Typica..." />
            </label>
            <label>Roast profile
              <select value={form.roastProfile} onChange={(e) => updateForm('roastProfile', e.target.value)}>
                <option>Light roast</option><option>Light-medium roast</option><option>Medium roast</option><option>Medium-dark roast</option>
              </select>
            </label>
          </div>

          <div className="two-col">
            <label>Post processing
              <select value={form.processing} onChange={(e) => updateForm('processing', e.target.value)}>
                <option>Washed</option><option>Natural</option><option>Honey</option><option>Anaerobic</option><option>Wet-hulled</option>
              </select>
            </label>
            <label>Cups
              <input type="number" min="1" max="4" value={form.cups} onChange={(e) => updateForm('cups', e.target.value)} />
            </label>
          </div>

          <label>Flavor target
            <textarea value={form.flavorGoal} onChange={(e) => updateForm('flavorGoal', e.target.value)} placeholder="What taste do you want?" />
          </label>

          <div className="section-title compact">
            <Droplets />
            <div><span>Step 2</span><h2>Choose grind and brew style</h2></div>
          </div>

          <div className="mode-toggle">
            <button type="button" className={form.brewMode === 'HOT' ? 'selected' : ''} onClick={() => { updateForm('brewMode', 'HOT'); updateForm('method', 'V60 Pour Over'); }}><Flame /> Hot</button>
            <button type="button" className={form.brewMode === 'COLD' ? 'selected' : ''} onClick={() => { updateForm('brewMode', 'COLD'); updateForm('method', 'Japanese Iced Pour Over'); }}><IceCreamBowl /> Japanese iced</button>
          </div>

          <div className="two-col">
            <label>Grind size (optional)
              <input value={form.grindSize} onChange={(e) => updateForm('grindSize', e.target.value)} placeholder="Leave empty for recommendation" />
            </label>
            <label>Method
              <input value={form.method} onChange={(e) => updateForm('method', e.target.value)} />
            </label>
          </div>

          <button className="primary" disabled={loading}>{loading ? 'Calculating recipe...' : 'Generate AI recipe'}</button>
          {error && <p className="error">{error}</p>}
        </form>

        <section className="results">
          {!recipe ? <EmptyState /> : <RecipeView recipe={recipe} elapsed={elapsed} setElapsed={setElapsed} running={running} setRunning={setRunning} activeStep={activeStep} progress={progress} feedback={feedback} setFeedback={setFeedback} adjustRecipe={adjustRecipe} adjusting={adjusting} />}
        </section>
      </section>
    </main>
  );
}

function EmptyState() {
  return <div className="panel empty"><BrainCircuit size={42} /><h2>Your recipe output will appear here</h2><p>Generate a recipe to see brew variables, taste profile, pouring visualization and the interactive timer.</p></div>;
}

function RecipeView({ recipe, elapsed, setElapsed, running, setRunning, activeStep, progress, feedback, setFeedback, adjustRecipe, adjusting }) {
  return (
    <div className="recipe-stack">
      <div className="panel recipe-header">
        <div>
          <span className="pill">{recipe.aiEnhanced ? 'AI enhanced' : 'Fallback engine'}</span>
          <h2>{recipe.beanName}</h2>
          <p>{recipe.aiSummary}</p>
        </div>
        <div className="taste-card">
          <span>Taste profile</span>
          <div>{recipe.expectedTasteProfile.map((note) => <em key={note}>{note}</em>)}</div>
        </div>
      </div>

      <div className="metrics">
        <Metric icon={<Coffee />} label="Coffee" value={`${recipe.coffeeGrams}g`} />
        <Metric icon={<Droplets />} label="Water" value={`${recipe.waterGrams}g`} />
        <Metric icon={<IceCreamBowl />} label="Ice" value={`${recipe.iceGrams}g`} />
        <Metric icon={<Thermometer />} label="Temp" value={`${recipe.temperatureCelsius}°C`} />
        <Metric icon={<Bean />} label="Grind" value={recipe.grindSize} />
        <Metric icon={<Clock3 />} label="Time" value={formatTime(recipe.totalBrewSeconds)} />
      </div>

      <div className="panel guide">
        <div className="timer-head">
          <div><span>Interactive brew timer</span><h2>{formatTime(elapsed)}</h2></div>
          <div className="timer-actions">
            <button onClick={() => setRunning((value) => !value)}><Play size={17} /> {running ? 'Pause' : 'Start'}</button>
            <button onClick={() => { setRunning(false); setElapsed(0); }}><RotateCcw size={17} /> Reset</button>
          </div>
        </div>
        <div className="progress"><span style={{ width: `${progress}%` }} /></div>
        {activeStep && <div className="active-step"><div className="visual-bubble">{cueIcon(activeStep.visualCue)}</div><div><span>Now brewing</span><h3>{activeStep.title}</h3><p>{activeStep.instruction}</p><strong>Pour {activeStep.waterGrams}g now • target {activeStep.targetWaterGrams}g</strong></div></div>}
      </div>

      <div className="panel recipe-details">
        <div className="detail-copy"><h3>Grind recommendation</h3><p>{recipe.grindRecommendation}</p><p><strong>Ratio:</strong> {recipe.ratio} • <strong>Roast:</strong> {recipe.roastGuess} • <strong>Process:</strong> {recipe.processing}</p></div>
        <div className="ai-adjuster">
          <div>
            <span>AI recipe coach</span>
            <h3>Adjust this recipe after tasting</h3>
            <p>Tell the AI how you want the cup to change. With a real API key, Spring Boot asks the model for a new validated JSON recipe. On Vercel fallback, this uses safe AI-style adjustment rules.</p>
          </div>
          <div className="adjust-fields">
            <input value={feedback.tasteFeedback} onChange={(e) => setFeedback((value) => ({ ...value, tasteFeedback: e.target.value }))} placeholder="Feedback: sour, bitter, weak, slow drawdown..." />
            <input type="number" value={feedback.drawdownSeconds} onChange={(e) => setFeedback((value) => ({ ...value, drawdownSeconds: e.target.value }))} placeholder="Actual drawdown seconds" />
          </div>
          <div className="adjust-actions">
            {['Make sweeter', 'Make brighter', 'More body / stronger', 'Reduce bitterness', 'Fix sour or thin cup'].map((goal) => (
              <button key={goal} disabled={adjusting} onClick={() => adjustRecipe(goal)}>{adjusting ? 'Adjusting...' : goal}</button>
            ))}
          </div>
        </div>
        <div className="steps">
          {recipe.steps.map((step) => <StepCard key={step.step} step={step} active={activeStep?.step === step.step} />)}
        </div>
      </div>
    </div>
  );
}

function Metric({ icon, label, value }) {
  return <div className="metric">{icon}<span>{label}</span><strong>{value}</strong></div>;
}

function StepCard({ step, active }) {
  return <article className={`step-card ${active ? 'active' : ''}`}><div>{cueIcon(step.visualCue)}</div><span>{formatTime(step.startSecond)} – {formatTime(step.startSecond + step.durationSeconds)}</span><h4>{step.step}. {step.title}</h4><p>{step.instruction}</p><strong>{step.waterGrams > 0 ? `Pour ${step.waterGrams}g → ${step.targetWaterGrams}g total` : 'No pour'}</strong></article>;
}

createRoot(document.getElementById('root')).render(<App />);