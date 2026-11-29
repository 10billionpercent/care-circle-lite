import { Logo } from "./Logo";
import { CaregiverSwitcher } from "./CaregiverSwitcher";

export function Navbar() {
  return (
    <nav className="border-b border-border bg-background">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <div className="flex min-w-0 items-center gap-2.5">
          <Logo size={34} />

          <span className="truncate font-medium text-text-primary">
            CareCircle Lite
          </span>
        </div>

        {/* Active caregiver */}
        <CaregiverSwitcher />
      </div>
    </nav>
  );
}