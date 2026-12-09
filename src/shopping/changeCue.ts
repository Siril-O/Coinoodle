export function changeCue(total: number, target: number): 'more' | 'less' | 'ready' {
  return total < target ? 'more' : total > target ? 'less' : 'ready';
}
