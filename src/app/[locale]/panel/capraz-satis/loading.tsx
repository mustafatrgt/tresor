import {ListSkeleton} from '@/components/admin/skeletons';

export default function Loading() {
  return <ListSkeleton thumb tabs={0} columns={['text']}/>;
}
