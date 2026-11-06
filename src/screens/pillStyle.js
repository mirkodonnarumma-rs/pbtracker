// Secondary action: a thin outlined pill, or the accent gradient when `on`.
export default function pillStyle(on) {
  return {
    border: on ? 0 : '1px solid var(--ruleS)',
    background: on ? 'var(--hot)' : 'transparent',
    color: on ? 'var(--onHot)' : 'var(--ink)',
    fontWeight: on ? 600 : 400,
  };
}
