import {ListSkeleton} from '@/components/admin/skeletons';

export default function Loading() {
  return <ListSkeleton tabs={0} columns={['text', 'money', 'text']}/>;
}
