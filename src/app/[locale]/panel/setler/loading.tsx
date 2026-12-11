import {ListSkeleton} from '@/components/admin/skeletons';

export default function Loading() {
  return <ListSkeleton thumb action tabs={0} columns={['money', 'pill']}/>;
}
