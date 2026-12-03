import { RetailerShell } from '@/components/shell';

export default function Layout({ children }: { children: React.ReactNode }) {
  return <RetailerShell>{children}</RetailerShell>;
}
