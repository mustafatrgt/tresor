const star = 'M12 3.4l2.65 5.37 5.93.86-4.29 4.18 1.01 5.9L12 16.93l-5.3 2.78 1.01-5.9-4.29-4.18 5.93-.86z';
const row = (filled: boolean) => <span className="stars-row">{[0, 1, 2, 3, 4].map(i => <svg key={i} viewBox="0 0 24 24" aria-hidden="true"><path d={star} fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/></svg>)}</span>;

/** Five stars filled to `value` (out of 5, fractions allowed). With `label` it reads as one image; without, it is decoration. */
export function Stars({value, size = 'md', label}: {value: number; size?: 'sm' | 'md' | 'lg'; label?: string}) {
  const fill = Math.max(0, Math.min(5, value)) / 5 * 100;
  return <span className={`stars stars-${size}`} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
    {row(false)}
    <span className="stars-fill" style={{width: `${fill}%`}}>{row(true)}</span>
  </span>;
}
