export function createDirectionTracker(threshold, onNegative, onPositive) {
  if (!Number.isFinite(threshold) || threshold <= 0) throw new TypeError("threshold must be positive");
  if (typeof onNegative !== "function" || typeof onPositive !== "function") {
    throw new TypeError("direction callbacks must be functions");
  }

  let direction = 0;
  let distance = 0;

  return {
    push(delta) {
      if (!Number.isFinite(delta) || Math.abs(delta) < 0.5) return false;
      const nextDirection = Math.sign(delta);
      if (nextDirection !== direction) {
        direction = nextDirection;
        distance = 0;
      }
      distance += Math.abs(delta);
      if (distance < threshold) return false;
      if (direction < 0) onNegative();
      else onPositive();
      return true;
    },
    reset() {
      direction = 0;
      distance = 0;
    }
  };
}
