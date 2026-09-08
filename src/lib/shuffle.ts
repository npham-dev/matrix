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
