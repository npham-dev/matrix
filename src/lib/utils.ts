export function shuffle<T>(array: T[]): T[] {
  const clonedArray = [...array];

  for (let i = 0; i < array.length; i++) {
    const randomIdx = Math.floor(Math.random() * array.length);
    if (randomIdx != i) {
      const temp = clonedArray[i];
      clonedArray[i] = clonedArray[randomIdx];
      clonedArray[randomIdx] = temp;
    }
  }

  return clonedArray;
}

export function clamp(n: number, min: number, max: number) {
  return Math.min(Math.max(n, min), max);
}

/**
 * Create an ASCII art progress bar
 * @param progress Progress from [0, 1]
 * @param width Number of characters to use
 */
export function progressBar(progress: number, width: number): string {
  let result = new Array(width).fill("▒");
  for (let i = 0; i < width * progress; i++) {
    result[i] = "█";
  }
  return result.join("");
}
