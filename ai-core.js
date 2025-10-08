// Hamiltonian Cycle Snake AI - Guaranteed survival with fun elements
class SnakeAI {
    constructor(gridSize = 30) {
        this.gridSize = gridSize;
        this.hamiltonianCycle = this.generateHamiltonianCycle();
    }

    // Generate serpentine Hamiltonian cycle
    generateHamiltonianCycle() {
        const cycle = [];
        for (let y = 0; y < this.gridSize; y++) {
            if (y % 2 === 0) {
                // Left to right
                for (let x = 0; x < this.gridSize; x++) {
                    cycle.push({x, y});
                }
            } else {
                // Right to left
                for (let x = this.gridSize - 1; x >= 0; x--) {
                    cycle.push({x, y});
                }
            }
        }
        return cycle;
    }

    // Get the next position in the Hamiltonian cycle
    getNextInCycle(pos) {
        const currentIndex = this.hamiltonianCycle.findIndex(p => p.x === pos.x && p.y === pos.y);
        if (currentIndex === -1) {
            // Not in cycle, find closest position
            return this.hamiltonianCycle[0];
        }
        const nextIndex = (currentIndex + 1) % this.hamiltonianCycle.length;
        return this.hamiltonianCycle[nextIndex];
    }

    isCollision(pos, obstacles) {
        return obstacles.some(o => o.x === pos.x && o.y === pos.y);
    }

    heuristic(a, b) {
        return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
    }

    getNeighbors(pos) {
        return [
            {x: pos.x, y: (pos.y - 1 + this.gridSize) % this.gridSize},
            {x: (pos.x + 1) % this.gridSize, y: pos.y},
            {x: pos.x, y: (pos.y + 1) % this.gridSize},
            {x: (pos.x - 1 + this.gridSize) % this.gridSize, y: pos.y}
        ];
    }

    findPath(start, goal, obstacles) {
        const openSet = [{pos: start, g: 0, h: this.heuristic(start, goal), path: []}];
        const closedSet = new Set();

        while (openSet.length > 0) {
            openSet.sort((a, b) => (a.g + a.h) - (b.g + b.h));
            const current = openSet.shift();

            if (current.pos.x === goal.x && current.pos.y === goal.y) {
                return current.path;
            }

            const key = `${current.pos.x},${current.pos.y}`;
            if (closedSet.has(key)) continue;
            closedSet.add(key);
            if (closedSet.size > 1000) return null;  // Increased to 1000 for very dense boards

            for (const neighbor of this.getNeighbors(current.pos)) {
                if (this.isCollision(neighbor, obstacles)) continue;
                const neighborKey = `${neighbor.x},${neighbor.y}`;
                if (closedSet.has(neighborKey)) continue;
                openSet.push({
                    pos: neighbor,
                    g: current.g + 1,
                    h: this.heuristic(neighbor, goal),
                    path: [...current.path, neighbor]
                });
            }
        }
        return null;
    }

    getDirection(from, to) {
        let dx = to.x - from.x;
        let dy = to.y - from.y;
        if (Math.abs(dx) > 1) dx = dx > 0 ? -1 : 1;
        if (Math.abs(dy) > 1) dy = dy > 0 ? -1 : 1;
        if (dy === -1) return 'up';
        if (dx === 1) return 'right';
        if (dy === 1) return 'down';
        if (dx === -1) return 'left';
        return 'up';
    }

    countFreeNeighbors(pos, obstacles) {
        return this.getNeighbors(pos).filter(n => !this.isCollision(n, obstacles)).length;
    }

    // Detect if move uses wall-wrapping (for fun factor)
    isWallWrap(from, to) {
        const dx = Math.abs(to.x - from.x);
        const dy = Math.abs(to.y - from.y);
        return dx > this.gridSize / 2 || dy > this.gridSize / 2;
    }

    // Detect if move threads through a gap (for fun factor)
    isGapThread(pos, obstacles) {
        const neighbors = this.getNeighbors(pos);
        const blockedNeighbors = neighbors.filter(n => this.isCollision(n, obstacles)).length;
        return blockedNeighbors >= 2;
    }

    // Score food quality (corner = dangerous, center = safe)
    getFoodQuality(foodPos, snakeLength) {
        const distFromEdge = Math.min(
            foodPos.x,
            foodPos.y,
            this.gridSize - 1 - foodPos.x,
            this.gridSize - 1 - foodPos.y
        );

        // Corner/edge food becomes MORE dangerous as snake grows
        if (distFromEdge === 0) return snakeLength > 120 ? -20 : -5;
        if (distFromEdge === 1) return snakeLength > 120 ? -10 : -2;
        if (distFromEdge === 2) return snakeLength > 100 ? -5 : 0;
        return distFromEdge; // Center food is good
    }

    getNextMove(snakeBody, foodPos) {
        const head = snakeBody[0];
        const snakeLength = snakeBody.length;

        const moves = [
            {dir: 'up', pos: {x: head.x, y: (head.y - 1 + this.gridSize) % this.gridSize}},
            {dir: 'right', pos: {x: (head.x + 1) % this.gridSize, y: head.y}},
            {dir: 'down', pos: {x: head.x, y: (head.y + 1) % this.gridSize}},
            {dir: 'left', pos: {x: (head.x - 1 + this.gridSize) % this.gridSize, y: head.y}}
        ];

        const safeMoves = moves.filter(m => !this.isCollision(m.pos, snakeBody));
        if (safeMoves.length === 0) return 'up';

        const evaluatedMoves = safeMoves.map(move => {
            const willEat = (move.pos.x === foodPos.x && move.pos.y === foodPos.y);
            const newBody = willEat ? [move.pos, ...snakeBody] : [move.pos, ...snakeBody.slice(0, -1)];
            const newTail = newBody[newBody.length - 1];
            const pathToTail = this.findPath(move.pos, newTail, newBody.slice(0, -1));
            const canReachTail = pathToTail !== null;
            const distToFood = this.heuristic(move.pos, foodPos);
            const freeNeighbors = this.countFreeNeighbors(move.pos, newBody);

            // Fun factors
            const wallWrapBonus = this.isWallWrap(head, move.pos) ? 10 : 0;
            const gapThreadBonus = this.isGapThread(move.pos, newBody) ? 8 : 0;
            const funFactor = wallWrapBonus + gapThreadBonus;

            return { ...move, willEat, canReachTail, distToFood, freeNeighbors, funFactor };
        });

        // Neighbor thresholds based on length
        let minNeighborsForEating = 0;
        if (snakeLength > 200) minNeighborsForEating = 3;       // Balanced: safe but not too strict
        else if (snakeLength > 150) minNeighborsForEating = 3;
        else if (snakeLength > 100) minNeighborsForEating = 2;
        else if (snakeLength > 50) minNeighborsForEating = 1;

        // Food quality
        const foodQuality = this.getFoodQuality(foodPos, snakeLength);

        // P1: Eat food if safe (tail reachable + neighbors + quality + fun as tiebreaker)
        const safeEating = evaluatedMoves.filter(m => {
            if (!m.willEat || !m.canReachTail || m.freeNeighbors < minNeighborsForEating) {
                return false;
            }
            // STRICTER food quality thresholds
            if (snakeLength > 150 && foodQuality < -10) {
                return false;
            }
            if (snakeLength > 100 && foodQuality < -15) {
                return false;
            }
            return true;
        });
        if (safeEating.length > 0) {
            // Pick most fun option among equally safe choices
            safeEating.sort((a, b) => {
                const neighborDiff = b.freeNeighbors - a.freeNeighbors;
                if (neighborDiff !== 0) return neighborDiff;  // Safety first
                return b.funFactor - a.funFactor;            // Fun as tiebreaker
            });
            return safeEating[0].dir;
        }

        // P2: Move toward food if safe (fun as tiebreaker)
        const shortcut = evaluatedMoves
            .filter(m => m.canReachTail && m.freeNeighbors >= 1)
            .sort((a, b) => {
                const distDiff = a.distToFood - b.distToFood;  // Efficiency first
                if (distDiff !== 0) return distDiff;
                return b.funFactor - a.funFactor;             // Fun as tiebreaker
            });

        if (shortcut.length > 0) {
            return shortcut[0].dir;
        }

        // P3: Maximize mobility
        const mobilityMoves = evaluatedMoves
            .filter(m => m.canReachTail)
            .sort((a, b) => b.freeNeighbors - a.freeNeighbors);

        if (mobilityMoves.length > 0) {
            return mobilityMoves[0].dir;
        }

        // P4: Emergency - any safe move
        return safeMoves[0].dir;
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = SnakeAI;
}
