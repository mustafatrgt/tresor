import type {ReactNode} from 'react';
import {IonicColumn} from './ionic-column';

/**
 * Product cards as a colonnade (the "Revak" design): the cards stand side by side as arched windows,
 * and one Ionic column at each end carries every row without a break. `header` (filters, sorting) stands
 * under the architrave above the cards; `empty` takes the cards' place when there are none.
 */
export function ProductGrid({className, header, empty, children}: {className?: string; header?: ReactNode; empty?: ReactNode; children?: ReactNode}) {
  return <div className={`colonnade${className ? ` ${className}` : ''}`}>
    {header ? <div className="colonnade-header">{header}</div> : null}
    {empty ?? <div className="product-grid">{children}</div>}
    <IonicColumn side="start"/>
    <IonicColumn side="end"/>
  </div>;
}
