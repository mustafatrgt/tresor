import {ListSkeleton} from '@/components/admin/skeletons';

export default function Loading() {
  return <ListSkeleton action tabs={0} columns={['money', 'text', 'pill']}/>;
}
