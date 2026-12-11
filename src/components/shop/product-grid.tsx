import type {ReactNode} from 'react';
import {IonicColumn} from './ionic-column';

/**
 * Product cards as a colonnade (the "Revak" design): the cards stand side by side as arched windows,
 * and one Ionic column at each end carries every row without a break.
 */
export function ProductGrid({className, children}: {className?: string; children: ReactNode}) {
  return <div className={`colonnade${className ? ` ${className}` : ''}`}>
    <div className="product-grid">{children}</div>
    <IonicColumn side="start"/>
    <IonicColumn side="end"/>
  </div>;
}
