import { HeroSection } from '@/components/HeroSection';
import { AccountMarketplace } from '@/components/AccountMarketplace';
import { SellAccountSection } from '@/components/SellAccountSection';
import { TopUpSection } from '@/components/TopUpSection';
import { LuckySpinSection } from '@/components/LuckySpinSection';
import { ContactSection } from '@/components/ContactSection';

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <AccountMarketplace />
      <SellAccountSection />
      <TopUpSection />
      <LuckySpinSection />
      <ContactSection />
    </>
  );
}
