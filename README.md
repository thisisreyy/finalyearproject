# Dots and Boxes

A browser-based implementation of the classic pen-and-paper game with multiple AI opponents and an experiment framework for evaluating different game-playing strategies.

## About the Game

Dots and Boxes is a two-player combinatorial game. Players take turns drawing lines between adjacent dots on a grid. When a player completes the fourth side of a 1x1 box, they claim that box and take another turn. The player with the most boxes when all lines are drawn wins.

The game appears simple but has surprising strategic depth, particularly around chain formation and the "double-dealing" endgame strategy.

## Running the Game

```bash
# Install dependencies
npm install

# Start the development server
npm run dev
```

Then open `http://localhost:5173` in your browser.

## Game Modes

- **Player vs Player**: Local two-player mode
- **Player vs AI**: Play against one of three AI difficulty levels

## AI Strategies

The game includes three playable AI opponents, each using different decision-making approaches:

### Easy AI
A baseline heuristic agent. It will:
1. Take any available box (complete a fourth side)
2. Avoid moves that give the opponent a box (creating a third side)
3. With 20% probability, make a random move (adds some unpredictability)

When forced to open up boxes, it tries to minimise the damage by choosing moves that create the fewest opportunities.

### Medium AI
A more sophisticated heuristic agent with one-step lookahead:
1. Takes available boxes, prioritising moves that lead to more captures
2. When playing safe moves, uses positional heuristics (prefers edge boxes, avoids setting up long chains)
3. When forced to concede, simulates opponent's greedy capture to minimise loss

### Hard AI
Uses rollout-based minimax with chain detection:
1. Identifies and evaluates chains (sequences of boxes with 2-3 sides)
2. Performs depth-limited minimax search with rollout evaluation
3. In the endgame, calculates optimal chain sacrifices using the "double-dealing" principle
4. Adjusts search depth based on grid size (deeper on smaller boards)

This is significantly stronger than the other two and will beat human players consistently on smaller grids.

## Experiment Framework

The project includes a framework for running systematic experiments to compare AI strategies. This was used to gather data for analysing strategy performance.

### Available Strategies for Experiments

Beyond the three playable AIs, the experiment framework includes:
- **Random**: Uniform random move selection
- **Greedy**: Always takes a box if available, otherwise random
- **Minimax (Depth 3/5)**: Classic minimax algorithm
- **Alpha-Beta (Depth 4/6)**: Minimax with alpha-beta pruning

### Running Experiments

```bash
# Quick test run (~2 minutes, good for checking everything works)
npm run experiment:quick

# Standard experiment (~15-30 minutes)
npm run experiment:standard

# Full experiment for thorough analysis (~2-4 hours)
npm run experiment:dissertation
```

### What the Experiments Measure

- **Win rates**: Head-to-head performance between all strategy pairs
- **First-mover advantage**: Whether going first provides a statistical advantage
- **Grid size impact**: How strategy performance varies with board size (3x3 to 6x6)
- **Statistical significance**: P-values and confidence intervals for all comparisons
- **Endgame tests**: Verifies the Hard AI correctly handles known endgame positions

Results are output to `experiments/output/` in JSON and CSV formats.

### Experiment Output

The framework generates:
- Raw game data (move sequences, scores, timing)
- Aggregated statistics per matchup
- Pairwise strategy comparisons with hypothesis tests
- LaTeX-formatted tables (for reports)

## Project Structure

```
src/
  components/     # React UI components
  utils/
    ai.ts         # AI implementations (Easy, Medium, Hard)
    gameLogic.ts  # Core game state and rules
    boxUtils.ts   # Box detection and counting utilities

experiments/
  strategies.ts   # All AI strategies for experiments
  tournament.ts   # Round-robin tournament runner
  statistics.ts   # Statistical analysis functions
  advancedRunner.ts  # Main experiment entry point
```

## Technical Notes

- Built with React + TypeScript + Vite
- No external game AI libraries - all strategies implemented from scratch
- The Hard AI's chain detection uses flood-fill to identify connected regions
- Minimax implementations handle the "extra turn on capture" rule correctly

## Known Limitations

- AI thinking time increases noticeably on 6x6+ grids (especially Hard AI and deep Minimax)
- The rollout evaluation in Hard AI uses greedy simulation, which can miss optimal double-deal sequences in complex positions
- No network play - local only
