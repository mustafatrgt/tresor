'use client';
import {useEffect} from 'react';
import {noteOccasionVisit} from '@/lib/order-source';

/** Remembers that the shopper opened this special-day page, so an order placed from it can be told apart in the panel. */
export function OccasionVisit({id}: {id: string}) {
  useEffect(() => noteOccasionVisit(id), [id]);
  return null;
}
