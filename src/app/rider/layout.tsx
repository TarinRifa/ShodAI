import { RiderShell } from '@/components/shell';

export default function Layout({ children }: { children: React.ReactNode }) {
  return <RiderShell>{children}</RiderShell>;
}
