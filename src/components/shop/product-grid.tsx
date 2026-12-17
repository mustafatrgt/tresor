import type {ReactNode} from 'react';

/**
 * Product cards as an arcade (the "Revak" design): every card is one bay, an arched window under the row's
 * entablature, standing on a podium that carries the product's name, with a column at each end of the row. The cards draw
 * the architecture themselves (see arch-ornament.tsx); this is the frame they stand in. `header` (filters,
 * sorting) stands above the first row; `empty` takes the cards' place when there are none.
 */
export function ProductGrid({className, header, empty, children}: {className?: string; header?: ReactNode; empty?: ReactNode; children?: ReactNode}) {
  return <div className={`colonnade${className ? ` ${className}` : ''}`}>
    {header ? <div className="colonnade-header">{header}</div> : null}
    {empty ?? <div className="product-grid">{children}</div>}
  </div>;
}
