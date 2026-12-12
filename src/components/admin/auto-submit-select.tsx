'use client';

/** A filter select that applies itself: picking an option submits its GET form, so no extra button press is needed. */
export function AutoSubmitSelect(props: Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'onChange'>) {
  return <select {...props} onChange={event => event.currentTarget.form?.requestSubmit()}/>;
}
