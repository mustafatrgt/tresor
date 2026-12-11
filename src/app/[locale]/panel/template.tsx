import {ViewTransition} from 'react';

/** Each panel page leaves and arrives as one piece: the old page fades back while the new one settles in. */
export default function PanelTemplate({children}: {children: React.ReactNode}) {
  return <ViewTransition enter="admin-page" exit="admin-page" default="none">{children}</ViewTransition>;
}
