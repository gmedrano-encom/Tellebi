import type { PageId } from '@/components/Layout';

export interface PageProps {
  onNavigate: (page: PageId) => void;
}
