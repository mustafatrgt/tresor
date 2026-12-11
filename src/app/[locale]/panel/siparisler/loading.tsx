import {ListSkeleton} from '@/components/admin/skeletons';

export default function Loading() {
  return <ListSkeleton columns={['text', 'money', 'pill', 'text']}/>;
}
