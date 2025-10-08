// Rapid AI Testing Framework
const SnakeAI = require('./ai-core.js'); // Back to main AI

function runGame(ai, gameNum, maxMoves = 100000) {
    const gridSize = 30;
    let snake = [{x: 15, y: 15}];
    let food = {x: Math.floor(Math.random() * gridSize), y: Math.floor(Math.random() * gridSize)};
    let score = 0;
    let moves = 0;

    // Fun metrics tracking
    let wallWraps = 0;
    let gapThreads = 0;
    let foodsSkipped = 0;
    let lastFoodDist = 999;
    let foodRespawns = 0;
    let foodSpawnMove = 0; // Track when food was spawned

    while (moves < maxMoves && snake.length < 900) {
        moves++;
        const head = snake[0];
        const direction = ai.getNextMove(snake, food);
        let newHead;

        switch(direction) {
            case 'up': newHead = {x: head.x, y: (head.y - 1 + gridSize) % gridSize}; break;
            case 'right': newHead = {x: (head.x + 1) % gridSize, y: head.y}; break;
            case 'down': newHead = {x: head.x, y: (head.y + 1) % gridSize}; break;
            case 'left': newHead = {x: (head.x - 1 + gridSize) % gridSize, y: head.y}; break;
        }

        // Track wall wraps
        const dx = Math.abs(newHead.x - head.x);
        const dy = Math.abs(newHead.y - head.y);
        if (dx > gridSize / 2 || dy > gridSize / 2) wallWraps++;

        // Track gap threading (2+ blocked neighbors at NEW position)
        const neighbors = [
            {x: newHead.x, y: (newHead.y - 1 + gridSize) % gridSize},
            {x: (newHead.x + 1) % gridSize, y: newHead.y},
            {x: newHead.x, y: (newHead.y + 1) % gridSize},
            {x: (newHead.x - 1 + gridSize) % gridSize, y: newHead.y}
        ];
        // Only count as gap thread if snake is long enough (20+) and position is tight
        if (snake.length >= 20) {
            const blocked = neighbors.filter(n => snake.some(s => s.x === n.x && s.y === n.y)).length;
            if (blocked >= 2) gapThreads++;
        }

        if (snake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) break;

        snake.unshift(newHead);

        // Track food behavior
        const currentFoodDist = Math.abs(newHead.x - food.x) + Math.abs(newHead.y - food.y);

        if (newHead.x === food.x && newHead.y === food.y) {
            score += 10;
            lastFoodDist = 999;
            do {
                food = {x: Math.floor(Math.random() * gridSize), y: Math.floor(Math.random() * gridSize)};
            } while (snake.some(s => s.x === food.x && s.y === food.y));
            foodSpawnMove = moves; // Reset timer on food eaten
        } else {
            snake.pop();
            // If we got further from food, might be skipping it
            if (snake.length >= 120 && currentFoodDist > lastFoodDist) {
                foodsSkipped++;
            }
            lastFoodDist = currentFoodDist;
        }

        // Respawn food if not eaten in 600 moves (~60 seconds at 100ms/move)
        if (moves - foodSpawnMove > 600) {
            do {
                food = {x: Math.floor(Math.random() * gridSize), y: Math.floor(Math.random() * gridSize)};
            } while (snake.some(s => s.x === food.x && s.y === food.y));
            foodSpawnMove = moves;
            foodRespawns++;
            lastFoodDist = 999;
        }

        if (snake.length === gridSize * gridSize) {
            return { length: snake.length, score, moves, perfect: true, wallWraps, gapThreads, foodsSkipped, foodRespawns };
        }
    }

    return {
        length: snake.length,
        score,
        moves,
        perfect: false,
        hitLimit: moves >= maxMoves,
        wallWraps,
        gapThreads,
        foodsSkipped,
        foodRespawns
    };
}

function quickTest(numGames = 5, showDetails = false) {
    const ai = new SnakeAI(30);
    const results = [];

    for (let i = 1; i <= numGames; i++) {
        const result = runGame(ai, i);
        results.push(result);
        if (showDetails) {
            const flag = result.hitLimit ? ' [LOOP]' : (result.perfect ? ' [PERFECT]' : '');
            const funStats = ` (W:${result.wallWraps} G:${result.gapThreads} S:${result.foodsSkipped} R:${result.foodRespawns})`;
            console.log(`Game ${i}/${numGames}: Length ${result.length}${flag}${funStats}`);
        }
    }

    const lengths = results.map(r => r.length);
    const avg = (lengths.reduce((a, b) => a + b, 0) / lengths.length).toFixed(1);
    const max = Math.max(...lengths);
    const min = Math.min(...lengths);
    const over200 = lengths.filter(l => l >= 200).length;
    const over250 = lengths.filter(l => l >= 250).length;
    const loops = results.filter(r => r.hitLimit).length;

    // Fun metrics
    const avgWraps = (results.reduce((a, b) => a + b.wallWraps, 0) / numGames).toFixed(1);
    const avgGaps = (results.reduce((a, b) => a + b.gapThreads, 0) / numGames).toFixed(1);
    const avgSkips = (results.reduce((a, b) => a + b.foodsSkipped, 0) / numGames).toFixed(1);
    const avgRespawns = (results.reduce((a, b) => a + b.foodRespawns, 0) / numGames).toFixed(1);

    return { avg, max, min, over200, over250, loops, numGames, results, avgWraps, avgGaps, avgSkips, avgRespawns };
}

function fullTest() {
    console.log("Running 4-game test with food respawn feature...");
    const test = quickTest(4, true);

    console.log(`\n📊 PERFORMANCE: Avg ${test.avg} | Max ${test.max} | Min ${test.min}`);
    console.log(`📈 MILESTONES: 200+: ${test.over200}/${test.numGames} (${(test.over200/test.numGames*100).toFixed(0)}%) | 250+: ${test.over250}/${test.numGames} (${(test.over250/test.numGames*100).toFixed(0)}%)`);
    console.log(`🎭 ENTERTAINMENT: Wraps ${test.avgWraps}/game | Gaps ${test.avgGaps}/game | Skips ${test.avgSkips}/game`);
    console.log(`🍎 FOOD RESPAWNS: ${test.avgRespawns}/game (triggered when food uneaten for 600 moves)`);
    console.log(`🔄 LOOPS: ${test.loops}/${test.numGames}`);

    // Calculate 300+ milestone
    const over300 = test.results.filter(r => r.length >= 300).length;
    console.log(`🎯 300+ TARGET: ${over300}/${test.numGames} games (${(over300/test.numGames*100).toFixed(0)}%) - Need ${Math.ceil(test.numGames * 0.8)}/${test.numGames} for 80%`);

    if (over300 >= Math.ceil(test.numGames * 0.8)) {
        console.log(`\n🎉 TARGET ACHIEVED! ${over300}/${test.numGames} games (${(over300/test.numGames*100).toFixed(0)}%) reached 300+ length`);
    } else if (test.over200 >= 10) {
        console.log(`\n✅ Good progress! ${test.over200}/20 games ≥200 (need 16/20 for 80%)`);
    } else if (test.loops > 0) {
        console.log(`\n⚠️ ${test.loops} loops detected - AI needs anti-loop logic`);
    } else {
        console.log(`\n⚠️ ${test.over200}/20 games ≥200 - needs improvement`);
    }

    // Analysis hints
    if (test.avgSkips < 1 && test.avg < 150) {
        console.log(`\n💡 Hint: Low food skips (${test.avgSkips}) suggests AI too aggressive - try stricter thresholds`);
    }
    if (test.avgWraps < 5) {
        console.log(`💡 Hint: Low wall wraps (${test.avgWraps}) - AI might be avoiding efficient shortcuts`);
    }
}

// Run test
fullTest();
